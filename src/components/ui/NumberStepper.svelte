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

  function bump(delta: number) {
    const next = Math.max(min, Math.min(max, Number((value + delta).toFixed(2))));
    void getPlatform().haptics.impact('light');
    onchange(next);
  }
</script>

<div class="flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] overflow-hidden min-h-[40px]">
  <button
    type="button"
    onclick={() => bump(-step)}
    class="h-10 w-8 shrink-0 text-sm font-bold text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 cursor-pointer"
    aria-label="Decrease {ariaLabel}"
  >
    −
  </button>
  <input
    type="number"
    inputmode={decimal ? 'decimal' : 'numeric'}
    step="any"
    {min}
    {max}
    {value}
    aria-label={ariaLabel}
    onfocus={(e) => e.currentTarget.select()}
    onchange={(e) => {
      const v = Number(e.currentTarget.value);
      onchange(Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : min);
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
