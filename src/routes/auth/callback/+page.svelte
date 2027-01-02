<script lang="ts">
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import {
  isAllowedRedirectPath,
  mapAuthErrorDetailed,
  parseOAuthCallbackParams,
  resolvePostOAuthDestination,
} from '#lib/auth/security';
import { getSupabase } from '#lib/db/supabase';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';

let status = $state('Completing sign-in...');
let error = $state<string | null>(null);
let errorCode = $state<string | null>(null);
let needsNameConfirm = $state(false);
let displayNameInput = $state('');
let savingName = $state(false);
let targetNext = $state('/');

async function runCallback() {
  error = null;
  errorCode = null;
  status = 'Completing sign-in...';
  try {
    const parsed = parseOAuthCallbackParams(page.url.search, page.url.hash);
    if (parsed.friendlyError) {
      status = 'Sign-in could not be completed.';
      error = parsed.friendlyError;
      errorCode = parsed.errorCode;
      console.error(`[GainLine Auth ${parsed.errorCode ?? 'AUTH-109'}] OAuth callback returned error.`);
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      status = 'Authentication is not configured.';
      error = authState.configError ?? 'Missing Supabase environment variables.';
      errorCode = 'AUTH-100';
      return;
    }

    await authState.init();

    // Only exchange the PKCE code manually if detectSessionInUrl did not already establish a session
    if (parsed.code && !authState.user) {
      const { data: existingSession } = await supabase.auth.getSession();
      if (!existingSession.session) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(parsed.code);
        if (exErr) {
          const mapped = mapAuthErrorDetailed(exErr.message);
          error =
            mapped.code === 'AUTH-G05'
              ? 'Your Google sign-in session could not be verified (browser storage was cleared or opened in a different context). Please try signing in with Google again.'
              : mapped.message;
          errorCode = mapped.code;
          status = 'Sign-in could not be completed.';
          console.error(`[GainLine Auth ${mapped.code}] exchangeCodeForSession: ${exErr.message}`);
          return;
        }
      }
      await authState.refreshSession();
    }

    // Strip one-time ?code= from URL so a page reload never re-attempts PKCE exchange
    if (typeof window !== 'undefined' && parsed.code) {
      window.history.replaceState({}, '', window.location.pathname);
    }

    if (!authState.user) {
      status = 'Sign-in could not be completed.';
      error = 'No active Google session was established. Please try signing in again.';
      errorCode = authState.lastErrorCode ?? 'AUTH-G06';
      return;
    }

    let storedNext = '/';
    try {
      storedNext = isAllowedRedirectPath(sessionStorage.getItem('gainline_auth_next'));
      sessionStorage.removeItem('gainline_auth_next');
    } catch {
      // Ignore
    }
    targetNext = parsed.next !== '/' ? parsed.next : storedNext;

    await appState.loadFromCache();
    await appState.syncNow();
    await liftingState.ensureLoaded();
    void liftingState.syncNow();

    // Never treat a transient profile-fetch error as a brand-new user needing name/onboarding
    if (!appState.profile && appState.profileError) {
      status = 'Could not restore your profile.';
      error = appState.profileError;
      errorCode = 'AUTH-SYNC';
      return;
    }

    // For first-time Google registrations (not yet onboarded), confirm/edit display name first
    if (authState.user && !appState.profile?.onboarding_completed && authState.user.providers.includes('google')) {
      displayNameInput = authState.user.displayName ?? '';
      needsNameConfirm = true;
      status = 'Confirm your name';
      return;
    }

    const attached = await attachPendingOnboardingDraft();
    const dest = resolvePostOAuthDestination({
      attachedDraft: attached,
      onboardingCompleted: Boolean(appState.profile?.onboarding_completed),
      targetNext,
    });
    await goto(resolve(dest as '/'), { replaceState: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected error while completing sign-in.';
    const mapped = mapAuthErrorDetailed(msg);
    status = 'Sign-in could not be completed.';
    error = mapped.message;
    errorCode = mapped.code;
    console.error(`[GainLine Auth ${mapped.code}] Callback exception:`, err);
  }
}

onMount(() => {
  void runCallback();
});

async function confirmName(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  const clean = displayNameInput.trim();
  if (!clean) {
    error = 'Please enter your name to continue.';
    return;
  }
  savingName = true;
  try {
    const res = await authState.updateDisplayName(clean);
    if (res.error) {
      error = res.error;
      return;
    }
    if (appState.profile) {
      await appState.updateProfile({ display_name: clean });
    }
    const attached = await attachPendingOnboardingDraft();
    const dest = resolvePostOAuthDestination({
      attachedDraft: attached,
      onboardingCompleted: Boolean(appState.profile?.onboarding_completed),
      targetNext,
    });
    await goto(resolve(dest as '/'), { replaceState: true });
  } finally {
    savingName = false;
  }
}
</script>

<div class="min-h-[70vh] flex flex-col items-center justify-center p-6 space-y-4">
  {#if needsNameConfirm}
    <form
      onsubmit={confirmName}
      class="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4"
    >
      <div class="space-y-1">
        <h1 class="text-lg font-bold tracking-tight">Confirm your name</h1>
        <p class="text-xs text-[var(--text-muted)]">
          This is how TrackFuel will greet you on your dashboard.
        </p>
      </div>
      <div>
        <label for="cb-name" class="block text-xs text-[var(--text-muted)] mb-1">Full name</label>
        <input
          id="cb-name"
          type="text"
          required
          autocomplete="name"
          bind:value={displayNameInput}
          placeholder="Your name"
          class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--text)]"
        />
      </div>
      {#if error}
        <p class="text-xs text-[var(--danger)]">{error}</p>
      {/if}
      <button
        type="submit"
        disabled={savingName || !displayNameInput.trim()}
        class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-40 cursor-pointer"
      >
        {savingName ? 'Saving...' : 'Continue'}
      </button>
    </form>
  {:else}
    <div class="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 text-center space-y-3">
      <p class="text-sm font-semibold">{status}</p>
      {#if error}
        <p class="text-xs text-[var(--danger)]">{error}</p>
        {#if errorCode}
          <p class="text-[11px] font-mono text-[var(--text-subtle)]">{errorCode}</p>
        {/if}
        <div class="flex gap-2 pt-1">
          <button type="button" onclick={() => void runCallback()} class="btn-secondary flex-1 min-h-[44px] text-xs">
            Retry
          </button>
          <a href={resolve('/auth')} class="btn-primary flex-1 min-h-[44px] text-xs">
            Back to sign in
          </a>
        </div>
      {/if}
    </div>
  {/if}
</div>
