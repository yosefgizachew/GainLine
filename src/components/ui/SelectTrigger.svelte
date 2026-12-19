<script lang="ts">
  import { getPlatform } from '#lib/platform/index';
  import Icon, { type IconName } from '../Icon.svelte';

  interface Props {
    label?: string;
    valueLabel: string;
    placeholder?: string;
    icon?: IconName;
    onclick: () => void;
    class?: string;
  }

  let { label, valueLabel, placeholder = 'Select...', icon, onclick, class: className = '' }: Props = $props();
</script>

<div class={className}>
  {#if label}
    <span class="block text-[11px] font-medium text-[var(--text-muted)] mb-1">{label}</span>
  {/if}
  <button
    type="button"
    onclick={() => {
      void getPlatform().haptics.impact('light');
      onclick();
    }}
    class="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-left text-xs font-semibold hover:bg-[var(--bg-hover)] active:scale-[0.99] transition cursor-pointer"
  >
    <span class="flex items-center gap-2 min-w-0 truncate">
      {#if icon}
        <Icon name={icon} size={15} class="text-[var(--accent)] shrink-0" />
      {/if}
      <span class="truncate {valueLabel ? 'text-[var(--text)]' : 'text-[var(--text-subtle)]'}">
        {valueLabel || placeholder}
      </span>
    </span>
    <Icon name="chevron-right" size={14} class="text-[var(--text-subtle)] rotate-90 shrink-0" />
  </button>
</div>
