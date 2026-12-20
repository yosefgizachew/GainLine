<script lang="ts">
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import { isAllowedRedirectPath } from '#lib/auth/security';
import { getSupabase } from '#lib/db/supabase';
import { attachPendingOnboardingDraft } from '#lib/onboarding/attach';
import { appState } from '#lib/state/app.svelte';

let status = $state('Completing sign-in...');
let error = $state<string | null>(null);

onMount(async () => {
  const next = isAllowedRedirectPath(page.url.searchParams.get('next'));
  const supabase = getSupabase();
  if (!supabase) {
    await goto(resolve('/auth'), { replaceState: true });
    return;
  }

  const code = page.url.searchParams.get('code');
  if (code) {
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
    if (exErr) {
      error = exErr.message;
      status = 'Sign-in could not be completed.';
      return;
    }
  }

  await authState.init();
  await appState.loadFromCache();
  await appState.syncNow();
  await attachPendingOnboardingDraft();
  const dest = appState.profile?.onboarding_completed ? next : '/onboarding';
  await goto(resolve(dest as '/'), { replaceState: true });
});
</script>

<div class="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
  <p class="text-sm font-semibold">{status}</p>
  {#if error}
    <p class="text-xs text-[var(--danger)]">{error}</p>
    <a href={resolve('/auth')} class="text-xs font-semibold text-[var(--accent)] underline">Back to sign in</a>
  {/if}
</div>
