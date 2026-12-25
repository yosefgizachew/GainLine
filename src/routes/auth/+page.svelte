<script lang="ts">
import { onMount } from 'svelte';
import * as v from 'valibot';
import { authState } from '#lib/auth/auth.svelte';
import {
  evaluatePasswordStrength,
  isAllowedRedirectPath,
  isValidEmail,
  validateSignupForm,
} from '#lib/auth/security';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';
import { AuthCredentialsSchema } from '#lib/validation/schemas';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import Icon from '../../components/Icon.svelte';

let mode = $state<'signin' | 'signup' | 'forgot' | 'verify' | 'magic'>('signin');
let fullName = $state('');
let email = $state('');
let password = $state('');
let confirmPassword = $state('');
let showPassword = $state(false);
let showConfirmPassword = $state(false);
let touched = $state({ fullName: false, email: false, password: false, confirmPassword: false });
let error = $state<string | null>(null);
let info = $state<string | null>(null);
let busy = $state(false);
let resendCooldown = $state(0);

const nextPath = $derived(isAllowedRedirectPath(page.url.searchParams.get('next')));
const strength = $derived(evaluatePasswordStrength(password));
const signupValidation = $derived(
  validateSignupForm({ fullName, email, password, confirmPassword }),
);
const signinValid = $derived(isValidEmail(email) && password.length >= 6);
const emailOnlyValid = $derived(isValidEmail(email));
const canSubmit = $derived(
  !busy &&
    authState.isConfigured &&
    (mode === 'signup'
      ? signupValidation.valid
      : mode === 'signin'
        ? signinValid
        : emailOnlyValid),
);

onMount(() => {
  if (page.url.searchParams.get('mode') === 'signup') {
    mode = 'signup';
  }
});

function switchMode(next: typeof mode) {
  mode = next;
  error = null;
  info = null;
  touched = { fullName: false, email: false, password: false, confirmPassword: false };
}

function startCooldown() {
  resendCooldown = 60;
  const iv = setInterval(() => {
    resendCooldown -= 1;
    if (resendCooldown <= 0) clearInterval(iv);
  }, 1000);
}

async function submit(e: SubmitEvent) {
  e.preventDefault();
  if (busy) return;
  error = null;
  info = null;

  if (mode === 'forgot') {
    if (!isValidEmail(email)) {
      error = 'Enter a valid email address.';
      return;
    }
    busy = true;
    try {
      const res = await authState.sendPasswordReset(email);
      if (res.error) error = res.error;
      else info = 'Password reset link sent. Check your inbox.';
    } finally {
      busy = false;
    }
    return;
  }

  if (mode === 'magic') {
    if (!isValidEmail(email)) {
      error = 'Enter a valid email address.';
      return;
    }
    busy = true;
    try {
      const res = await authState.sendMagicLink(email, nextPath);
      if (res.error) error = res.error;
      else info = 'Magic sign-in link sent! Check your email.';
    } finally {
      busy = false;
    }
    return;
  }

  if (mode === 'signup') {
    touched = { fullName: true, email: true, password: true, confirmPassword: true };
    if (!signupValidation.valid) {
      error =
        signupValidation.fullName ??
        signupValidation.email ??
        signupValidation.password ??
        signupValidation.confirmPassword ??
        'Please complete all required fields.';
      return;
    }
    busy = true;
    try {
      const res = await authState.signUpWithEmail(
        email.trim(),
        password,
        nextPath,
        undefined,
        fullName.trim(),
      );
      if (res.error) {
        error = res.error;
        return;
      }
      if (res.needsEmailConfirmation) {
        mode = 'verify';
        startCooldown();
        return;
      }
      await appState.loadFromCache();
      await appState.syncNow();
      await attachPendingOnboardingDraft();
      const target = appState.profile?.onboarding_completed ? nextPath : '/onboarding';
      await goto(resolve(target as '/'), { replaceState: true });
    } finally {
      busy = false;
    }
    return;
  }

  const parsed = v.safeParse(AuthCredentialsSchema, { email, password });
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Enter a valid email and password.';
    return;
  }

  busy = true;
  try {
    const res = await authState.signInWithEmail(parsed.output.email, parsed.output.password);
    if (res.error) {
      error = res.error;
      return;
    }
    await appState.loadFromCache();
    await appState.syncNow();
    await attachPendingOnboardingDraft();
    const target = appState.profile?.onboarding_completed ? nextPath : '/onboarding';
    await goto(resolve(target as '/'), { replaceState: true });
  } finally {
    busy = false;
  }
}

