<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import type { SetType } from '#lib/exercises/types';
  import { getPlatform } from '#lib/platform/index';
  import Icon from '../Icon.svelte';

  interface Props {
    open: boolean;
    setNumber: number;
    value: SetType;
    onSelect: (type: SetType) => void;
    onRemove: () => void;
    onClose: () => void;
  }

  let { open, setNumber, value, onSelect, onRemove, onClose }: Props = $props();

  const items = $derived<Array<{ type: SetType; badge: string; color: string; title: string; desc: string }>>([
    { type: 'working', badge: String(setNumber), color: '#10b981', title: 'Normal Set', desc: 'Counts toward volume, PRs, and weekly hard sets.' },
    { type: 'warm-up', badge: 'W', color: '#f59e0b', title: 'Warm-up Set', desc: 'Excluded from volume, PRs, and hard-set counts.' },
    { type: 'drop', badge: 'D', color: '#c084fc', title: 'Drop Set', desc: 'Reduced load immediately after failure; counts as volume.' },
    { type: 'failure', badge: 'F', color: '#f43f5e', title: 'Failure Set', desc: 'Taken to 0 RIR / momentary muscular failure.' },
  ]);

  function choose(t: SetType) {
    void getPlatform().haptics.impact('light');
    onSelect(t);
    onClose();
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Set type">
    <button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" transition:fade={{ duration: 150 }} onclick={onClose} aria-label="Close"></button>
    <div transition:fly={{ y: 240, duration: 220 }} class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe space-y-3 shadow-2xl">
      <div class="mx-auto h-1 w-10 rounded-full bg-[var(--border)] sm:hidden"></div>
      <div class="flex items-center justify-between px-1">
        <h2 class="text-base font-bold">Set {setNumber} type</h2>
        <button type="button" onclick={onClose} class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={17} />
        </button>
      </div>

      <div class="space-y-1.5">
        {#each items as it (it.type)}
          {@const selected = it.type === value}
          <button
            type="button"
            onclick={() => choose(it.type)}
            class="w-full min-h-[52px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left cursor-pointer {selected
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'}"
          >
            <div class="flex items-center gap-3">
              <span
                class="h-8 w-8 rounded-xl inline-flex items-center justify-center text-xs font-bold shrink-0"
                style:background="{it.color}22"
                style:color={it.color}
              >
                {it.badge}
              </span>
              <div>
                <p class="text-sm font-semibold">{it.title}</p>
                <p class="text-xs text-[var(--text-muted)]">{it.desc}</p>
              </div>
            </div>
            {#if selected}
              <Icon name="check" size={17} class="text-[var(--accent)] shrink-0" />
            {/if}
          </button>
        {/each}
      </div>

      <button
        type="button"
        onclick={() => {
          onRemove();
          onClose();
        }}
        class="w-full min-h-[46px] rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger)] text-xs font-bold cursor-pointer"
      >
        Remove set
      </button>
    </div>
  </div>
{/if}
