<script lang="ts">
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import {
  type FeedbackCategory,
  loadLocalFeedback,
  type LocalFeedbackItem,
  retryFeedbackItem,
  submitBetaFeedback,
} from '#lib/feedback/feedback';
import { appState } from '#lib/state/app.svelte';
import { uuid } from '#lib/units/convert';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';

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
let draftId = $state(uuid());
let submitting = $state(false);
let retryingId = $state<string | null>(null);
let error = $state<string | null>(null);
let submittedOk = $state(false);
let recent = $state<LocalFeedbackItem[]>([]);

onMount(async () => {
  if (typeof document !== 'undefined' && document.referrer) {
    try {
      route = new URL(document.referrer).pathname;
    } catch {
      route = '';
    }
  }
  const userId = authState.user?.id;
  if (!userId) return;
  recent = await loadLocalFeedback(userId);
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    for (const item of recent.filter((r) => !r.synced)) {
      const res = await retryFeedbackItem(userId, item.id);
      recent = res.list;
    }
  }
});

async function handleSubmit(e: SubmitEvent) {
  e.preventDefault();
  if (submitting) return;
  error = null;
  submittedOk = false;

  const userId = authState.user?.id;
  if (!userId) {
    error = 'Sign in to submit feedback.';
    return;
  }

  submitting = true;
  try {
    const res = await submitBetaFeedback({
      id: draftId,
      userId,
      category,
      route,
      message,
    });
    recent = res.list;
    if (res.item.synced) {
      message = '';
      draftId = uuid();
      submittedOk = true;
      appState.toast('Feedback sent — thank you!', 'success');
    } else {
      error = res.error ?? 'Saved locally; cloud submission pending.';
      message = '';
      draftId = uuid();
      appState.toast('Feedback saved locally — tap Retry when online', 'info');
    }
  } catch (err) {
    error = err instanceof Error ? err.message : 'Could not submit feedback.';
  } finally {
    submitting = false;
  }
}

async function handleRetry(id: string) {
  const userId = authState.user?.id;
  if (!userId || retryingId) return;
  retryingId = id;
  try {
    const res = await retryFeedbackItem(userId, id);
    recent = res.list;
    if (res.synced) {
      appState.toast('Feedback sent — thank you!', 'success');
    } else {
      appState.toast(res.error ?? 'Still unable to reach server', 'error');
    }
  } finally {
    retryingId = null;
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
        Report sent to the {APP_NAME} team! Thank you for helping improve the beta.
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
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5 space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold capitalize">{item.category}{item.route ? ` · ${item.route}` : ''}</span>
              <div class="flex items-center gap-2">
                <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold {item.synced ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">
                  {item.synced ? 'Sent' : 'Saved locally'}
                </span>
                {#if !item.synced}
                  <button
                    type="button"
                    disabled={retryingId === item.id}
                    onclick={() => void handleRetry(item.id)}
                    class="text-[11px] font-semibold text-[var(--accent)] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {retryingId === item.id ? 'Retrying…' : 'Retry'}
                  </button>
                {/if}
              </div>
            </div>
            <p class="text-[var(--text-muted)] line-clamp-3">{item.message}</p>
            {#if !item.synced && item.last_error}
              <p class="text-[11px] text-[var(--warn)]">{item.last_error}</p>
            {/if}
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
