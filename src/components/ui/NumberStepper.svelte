<script lang="ts">
  import { getPlatform } from '#lib/platform/index';

  interface Props {
    value: number;
    step?: number;
    min?: number;
    max?: number;
    decimal?: boolean;
    onchange: (next: number) => void;
    ariaLabel?: string;
  }

  let {
    value,
    step = 1,
    min = 0,
    max = 9999,
    decimal = false,
    onchange,
    ariaLabel = 'Value',
  }: Props = $props();

  let draft = $state('');
  let focused = $state(false);

  $effect(() => {
    if (!focused) {
      draft = String(value);
    }
  });

  function commit(raw: string) {
    const normalized = raw.replace(',', '.').trim();
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      onchange(clamped);
      draft = String(clamped);
    } else {
      draft = String(value);
    }
  }

  function bump(delta: number) {
    const next = Math.max(min, Math.min(max, Number((value + delta).toFixed(2))));
    void getPlatform().haptics.impact('light');
    onchange(next);
  }
</script>

<div class="flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden min-h-[42px]">
  <button
    type="button"
    onclick={() => bump(-step)}
    class="h-10 w-8 shrink-0 text-sm font-bold text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 cursor-pointer"
    aria-label="Decrease {ariaLabel}"
  >
    −
  </button>
  <input
    type="text"
    inputmode={decimal ? 'decimal' : 'numeric'}
    value={focused ? draft : String(value)}
    aria-label={ariaLabel}
    onfocus={(e) => {
      focused = true;
      draft = String(value);
      e.currentTarget.select();
    }}
    oninput={(e) => {
      draft = e.currentTarget.value;
    }}
    onblur={() => {
      focused = false;
      commit(draft);
    }}
    class="w-full min-w-0 bg-transparent text-center text-xs font-semibold tabular-nums outline-none"
  />
  <button
    type="button"
    onclick={() => bump(step)}
    class="h-10 w-8 shrink-0 text-sm font-bold text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 cursor-pointer"
    aria-label="Increase {ariaLabel}"
  >
    +
  </button>
</div>
