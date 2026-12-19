<script lang="ts">
import { fly } from 'svelte/transition';
import { appState } from '#lib/state/app.svelte';
</script>

{#if appState.toasts.length > 0}
  <div class="fixed top-4 inset-x-0 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none pt-safe">
    {#each appState.toasts as toast (toast.id)}
      <div
        transition:fly={{ y: 12, duration: 220 }}
        class="pointer-events-auto max-w-sm w-full rounded-xl border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md {toast.tone === 'error'
          ? 'bg-[var(--danger)]/15 border-[var(--danger)]/40 text-[var(--text)]'
          : toast.tone === 'success'
            ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text)]'
            : 'bg-[var(--bg-card)]/95 border-[var(--border)] text-[var(--text)]'}"
      >
        {toast.text}
      </div>
    {/each}
  </div>
{/if}
