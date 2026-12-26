<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
import { authState } from '#lib/auth/auth.svelte';
import { resolveOAuthCallbackUrl } from '#lib/auth/security';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
  import { getSupabase, supabaseConfigStatus } from '#lib/db/supabase';

  let origin = $state('');
  let sessionResult = $state<string | null>(null);

  const rawUrl = (import.meta.env.PUBLIC_SUPABASE_URL as string | undefined) ?? '';
  const hasKey = Boolean(
    import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
  );
  const supabaseHost = $derived.by(() => {
    try {
      return rawUrl ? new URL(rawUrl).host : '(missing)';
    } catch {
      return '(invalid URL)';
    }
  });

  onMount(() => {
    origin = window.location.origin;
  });

  async function testSession() {
    const supabase = getSupabase();
    if (!supabase) {
      sessionResult = `Not configured: ${supabaseConfigStatus.reason ?? 'unknown'}`;
      return;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      sessionResult = `Error: ${error.message}`;
    } else if (data.session?.user) {
      sessionResult = `Signed in (${data.session.user.id.slice(0, 8)}..., providers: ${authState.user?.providers.join(', ') || 'email'})`;
    } else {
      sessionResult = 'No active session (signed out)';
    }
  }
</script>

<div class="max-w-md mx-auto py-6 space-y-4">
  <div class="flex items-center justify-between">
    <h1 class="text-xl font-bold tracking-tight">{APP_NAME} Auth Diagnostics</h1>
    <a href={resolve('/auth')} class="text-xs font-semibold text-[var(--accent)] underline">Back to Sign In</a>
  </div>

  <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5 text-xs">
    <div>
      <span class="text-[var(--text-muted)]">Supabase Host:</span>
      <span class="font-mono font-semibold ml-1">{supabaseHost}</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">Publishable / Anon Key Present:</span>
      <span class="font-semibold ml-1 {hasKey ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}">{hasKey ? 'Yes' : 'No'}</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">Config Status:</span>
      <span class="font-semibold ml-1">{supabaseConfigStatus.ok ? 'OK' : supabaseConfigStatus.reason}</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">Current Origin:</span>
      <span class="font-mono ml-1">{origin || '(ssr)'}</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">App redirectTo:</span>
      <span class="font-mono break-all ml-1">{origin ? resolveOAuthCallbackUrl(origin) : '/auth/callback'}</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">Supabase Callback (paste in Google Cloud):</span>
      <span class="font-mono break-all ml-1">https://{supabaseHost}/auth/v1/callback</span>
    </div>
    <div>
      <span class="text-[var(--text-muted)]">Build:</span>
      <span class="font-mono ml-1">v{BUILD_STAMP.version} ({BUILD_STAMP.commit})</span>
    </div>
  </div>

  <button
    type="button"
    onclick={testSession}
    class="w-full h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer"
  >
    Test Session
  </button>

  {#if sessionResult}
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs font-mono">
      {sessionResult}
    </div>
  {/if}
</div>
