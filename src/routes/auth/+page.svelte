<script lang="ts">
import * as v from 'valibot';
import { authState } from '#lib/auth/auth.svelte';
import { appState } from '#lib/state/app.svelte';
import { AuthCredentialsSchema } from '#lib/validation/schemas';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';

let mode = $state<'signin' | 'signup'>('signin');
let email = $state('');
let password = $state('');
let error = $state<string | null>(null);
let info = $state<string | null>(null);
let busy = $state(false);

async function submit(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  info = null;

  const parsed = v.safeParse(AuthCredentialsSchema, { email, password });
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Enter email and password.';
    return;
  }

  busy = true;
  try {
    const res =
      mode === 'signin'
        ? await authState.signInWithEmail(parsed.output.email, parsed.output.password)
        : await authState.signUpWithEmail(parsed.output.email, parsed.output.password);

    if (res.error) {
      error = res.error;
      return;
    }
    if (res.needsEmailConfirmation) {
      info = 'Check your email to confirm your account, then sign in.';
      return;
    }
    await appState.loadFromCache();
    await appState.syncNow();
    await goto(resolve(appState.profile?.onboarding_completed ? '/' : '/onboarding'), {
      replaceState: true,
    });
  } finally {
    busy = false;
  }
}

async function useLocal() {
  authState.continueLocalOnly();
  await appState.loadFromCache();
  await goto(resolve(appState.profile?.onboarding_completed ? '/' : '/onboarding'), {
    replaceState: true,
  });
}
</script>

<div class="min-h-[80vh] flex flex-col justify-center space-y-6">
  <div class="text-center space-y-2">
    <div class="mx-auto h-14 w-14 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
      <Icon name="flame" size={28} />
    </div>
    <h1 class="text-2xl font-bold tracking-tight">TrackFuel</h1>
    <p class="text-sm text-[var(--text-muted)]">Sign in to sync your nutrition & weight history.</p>
  </div>

  {#if !authState.isConfigured}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-4 text-xs text-[var(--text-muted)] space-y-1.5">
      <p class="font-semibold text-[var(--warn)]">Supabase env vars not set yet</p>
      <p>
        Add <code class="text-[var(--text)]">PUBLIC_SUPABASE_URL</code> and
        <code class="text-[var(--text)]">PUBLIC_SUPABASE_ANON_KEY</code> to <code class="text-[var(--text)]">.env</code>
        for cloud sync. You can still test Phase 1 right now in local IndexedDB mode.
      </p>
    </div>
  {/if}

  <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
    <div class="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 border border-[var(--border)]">
      <button
        type="button"
        onclick={() => (mode = 'signin')}
        class="min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer {mode === 'signin'
          ? 'bg-[var(--accent)] text-zinc-950'
          : 'text-[var(--text-muted)]'}"
      >
        Sign in
      </button>
      <button
        type="button"
        onclick={() => (mode = 'signup')}
        class="min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer {mode === 'signup'
          ? 'bg-[var(--accent)] text-zinc-950'
          : 'text-[var(--text-muted)]'}"
      >
        Create account
      </button>
    </div>

    <form onsubmit={submit} class="space-y-3">
      <div>
        <label for="auth-email" class="block text-xs text-[var(--text-muted)] mb-1">Email</label>
        <input
          id="auth-email"
          type="email"
          autocomplete="email"
          bind:value={email}
          class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>
      <div>
        <label for="auth-pw" class="block text-xs text-[var(--text-muted)] mb-1">Password</label>
        <input
          id="auth-pw"
          type="password"
          autocomplete={mode === 'signin' ? 'current-password' : 'new-password'}
          bind:value={password}
          class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      {#if error}
        <p class="text-xs text-[var(--danger)]">{error}</p>
      {/if}
      {#if info}
        <p class="text-xs text-[var(--accent)]">{info}</p>
      {/if}

      <button
        type="submit"
        disabled={busy || !authState.isConfigured}
        class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm disabled:opacity-40 cursor-pointer"
      >
        {busy ? 'Please wait...' : mode === 'signin' ? 'Sign in with email' : 'Create account'}
      </button>
    </form>

    {#if !authState.isConfigured}
      <button
        type="button"
        onclick={useLocal}
        class="w-full min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        Continue in local preview mode
      </button>
    {/if}
  </div>
</div>
