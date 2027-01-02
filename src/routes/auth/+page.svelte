<script lang="ts">
import { authState } from '#lib/auth/auth.svelte';
import { isAllowedRedirectPath } from '#lib/auth/security';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import Icon from '../../components/Icon.svelte';

let error = $state<string | null>(null);
let busy = $state(false);

const nextPath = $derived(isAllowedRedirectPath(page.url.searchParams.get('next')));

async function handleGoogle() {
  if (busy || !authState.isConfigured) return;
  error = null;
  busy = true;
  try {
    const res = await authState.signInWithGoogle(nextPath);
    if (res.error) {
      error = res.error;
      return;
    }
    if (res.signedInDirectly) {
      await appState.loadFromCache();
      await appState.syncNow();
      await liftingState.ensureLoaded();
      void liftingState.syncNow();
      const attached = await attachPendingOnboardingDraft();
      const target = attached ? '/' : appState.profile?.onboarding_completed ? nextPath : '/onboarding';
      await goto(resolve(target as '/'), { replaceState: true });
    }
  } finally {
    busy = false;
  }
}
</script>

<div class="min-h-[82vh] flex flex-col justify-center space-y-5">
  <div class="text-center space-y-2">
    <div class="mx-auto h-14 w-14 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-center text-[var(--text)]">
      <Icon name="flame" size={28} />
    </div>
    <h1 class="text-2xl font-bold tracking-tight">{APP_NAME}</h1>
    <p class="text-sm text-[var(--text-muted)]">
      Sign in with Google to save your plan and sync your progress.
    </p>
  </div>

  {#if authState.sessionExpired}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-3 text-xs text-[var(--warn)] text-center">
      Your session expired. Sign in with Google to resume cloud sync.
    </div>
  {/if}

  {#if !authState.isConfigured}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-4 text-xs text-[var(--text-muted)] space-y-1.5">
      <p class="font-semibold text-[var(--warn)]">Supabase env vars not set yet</p>
      <p>
        Configure <code class="text-[var(--text)]">PUBLIC_SUPABASE_URL</code> and
        <code class="text-[var(--text)]">PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in <code class="text-[var(--text)]">.env</code>
        for Google authentication.
      </p>
    </div>
  {/if}

  <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
    <button
      type="button"
      onclick={handleGoogle}
      disabled={busy || !authState.isConfigured}
      class="btn-primary w-full min-h-[48px] rounded-2xl text-sm"
    >
      <span class="text-base font-bold">G</span>
      {busy ? 'Connecting to Google...' : 'Continue with Google'}
    </button>

    {#if error}
      <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)] text-center">
        {error}
        {#if authState.lastErrorCode}
          <span class="ml-1 font-mono text-[10px] opacity-80">[{authState.lastErrorCode}]</span>
        {/if}
      </div>
    {/if}

    <p class="text-[11px] text-[var(--text-muted)] text-center">
      Your workouts, nutrition logs, and profile are securely tied to your Google account.
    </p>
    <p class="text-[10px] text-[var(--text-subtle)] text-center">
      Beta notice: avoid entering sensitive personal, medical, or payment details in notes or custom entries.
    </p>
  </div>

  <div class="text-center space-y-1.5">
    <p class="text-[11px] text-[var(--text-subtle)]">
      By continuing, you agree to TrackFuel's
      <a href={resolve('/legal')} class="underline text-[var(--text-muted)]">Terms &amp; Privacy</a>.
    </p>
    <p class="text-[10px] font-mono text-[var(--text-subtle)]">
      v{BUILD_STAMP.version} · {BUILD_STAMP.commit} · {BUILD_STAMP.builtAt.slice(0, 10)}
    </p>
  </div>
</div>
