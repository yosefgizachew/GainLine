<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
</script>

<div class="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
  <h1 class="text-xl font-bold tracking-tight">Something went wrong</h1>
  <p class="text-xs text-[var(--text-muted)] max-w-sm">
    {page.error?.message ?? 'An unexpected error occurred.'}
  </p>
  <div class="flex gap-2">
    <button
      type="button"
      onclick={() => location.reload()}
      class="h-10 px-4 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold cursor-pointer"
    >
      Retry
    </button>
    <a
      href={resolve('/')}
      class="h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold inline-flex items-center"
    >
      Home
    </a>
  </div>
</div>
