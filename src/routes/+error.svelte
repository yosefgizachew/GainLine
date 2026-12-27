<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';

  const errMsg = $derived(page.error?.message ?? 'An unexpected error occurred.');
  const isChunkError = $derived(
    /dynamically imported module|importing a module script|chunkloaderror|loading chunk/i.test(errMsg),
  );

  async function reloadLatest() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache cleanup errors; still reload
    }
    location.reload();
  }
</script>

<div class="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
  <h1 class="text-xl font-bold tracking-tight">
    {isChunkError ? 'App update available' : 'Something went wrong'}
  </h1>
  <p class="text-xs text-[var(--text-muted)] max-w-sm">
    {isChunkError
      ? 'A newer version of TrackFuel was deployed. Reload to load the latest files (your saved data and login stay intact).'
      : errMsg}
  </p>
  <div class="flex gap-2">
    <button
      type="button"
      onclick={reloadLatest}
      class="btn-primary h-10 px-4 text-xs"
    >
      {isChunkError ? 'Reload latest version' : 'Retry'}
    </button>
    <a
      href={resolve('/')}
      class="btn-secondary h-10 px-4 text-xs"
    >
      Home
    </a>
  </div>
</div>
