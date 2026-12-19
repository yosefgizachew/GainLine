<script lang="ts">
import '../app.css';
import { pwaInfo } from 'virtual:pwa-info';
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { appState } from '#lib/state/app.svelte';
import { goto, onNavigate } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import BottomNav from '../components/BottomNav.svelte';
import Toast from '../components/Toast.svelte';

let { children } = $props();
const webManifestLink = $derived(pwaInfo ? pwaInfo.webManifest.linkTag : '');

onNavigate((navigation) => {
  if (!document.startViewTransition) return;
  return new Promise((done) => {
    document.startViewTransition(async () => {
      done();
      await navigation.complete;
    });
  });
});

onMount(() => {
  const handleOnline = () => {
    appState.isOnline = true;
    void appState.syncNow();
  };
  const handleOffline = () => {
    appState.isOnline = false;
  };
  const handleWheel = (e: WheelEvent) => {
    const active = document.activeElement;
    if (
      active instanceof HTMLInputElement &&
      (active.type === 'number' || active.inputMode === 'decimal' || active.inputMode === 'numeric')
    ) {
      active.blur();
      e.preventDefault();
    }
  };
  appState.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  window.addEventListener('wheel', handleWheel, { passive: false });

  void (async () => {
    await authState.init();
    await appState.loadFromCache();
    if (authState.user && !authState.user.isLocalOnly) {
      await appState.syncNow();
    }
  })();

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    window.removeEventListener('wheel', handleWheel);
  };
});

$effect(() => {
  if (!authState.initialized || appState.loading) return;
  const path = page.url.pathname;
  const isAuthRoute = path.startsWith('/auth');
  const isOnboardingRoute = path.startsWith('/onboarding');

  if (!authState.user && !isAuthRoute) {
    void goto(resolve('/auth'), { replaceState: true });
    return;
  }

  if (
    authState.user &&
    !appState.profile?.onboarding_completed &&
    !isOnboardingRoute &&
    !isAuthRoute
  ) {
    void goto(resolve('/onboarding'), { replaceState: true });
  }
});

const showNav = $derived(
  authState.initialized &&
    !appState.loading &&
    Boolean(authState.user) &&
    Boolean(appState.profile?.onboarding_completed) &&
    !page.url.pathname.startsWith('/auth') &&
    !page.url.pathname.startsWith('/onboarding'),
);
</script>

<svelte:head>
  {@html webManifestLink}
</svelte:head>

<div class="min-h-screen bg-[var(--bg)] text-[var(--text)] pt-safe pl-safe pr-safe">
  {#if !authState.initialized || appState.loading}
    <div class="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
      <div class="h-10 w-10 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center animate-pulse">
        <div class="h-4 w-4 rounded-full bg-[var(--accent)]"></div>
      </div>
      <p class="text-sm font-medium text-[var(--text-muted)]">Loading TrackFuel...</p>
    </div>
  {:else}
    {#if !appState.isOnline}
      <div class="bg-[var(--warn)]/15 border-b border-[var(--warn)]/40 px-4 py-1.5 text-center text-xs font-medium text-[var(--warn)]">
        Offline mode — changes are saved locally and will sync when back online.
      </div>
    {/if}
    <main class="mx-auto max-w-lg px-4 pt-4 {showNav ? 'pb-28' : 'pb-10'}">
      {@render children()}
    </main>
    {#if showNav}
      <BottomNav />
    {/if}
    <Toast />
  {/if}
</div>
