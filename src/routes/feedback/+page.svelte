<script lang="ts">
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { idbGet, idbPut } from '#lib/db/idb';
import { getSupabase } from '#lib/db/supabase';
import { getPlatform } from '#lib/platform/index';
import { appState } from '#lib/state/app.svelte';
import { uuid } from '#lib/units/convert';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';

type FeedbackCategory = 'bug' | 'sync' | 'ui' | 'performance' | 'other';

interface LocalFeedbackItem {
  id: string;
  user_id: string;
  category: FeedbackCategory;
  route: string;
  app_version: string;
  message: string;
  created_at: string;
  synced: boolean;
}

const CATEGORIES: Array<{ id: FeedbackCategory; label: string }> = [
  { id: 'bug', label: 'Bug' },
  { id: 'sync', label: 'Sync / Offline' },
  { id: 'ui', label: 'UI / Layout' },
  { id: 'performance', label: 'Performance' },
  { id: 'other', label: 'Other' },
];

let category = $state<FeedbackCategory>('bug');
let route = $state('');
let message = $state('');
let submitting = $state(false);
let error = $state<string | null>(null);
let submittedOk = $state(false);
let recent = $state<LocalFeedbackItem[]>([]);

function localKey() {
  return `beta_feedback_local:${authState.user?.id ?? 'anon'}`;
}

onMount(async () => {
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      route = new URL(document.referrer).pathname;
    } catch {
      route = '';
    }
  }
  const saved = await idbGet<{ key: string; value: LocalFeedbackItem[] }>('meta', localKey());
  recent = saved?.value ?? [];
});

async function handleSubmit(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  submittedOk = false;

  const cleanMsg = message.trim();
  if (cleanMsg.length < 5) {
    error = 'Please describe the issue in at least 5 characters.';
    return;
  }
  if (cleanMsg.length > 4000) {
    error = 'Message must be 4,000 characters or fewer.';
    return;
  }
  const userId = authState.user?.id;
  if (!userId) {
    error = 'Sign in to submit feedback.';
    return;
  }

  submitting = true;
  const item: LocalFeedbackItem = {
    id: uuid(),
    user_id: userId,
    category,
    route: route.trim(),
    app_version: `${APP_NAME} v${BUILD_STAMP.version} (${BUILD_STAMP.commit})`,
    message: cleanMsg,
    created_at: new Date().toISOString(),
    synced: false,
  };

  try {
    const supabase = getSupabase();
    if (supabase && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      const { error: dbErr } = await supabase.from('beta_feedback').insert({
        id: item.id,
        user_id: userId,
        category: item.category,
        route: item.route,
        app_version: item.app_version,
        message: item.message,
        device_info: {
          platform: getPlatform().name,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          viewport:
            typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
        },
      });
      if (!dbErr) {
        item.synced = true;
      } else {
        error = `Saved locally; cloud submission pending (${dbErr.message}).`;
      }
    } else {
      error = 'Offline: saved locally. Please retry when back online.';
    }

    const next = [item, ...recent].slice(0, 20);
    recent = next;
    await idbPut('meta', { key: localKey(), value: next });
    message = '';
    submittedOk = true;
    appState.toast(item.synced ? 'Feedback sent — thank you!' : 'Feedback saved locally', 'success');
  } finally {
    submitting = false;
  }
}
</script>

<div class="space-y-5">
  <header class="space-y-1">
    <a
      href={resolve('/settings')}
      class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
    >
      <Icon name="chevron-left" size={14} />
      Profile
    </a>
    <h1 class="text-xl font-bold tracking-tight">Beta Feedback &amp; Bug Report</h1>
    <p class="text-xs text-[var(--text-muted)]">
      Report bugs, sync issues, or layout glitches. App version ({BUILD_STAMP.version} · {BUILD_STAMP.commit}) is attached automatically.
    </p>
  </header>

  <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-3.5 py-2.5 text-xs text-[var(--warn)]">
    <strong>Sensitive info notice:</strong> Never include passwords, API keys, payment card numbers, or private medical records in bug reports or notes.
  </div>

  <form onsubmit={handleSubmit} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4">
    <div class="space-y-1.5">
      <p class="text-xs font-semibold text-[var(--text-muted)]">Category</p>
      <div class="flex flex-wrap gap-1.5">
        {#each CATEGORIES as cat (cat.id)}
          <button
            type="button"
            onclick={() => (category = cat.id)}
            class="min-h-[36px] px-3 rounded-xl border text-xs font-semibold cursor-pointer {category === cat.id
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {cat.label}
          </button>
        {/each}
      </div>
    </div>

    <label class="block space-y-1">
      <span class="text-xs font-semibold text-[var(--text-muted)]">Screen / Route (optional)</span>
      <input
        bind:value={route}
        placeholder="e.g. /lift, /analytics, /settings"
        class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
      />
    </label>

    <label class="block space-y-1">
      <span class="text-xs font-semibold text-[var(--text-muted)]">What happened?</span>
      <textarea
        bind:value={message}
        rows="4"
        placeholder="Describe what you tapped, what happened, and what you expected..."
        class="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs outline-none focus:border-[var(--accent)]"
      ></textarea>
    </label>

    {#if error}
      <p class="rounded-xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-3 py-2 text-xs text-[var(--warn)]">
        {error}
      </p>
    {/if}
    {#if submittedOk && !error}
      <p class="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
        Report received! Thank you for helping improve {APP_NAME}.
      </p>
    {/if}

    <button
      type="submit"
      disabled={submitting}
      class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold disabled:opacity-50 cursor-pointer"
    >
      {submitting ? 'Sending…' : 'Submit Feedback'}
    </button>
  </form>

  {#if recent.length > 0}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">Your Recent Reports</h2>
      <div class="space-y-2">
        {#each recent as item (item.id)}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5 space-y-1 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold capitalize">{item.category}{item.route ? ` · ${item.route}` : ''}</span>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold {item.synced ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">
                {item.synced ? 'Sent' : 'Saved locally'}
              </span>
            </div>
            <p class="text-[var(--text-muted)] line-clamp-3">{item.message}</p>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
