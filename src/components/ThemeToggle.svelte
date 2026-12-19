<script lang="ts">
import { appState } from '#lib/state/app.svelte';
import Icon from './Icon.svelte';
</script>

<button
  type="button"
  onclick={() => appState.toggleTheme()}
  class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer"
  aria-label={appState.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
>
  <Icon name={appState.theme === 'dark' ? 'sun' : 'moon'} size={18} />
</button>