async function handleGoogle() {
  if (busy) return;
  error = null;
  busy = true;
  try {
    const res = await authState.signInWithGoogle(nextPath);
    if (res.error) error = res.error;
  } finally {
    busy = false;
  }
}

async function handleResend() {
  if (resendCooldown > 0) return;
  error = null;
  const res = await authState.resendVerification(email);
  if (res.error) error = res.error;
  else {
    info = 'Verification email resent.';
    startCooldown();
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
      {mode === 'signup' ? 'Create your account to save your plan.' : 'Adaptive nutrition, lifting, and training engine.'}
    </p>
  </div>

  {#if authState.sessionExpired}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-3 text-xs text-[var(--warn)] text-center">
      Your session expired. Sign in again to resume cloud sync.
    </div>
  {/if}

  {#if !authState.isConfigured}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-4 text-xs text-[var(--text-muted)] space-y-1.5">
      <p class="font-semibold text-[var(--warn)]">Supabase env vars not set yet</p>
      <p>
        Configure <code class="text-[var(--text)]">PUBLIC_SUPABASE_URL</code> and
        <code class="text-[var(--text)]">PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in <code class="text-[var(--text)]">.env</code>
        for Google &amp; email cloud auth.
      </p>
    </div>
  {/if}

  <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
    {#if mode === 'verify'}
      <div class="space-y-3 text-center">
        <h2 class="text-base font-bold">Verify your email</h2>
        <p class="text-xs text-[var(--text-muted)]">
          We sent a confirmation link to <strong class="text-[var(--text)]">{email}</strong>. Click the link to activate your account. Check your spam or junk folder if you don't see it.
        </p>
        {#if info}<p class="text-xs text-[var(--text)]">{info}</p>{/if}
        {#if error}<p class="text-xs text-[var(--danger)]">{error}</p>{/if}
        <button
          type="button"
          onclick={handleResend}
          disabled={resendCooldown > 0}
          class="w-full min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-xs disabled:opacity-40 cursor-pointer"
        >
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend verification email'}
        </button>
        <button type="button" onclick={() => switchMode('signin')} class="text-xs text-[var(--text-muted)] underline cursor-pointer">
          Back to sign in
        </button>
      </div>
    {:else}
      {#if mode === 'signin' || mode === 'signup'}
        <button
          type="button"
          onclick={handleGoogle}
          disabled={busy || !authState.isConfigured}
          class="w-full min-h-[48px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] font-semibold text-sm flex items-center justify-center gap-2.5 disabled:opacity-40 cursor-pointer"
        >
          <span class="text-base font-bold">G</span>
          Continue with Google
        </button>

        <div class="flex items-center gap-3 text-[11px] text-[var(--text-subtle)]">
          <div class="h-px flex-1 bg-[var(--border)]"></div>
          <span>or</span>
          <div class="h-px flex-1 bg-[var(--border)]"></div>
        </div>
      {/if}

      <form onsubmit={submit} class="space-y-3" novalidate>
        {#if mode === 'signup'}
          <div>
            <label for="auth-name" class="block text-xs text-[var(--text-muted)] mb-1">Full name</label>
            <input
              id="auth-name"
              type="text"
              required
              autocomplete="name"
              bind:value={fullName}
              oninput={() => (touched.fullName = true)}
              onblur={() => (touched.fullName = true)}
              placeholder="Alex Morgan"
              class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--text)]"
            />
            {#if touched.fullName && signupValidation.fullName}
              <p class="mt-1 text-[11px] text-[var(--danger)]">{signupValidation.fullName}</p>
            {/if}
          </div>
        {/if}

        <div>
          <label for="auth-email" class="block text-xs text-[var(--text-muted)] mb-1">Email</label>
          <input
            id="auth-email"
            type="email"
            required
            autocomplete="email"
            bind:value={email}
            oninput={() => (touched.email = true)}
            onblur={() => (touched.email = true)}
            class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--text)]"
          />
          {#if touched.email && !isValidEmail(email)}
            <p class="mt-1 text-[11px] text-[var(--danger)]">Enter a valid email address.</p>
          {/if}
        </div>

        {#if mode === 'signin' || mode === 'signup'}
          <div>
            <div class="flex items-center justify-between mb-1">
              <label for="auth-pw" class="text-xs text-[var(--text-muted)]">Password</label>
              {#if mode === 'signin'}
                <button type="button" onclick={() => switchMode('forgot')} class="text-[11px] text-[var(--text)] underline cursor-pointer">
                  Forgot password?
                </button>
              {/if}
            </div>
            <div class="relative">
              <input
                id="auth-pw"
                type={showPassword ? 'text' : 'password'}
                required
                autocomplete={mode === 'signin' ? 'current-password' : 'new-password'}
                bind:value={password}
                oninput={() => (touched.password = true)}
                onblur={() => (touched.password = true)}
                class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-3.5 pr-16 text-sm outline-none focus:border-[var(--text)]"
              />
              <button
                type="button"
                onclick={() => (showPassword = !showPassword)}
                class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {#if mode === 'signup' && touched.password && signupValidation.password}
              <p class="mt-1 text-[11px] text-[var(--danger)]">{signupValidation.password}</p>
            {/if}
          </div>

          {#if mode === 'signup'}
            <div>
              <label for="auth-pw-confirm" class="block text-xs text-[var(--text-muted)] mb-1">Confirm password</label>
              <div class="relative">
                <input
                  id="auth-pw-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autocomplete="new-password"
                  bind:value={confirmPassword}
                  oninput={() => (touched.confirmPassword = true)}
                  onblur={() => (touched.confirmPassword = true)}
                  class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-3.5 pr-16 text-sm outline-none focus:border-[var(--text)]"
                />
                <button
                  type="button"
                  onclick={() => (showConfirmPassword = !showConfirmPassword)}
                  class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)] cursor-pointer"
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {#if touched.confirmPassword && signupValidation.confirmPassword}
                <p class="mt-1 text-[11px] text-[var(--danger)]">{signupValidation.confirmPassword}</p>
              {/if}
            </div>

            {#if password.length > 0}
              <div class="space-y-1.5 rounded-xl bg-[var(--bg-elevated)] p-2.5 text-[11px]">
                <div class="flex items-center justify-between">
                  <span class="text-[var(--text-muted)]">Password strength</span>
                  <span class="font-bold {strength.score >= 3 ? 'text-[var(--text)]' : 'text-[var(--warn)]'}">{strength.label}</span>
                </div>
                <div class="grid grid-cols-4 gap-1 h-1.5">
                  {#each [1, 2, 3, 4] as bar (bar)}
                    <div class="rounded-full {strength.score >= bar ? (strength.score >= 3 ? 'bg-[var(--text)]' : 'bg-[var(--warn)]') : 'bg-[var(--border)]'}"></div>
                  {/each}
                </div>
                <p class="text-[var(--text-subtle)]">
                  Use 8+ chars with upper/lowercase and numbers or symbols.
                </p>
              </div>
            {/if}
          {/if}
        {/if}

        {#if error}
          <p class="text-xs text-[var(--danger)]">
            {error}
            {#if authState.lastErrorCode}
              <span class="ml-1 font-mono text-[10px] opacity-75">[{authState.lastErrorCode}]</span>
            {/if}
          </p>
        {/if}
        {#if info}
          <p class="text-xs text-[var(--text)]">{info}</p>
        {/if}

        <button
          type="submit"
          disabled={!canSubmit}
          class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-40 cursor-pointer"
        >
          {busy
            ? 'Please wait...'
            : mode === 'signin'
              ? 'Sign in with email'
              : mode === 'signup'
                ? 'Create account'
                : mode === 'forgot'
                  ? 'Send reset link'
                  : 'Send magic link'}
        </button>
      </form>

      <div class="flex items-center justify-between text-xs pt-1">
        {#if mode === 'signin'}
          <button type="button" onclick={() => switchMode('signup')} class="text-[var(--text)] font-semibold underline cursor-pointer">
            Create account
          </button>
          <button type="button" onclick={() => switchMode('magic')} class="text-[var(--text-muted)] cursor-pointer">
            Email magic link
          </button>
        {:else}
          <button type="button" onclick={() => switchMode('signin')} class="text-[var(--text)] font-semibold underline cursor-pointer">
            I already have an account
          </button>
        {/if}
      </div>
    {/if}
  </div>

  <p class="text-center text-[11px] text-[var(--text-subtle)]">
    By continuing, you agree to our <a href={resolve('/legal')} class="underline">Terms &amp; Privacy Policy</a>.
  </p>
  <p class="text-center text-xs text-[var(--text-muted)]">
    <a href={resolve('/download')} class="underline font-medium">Get the Android APK or install on iPhone</a>
  </p>
  <p class="text-center text-[10px] font-mono text-[var(--text-subtle)]">
    {APP_NAME} v{BUILD_STAMP.version} ({BUILD_STAMP.commit}) · {BUILD_STAMP.builtAt}
  </p>
</div>
