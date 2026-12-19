<script lang="ts">
  interface Props {
    value: number;
    min: number;
    max: number;
    step?: number;
    onchange: (val: number) => void;
  }

  let { value, min, max, step = 0.05, onchange }: Props = $props();

  const pct = $derived(max > min ? ((value - min) / (max - min)) * 100 : 0);
</script>

<div class="relative flex items-center h-8 select-none">
  <div class="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
    <div class="h-full bg-[var(--accent)] rounded-full" style:width="{pct}%"></div>
  </div>
  <input
    type="range"
    {min}
    {max}
    {step}
    {value}
    oninput={(e) => onchange(Number(e.currentTarget.value))}
    class="absolute inset-0 w-full opacity-0 cursor-pointer"
  />
  <div
    class="pointer-events-none absolute h-5 w-5 -translate-x-1/2 rounded-full bg-[var(--accent)] border-2 border-[var(--bg)] shadow-md"
    style:left="{pct}%"
  ></div>
</div>
