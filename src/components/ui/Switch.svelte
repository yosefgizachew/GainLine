<script lang="ts">
  import { getPlatform } from '#lib/platform/index';

  interface Props {
    checked: boolean;
    label: string;
    onchange: (checked: boolean) => void;
  }

  let { checked, label, onchange }: Props = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  onclick={() => {
    void getPlatform().haptics.impact('light');
    onchange(!checked);
  }}
  class="w-full flex items-center justify-between gap-3 py-1.5 text-left cursor-pointer"
>
  <span class="text-xs font-medium text-[var(--text-muted)]">{label}</span>
  <span
    class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors {checked
      ? 'bg-[var(--accent)] border-[var(--accent)]'
      : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
  >
    <span
      class="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform {checked
        ? 'translate-x-5'
        : 'translate-x-1'}"
    ></span>
  </span>
</button>
