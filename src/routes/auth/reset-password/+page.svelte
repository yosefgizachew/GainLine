<script lang="ts">
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import { evaluatePasswordStrength } from '#lib/auth/security';

let password = $state('');
let confirm = $state('');
let busy = $state(false);
let error = $state<string | null>(null);
let done = $state(false);

const strength = $derived(evaluatePasswordStrength(password));

async function submit(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  if (password.length < 8) {
    error = 'Password must be at least 8 characters.';
    return;
  }
  if (password !== confirm) {
    error = 'Passwords do not match.';
    return;
  }
  busy = true;
  try {
    const res = await authState.updatePassword(password);
    if (res.error) error = res.error;
    else {
      done = true;
      setTimeout(() => void goto(resolve('/'), { replaceState: true }), 1200);
    }
  } finally {
    busy = false;
  }
}
</script>

<div class="min-h-[75vh] flex flex-col justify-center max-w-sm mx-auto space-y-4">
  <h1 class="text-xl font-bold tracking-tight">Set new password</h1>
  <form onsubmit={submit} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-3">
    <div>
      <label for="npw" class="block text-xs text-[var(--text-muted)] mb-1">New password</label>
      <input id="npw" type="password" autocomplete="new-password" bind:value={password} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm" />
      <p class="text-[11px] text-[var(--text-subtle)] mt-1">Strength: {strength.label}</p>
    </div>
    <div>
      <label for="cpw" class="block text-xs text-[var(--text-muted)] mb-1">Confirm password</label>
      <input id="cpw" type="password" autocomplete="new-password" bind:value={confirm} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm" />
    </div>
    {#if error}<p class="text-xs text-[var(--danger)]">{error}</p>{/if}
    {#if done}<p class="text-xs text-[var(--accent)]">Password updated! Redirecting...</p>{/if}
    <button type="submit" disabled={busy} class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">
      {busy ? 'Updating...' : 'Update password'}
    </button>
  </form>
</div>
