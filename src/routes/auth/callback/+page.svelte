<script lang="ts">
import type { EmailOtpType } from '@supabase/supabase-js';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import {
  isAllowedRedirectPath,
  isValidEmail,
  mapAuthErrorDetailed,
  parseOAuthCallbackParams,
} from '#lib/auth/security';
import { getSupabase } from '#lib/db/supabase';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';

let status = $state('Completing sign-in...');
let error = $state<string | null>(null);
let errorCode = $state<string | null>(null);
let needsNameConfirm = $state(false);
let displayNameInput = $state('');
let savingName = $state(false);
let targetNext = $state('/');
let resendEmail = $state('');
let resendStatus = $state<string | null>(null);
let resending = $state(false);

onMount(async () => {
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

  // Handle token_hash email confirmation / recovery / magiclink links
  if (parsed.tokenHash && parsed.type && !authState.user) {
    const { error: otpErr } = await supabase.auth.verifyOtp({
      token_hash: parsed.tokenHash,
      type: parsed.type as EmailOtpType,
    });
    if (otpErr) {
      const mapped = mapAuthErrorDetailed(otpErr.message);
      error = mapped.message;
      errorCode = mapped.code;
      status = 'Verification link could not be completed.';
      console.error(`[GainLine Auth ${mapped.code}] verifyOtp: ${otpErr.message}`);
      return;
    }
    await authState.init();
  }

  // Only exchange the PKCE code manually if detectSessionInUrl did not already establish a session
  if (parsed.code && !authState.user) {
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(parsed.code);
    if (exErr) {
      const mapped = mapAuthErrorDetailed(exErr.message);
      error =
        mapped.code === 'AUTH-G05'
          ? 'This link was opened in a different browser or after session storage was cleared. If you just confirmed your email, sign in with your email and password to continue.'
          : mapped.message;
      errorCode = mapped.code;
      status = 'Sign-in could not be completed.';
      console.error(`[GainLine Auth ${mapped.code}] exchangeCodeForSession: ${exErr.message}`);
      return;
    }
    await authState.init();
  }

  if (parsed.type === 'recovery' && authState.user) {
    await goto(resolve('/auth/reset-password'), { replaceState: true });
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

  // For first-time Google registrations (not yet onboarded), confirm/edit display name first
  if (authState.user && !appState.profile?.onboarding_completed && authState.user.providers.includes('google')) {
    displayNameInput = authState.user.displayName ?? '';
    needsNameConfirm = true;
    status = 'Confirm your name';
    return;
  }

  const attached = await attachPendingOnboardingDraft();
  const dest = attached ? '/' : appState.profile?.onboarding_completed ? targetNext : '/onboarding';
  await goto(resolve(dest as '/'), { replaceState: true });
});

async function handleResend(e: SubmitEvent) {
  e.preventDefault();
  if (resending || !isValidEmail(resendEmail)) return;
  resending = true;
  resendStatus = null;
  try {
    const res = await authState.resendVerification(resendEmail.trim());
    resendStatus = res.error ? res.error : 'Confirmation email sent. Check your inbox.';
  } finally {
    resending = false;
  }
}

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
    const dest = attached ? '/' : appState.profile?.onboarding_completed ? targetNext : '/onboarding';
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
          This is how GainLine will greet you on your dashboard.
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
        {#if errorCode === 'AUTH-112' || errorCode === 'AUTH-G05'}
          <form onsubmit={handleResend} class="pt-2 space-y-2 text-left">
            <label for="cb-resend" class="block text-[11px] text-[var(--text-muted)]">Need a new confirmation link?</label>
            <div class="flex gap-2">
              <input
                id="cb-resend"
                type="email"
                bind:value={resendEmail}
                placeholder="you@example.com"
                class="input-field flex-1 min-h-[40px] px-3 text-xs"
              />
              <button
                type="submit"
                disabled={resending || !isValidEmail(resendEmail)}
                class="btn-secondary px-3 min-h-[40px] text-xs"
              >
                {resending ? '...' : 'Resend'}
              </button>
            </div>
            {#if resendStatus}
              <p class="text-[11px] text-[var(--text)]">{resendStatus}</p>
            {/if}
          </form>
        {/if}
        <a href={resolve('/auth')} class="btn-primary w-full min-h-[44px] text-xs">
          Go to sign in
        </a>
      {/if}
    </div>
  {/if}
</div>
