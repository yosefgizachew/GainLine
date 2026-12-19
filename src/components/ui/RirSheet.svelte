<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { getPlatform } from '#lib/platform/index';

  interface Props {
    open: boolean;
    value: number | null;
    onSelect: (rir: number) => void;
    onClose: () => void;
  }

  let { open, value, onSelect, onClose }: Props = $props();

  const chips = [
    { rir: 0, label: '0 RIR', sub: 'RPE 10 · Failure' },
    { rir: 1, label: '1 RIR', sub: 'RPE 9 · 1 left' },
    { rir: 2, label: '2 RIR', sub: 'RPE 8 · 2 left' },
    { rir: 3, label: '3 RIR', sub: 'RPE 7 · 3 left' },
    { rir: 4, label: '4 RIR', sub: 'RPE 6 · Moderate' },
    { rir: 5, label: '5+ RIR', sub: 'Light / warm-up' },
  ];
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Effort RIR / RPE">
    <button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" transition:fade={{ duration: 150 }} onclick={onClose} aria-label="Close"></button>
    <div transition:fly={{ y: 220, duration: 200 }} class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe space-y-3 shadow-2xl">
      <div class="mx-auto h-1 w-10 rounded-full bg-[var(--border)] sm:hidden"></div>
      <h2 class="text-base font-bold text-center">Reps in Reserve (RIR / RPE)</h2>
      <div class="grid grid-cols-2 gap-2">
        {#each chips as c (c.rir)}
          {@const selected = value === c.rir}
          <button
            type="button"
            onclick={() => {
              void getPlatform().haptics.impact('light');
              onSelect(c.rir);
              onClose();
            }}
            class="min-h-[52px] rounded-2xl border px-3 py-2 text-left cursor-pointer {selected
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'}"
          >
            <p class="text-sm font-bold {selected ? 'text-[var(--accent)]' : ''}">{c.label}</p>
            <p class="text-[11px] text-[var(--text-muted)]">{c.sub}</p>
          </button>
        {/each}
      </div>
    </div>
  </div>
{/if}
