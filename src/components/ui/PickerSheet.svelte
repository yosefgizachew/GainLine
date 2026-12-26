<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { getPlatform } from '#lib/platform/index';
  import Icon, { type IconName } from '../Icon.svelte';

  export interface PickerOption<T extends string = string> {
    value: T;
    label: string;
    subtitle?: string;
    description?: string;
    badge?: string;
    badgeColor?: string;
    icon?: IconName;
  }

  interface Props<T extends string = string> {
    open: boolean;
    title: string;
    options: PickerOption<T>[];
    value?: T;
    values?: T[];
    multiple?: boolean;
    searchable?: boolean;
    onSelect?: (value: T) => void;
    onApply?: (values: T[]) => void;
    onClose: () => void;
  }

  let {
    open,
    title,
    options,
    value,
    values = [],
    multiple = false,
    searchable = false,
    onSelect,
    onApply,
    onClose,
  }: Props = $props();

  let search = $state('');
  let draftValues = $state<string[]>([]);
  let activeIndex = $state(0);
  let dragY = $state(0);
  let dragStartY = $state<number | null>(null);
  let panelEl = $state<HTMLDivElement | null>(null);
  let previouslyFocused: HTMLElement | null = null;
  let wasOpen = false;

  const filtered = $derived(
    search.trim()
      ? options.filter((o) => {
          const q = search.trim().toLowerCase();
          return (
            o.label.toLowerCase().includes(q) ||
            (o.subtitle?.toLowerCase().includes(q) ?? false) ||
            (o.description?.toLowerCase().includes(q) ?? false)
          );
        })
      : options,
  );

  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true;
      untrack(() => {
        previouslyFocused = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
        search = '';
        draftValues = Array.isArray(values) ? [...values] : [];
        dragY = 0;
        const selectedIdx = options.findIndex((o) =>
          multiple ? draftValues.includes(o.value) : o.value === value,
        );
        activeIndex = selectedIdx >= 0 ? selectedIdx : 0;
        void tick().then(() => panelEl?.focus());
      });
    } else if (!open && wasOpen) {
      wasOpen = false;
      untrack(() => {
        if (previouslyFocused) {
          previouslyFocused.focus?.();
          previouslyFocused = null;
        }
      });
    }
  });

  function isSelected(v: string): boolean {
    return multiple ? draftValues.includes(v) : v === value;
  }

  function handlePick(opt: PickerOption) {
    void getPlatform().haptics.impact('light');
    if (multiple) {
      draftValues = draftValues.includes(opt.value)
        ? draftValues.filter((x) => x !== opt.value)
        : [...draftValues, opt.value];
    } else {
      onSelect?.(opt.value);
      onClose();
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(filtered.length - 1, activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(0, activeIndex - 1);
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      handlePick(filtered[activeIndex]);
    }
  }

  function onTouchStart(e: TouchEvent) {
    dragStartY = e.touches[0]?.clientY ?? null;
  }
  function onTouchMove(e: TouchEvent) {
    if (dragStartY === null) return;
    const dy = (e.touches[0]?.clientY ?? dragStartY) - dragStartY;
    dragY = Math.max(0, dy);
  }
  function onTouchEnd() {
    if (dragY > 85) onClose();
    dragY = 0;
    dragStartY = null;
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
    <button
      type="button"
      class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default"
      transition:fade={{ duration: 150 }}
      onclick={onClose}
      aria-label="Close {title}"
    ></button>

    <div
      bind:this={panelEl}
      tabindex="-1"
      ontouchstart={onTouchStart}
      ontouchmove={onTouchMove}
      ontouchend={onTouchEnd}
      transition:fly={{ y: 260, duration: 220 }}
      style:transform={dragY > 0 ? `translateY(${dragY}px)` : undefined}
      class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl px-4 pt-3 pb-5 pb-safe max-h-[82vh] flex flex-col gap-3 outline-none"
    >
      <div class="mx-auto h-1 w-10 rounded-full bg-[var(--border)] sm:hidden"></div>

      <div class="flex items-center justify-between px-1">
        <h2 class="text-base font-bold tracking-tight">{title}</h2>
        <button
          type="button"
          onclick={onClose}
          class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
          aria-label="Close"
        >
          <Icon name="x" size={17} />
        </button>
      </div>

      {#if searchable || options.length > 8}
        <input
          bind:value={search}
          placeholder="Filter..."
          class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm outline-none focus:border-[var(--accent)]"
        />
      {/if}

      <div role="listbox" aria-multiselectable={multiple} class="overflow-y-auto space-y-1.5 pr-0.5">
        {#each filtered as opt, idx (opt.value)}
          {@const selected = isSelected(opt.value)}
          <button
            type="button"
            role="option"
            aria-selected={selected}
            onclick={() => handlePick(opt)}
            class="w-full min-h-[50px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer {selected
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : idx === activeIndex
                ? 'border-[var(--border)] bg-[var(--bg-hover)]'
                : 'border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'}"
          >
            <div class="flex items-center gap-3 min-w-0 flex-1">
              {#if opt.badge}
                <span
                  class="h-8 w-8 shrink-0 rounded-xl inline-flex items-center justify-center text-xs font-bold"
                  style:background={opt.badgeColor ? `${opt.badgeColor}22` : 'var(--bg-elevated)'}
                  style:color={opt.badgeColor ?? 'var(--text)'}
                >
                  {opt.badge}
                </span>
              {:else if opt.icon}
                <span class="h-8 w-8 shrink-0 rounded-xl bg-[var(--bg-elevated)] inline-flex items-center justify-center text-[var(--accent)]">
                  <Icon name={opt.icon} size={16} />
                </span>
              {/if}
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold truncate {selected ? 'text-[var(--accent)]' : 'text-[var(--text)]'}">{opt.label}</span>
                  {#if opt.subtitle}
                    <span class="text-[11px] text-[var(--text-subtle)] shrink-0">{opt.subtitle}</span>
                  {/if}
                </div>
                {#if opt.description}
                  <p class="text-xs text-[var(--text-muted)] line-clamp-2">{opt.description}</p>
                {/if}
              </div>
            </div>
            {#if selected}
              <Icon name="check" size={18} class="text-[var(--accent)] shrink-0" />
            {/if}
          </button>
        {:else}
          <p class="py-6 text-center text-xs text-[var(--text-muted)]">No matching options.</p>
        {/each}
      </div>

      {#if multiple}
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onclick={() => (draftValues = [])}
            class="min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onclick={() => {
              onApply?.(draftValues);
              onClose();
            }}
            class="min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
          >
            Apply ({draftValues.length})
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}
