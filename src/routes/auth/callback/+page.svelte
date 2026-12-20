<script lang="ts">
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import { isAllowedRedirectPath, mapAuthErrorDetailed, parseOAuthCallbackParams } from '#lib/auth/security';
import { getSupabase } from '#lib/db/supabase';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';

let status = $state('Completing sign-in...');
let error = $state<string | null>(null);
let errorCode = $state<string | null>(null);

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

  if (parsed.code) {
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(parsed.code);
    if (exErr) {
      const mapped = mapAuthErrorDetailed(exErr.message);
      error = mapped.message;
      errorCode = mapped.code;
      status = 'Sign-in could not be completed.';
      console.error(`[GainLine Auth ${mapped.code}] exchangeCodeForSession: ${exErr.message}`);
      return;
    }
  }

  let storedNext = '/';
  try {
    storedNext = isAllowedRedirectPath(sessionStorage.getItem('gainline_auth_next'));
    sessionStorage.removeItem('gainline_auth_next');
  } catch {
    // Ignore
  }
  const targetNext = parsed.next !== '/' ? parsed.next : storedNext;

  await authState.init();
  await appState.loadFromCache();
  await appState.syncNow();
  const attached = await attachPendingOnboardingDraft();
  const dest = attached ? '/' : appState.profile?.onboarding_completed ? targetNext : '/onboarding';
  await goto(resolve(dest as '/'), { replaceState: true });
});
</script>

<div class="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
  <p class="text-sm font-semibold">{status}</p>
  {#if error}
    <p class="text-xs text-[var(--danger)] max-w-sm">{error}</p>
    {#if errorCode}
      <p class="text-[11px] font-mono text-[var(--text-subtle)]">{errorCode}</p>
    {/if}
    <a href={resolve('/auth')} class="text-xs font-semibold text-[var(--accent)] underline">Back to sign in</a>
  {/if}
</div>
