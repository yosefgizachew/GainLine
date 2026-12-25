<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { getPlatform } from '#lib/platform/index';
  import { todayIso } from '#lib/units/convert';
  import Icon from '../Icon.svelte';

  interface Props {
    open: boolean;
    title?: string;
    value: string;
    onSelect: (dateIso: string) => void;
    onClose: () => void;
  }

  let { open, title = 'Select date', value, onSelect, onClose }: Props = $props();

  let viewYear = $state(2026);
  let viewMonth = $state(11);

  $effect(() => {
    if (open) {
      const base = value || todayIso();
      const [y, m] = base.split('-').map(Number);
      viewYear = y;
      viewMonth = m - 1;
    }
  });

  const monthLabel = $derived(
    new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  );

  const cells = $derived.by(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const out: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDay; i += 1) out.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      out.push({ iso, day: d });
    }
    return out;
  });

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    viewYear = d.getUTCFullYear();
    viewMonth = d.getUTCMonth();
  }

  function pick(iso: string) {
    void getPlatform().haptics.impact('light');
    onSelect(iso);
    onClose();
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
    <button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" transition:fade={{ duration: 150 }} onclick={onClose} aria-label="Close"></button>
    <div transition:fly={{ y: 240, duration: 220 }} class="relative z-10 w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe space-y-3 shadow-2xl">
      <div class="flex items-center justify-between">
        <button type="button" onclick={() => shiftMonth(-1)} class="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] inline-flex items-center justify-center cursor-pointer" aria-label="Previous month">
          <Icon name="chevron-left" size={16} />
        </button>
        <span class="text-sm font-bold">{monthLabel}</span>
        <button type="button" onclick={() => shiftMonth(1)} class="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] inline-flex items-center justify-center cursor-pointer" aria-label="Next month">
          <Icon name="chevron-right" size={16} />
        </button>
      </div>

      <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--text-subtle)]">
        {#each ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as wd (wd)}
          <span>{wd}</span>
        {/each}
      </div>

      <div class="grid grid-cols-7 gap-1">
        {#each cells as c, i (i)}
          {#if c.iso && c.day}
            {@const selected = c.iso === value}
            <button
              type="button"
              onclick={() => c.iso && pick(c.iso)}
              class="h-10 rounded-xl text-xs font-semibold tabular-nums transition cursor-pointer {selected
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold'
                : 'hover:bg-[var(--bg-hover)] text-[var(--text)]'}"
            >
              {c.day}
            </button>
          {:else}
            <div></div>
          {/if}
        {/each}
      </div>

      <button
        type="button"
        onclick={() => pick(todayIso())}
        class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
      >
        Today
      </button>
    </div>
  </div>
{/if}
