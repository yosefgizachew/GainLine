<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { getPlatform } from '#lib/platform/index';

  interface Props {
    open: boolean;
    seconds: number;
    onStart: (seconds: number) => void;
    onClose: () => void;
  }

  let { open, seconds, onStart, onClose }: Props = $props();

  const presets = [30, 60, 90, 120, 180];
  const wheelValues = Array.from({ length: 16 }, (_, i) => (i + 1) * 15);
  let draft = $state(90);

  $effect(() => {
    if (open) draft = seconds > 0 ? seconds : 90;
  });

  function formatSec(s: number): string {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem ? `${rem}s` : ''}` : `${s}s`;
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Rest timer">
    <button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" transition:fade={{ duration: 150 }} onclick={onClose} aria-label="Close"></button>
    <div transition:fly={{ y: 240, duration: 220 }} class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe space-y-4 shadow-2xl">
      <div class="mx-auto h-1 w-10 rounded-full bg-[var(--border)] sm:hidden"></div>
      <h2 class="text-base font-bold text-center">Rest Timer</h2>

      <div class="grid grid-cols-5 gap-1.5">
        {#each presets as p (p)}
          <button
            type="button"
            onclick={() => {
              draft = p;
              void getPlatform().haptics.impact('light');
            }}
            class="min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer {draft === p
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
          >
            {formatSec(p)}
          </button>
        {/each}
      </div>

      <!-- Scroll-wheel style list -->
      <div class="max-h-40 overflow-y-auto snap-y snap-mandatory rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] divide-y divide-[var(--border)]/40">
        {#each wheelValues as v (v)}
          <button
            type="button"
            onclick={() => (draft = v)}
            class="w-full snap-center py-2.5 text-sm font-semibold tabular-nums cursor-pointer {draft === v
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--text-muted)]'}"
          >
            {formatSec(v)}
          </button>
        {/each}
      </div>

      <button
        type="button"
        onclick={() => {
          onStart(draft);
          onClose();
        }}
        class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer"
      >
        Start {formatSec(draft)} timer
      </button>
    </div>
  </div>
{/if}
