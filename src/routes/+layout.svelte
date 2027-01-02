<script lang="ts">
import '../app.css';
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { APP_NAME } from '#lib/brand';
import { resolveRouteGuard } from '#lib/auth/security';
import { getSupabase } from '#lib/db/supabase';
import { initPlatform } from '#lib/platform/index';
import { pwaInstall } from '#lib/pwa/install.svelte';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { checkAppUpdate, type UpdateCheckResult } from '#lib/update/versionCheck';
import { goto, onNavigate } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import BottomNav from '../components/BottomNav.svelte';
import Toast from '../components/Toast.svelte';

let { children } = $props();
let swUpdateReady = $state(false);
let waitingWorker: ServiceWorker | null = null;
let appUpdate = $state<UpdateCheckResult | null>(null);
let profileReady = $state(false);

async function applySwUpdate() {
  try {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      await reg?.update();
    }
  } catch {
    // Fallback to reload
  }
  window.location.reload();
}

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
    void liftingState.syncNow();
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

  const stopPwaInstall = pwaInstall.init();
  let swReg: ServiceWorkerRegistration | undefined;
  const handleVisibility = () => {
    if (document.visibilityState === 'visible' && swReg) {
      void swReg.update();
    }
  };

  const isCapacitorNative =
    typeof (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
      ?.isNativePlatform === 'function' &&
    Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
        ?.isNativePlatform?.(),
    );

  if (!isCapacitorNative && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        swReg = reg;
        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorker = reg.waiting;
          swUpdateReady = true;
        }
        void reg.update();
        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener('statechange', () => {
            if (next.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorker = next;
              swUpdateReady = true;
            }
          });
        });
      })
      .catch(() => {
        // Ignore in dev mode when /sw.js is not generated
      });
    document.addEventListener('visibilitychange', handleVisibility);
  }

  void (async () => {
    try {
      await initPlatform(
        (url) => {
          if (url.includes('auth/callback')) {
            const parsed = new URL(url.replace('com.yosef.gainline://', 'https://app.local/'));
            void goto(resolve(`/auth/callback${parsed.search}${parsed.hash}` as '/'), { replaceState: true });
          }
        },
        (route) => {
          void goto(resolve(route as '/'));
        },
      );
      await authState.init();
      void checkAppUpdate().then((res) => {
        if (res && (res.updateAvailable || res.forceUpdate)) {
          appUpdate = res;
        }
      });
      await appState.loadFromCache();
      await liftingState.ensureLoaded();
      if (authState.user && !authState.user.isLocalOnly) {
        if (!appState.profile?.onboarding_completed) {
          await appState.syncNow();
        } else {
          void appState.syncNow();
        }
        void liftingState.syncNow();
      }
    } catch (err) {
      console.error('[GainLine Boot]', err);
      authState.initialized = true;
      appState.loading = false;
    } finally {
      profileReady = true;
    }
  })();

  return () => {
    stopPwaInstall();
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    window.removeEventListener('wheel', handleWheel);
    document.removeEventListener('visibilitychange', handleVisibility);
  };
});

$effect(() => {
  const guard = resolveRouteGuard({
    initialized: authState.initialized,
    loading: appState.loading || !profileReady,
    hasUser: Boolean(authState.user),
    onboardingCompleted: Boolean(appState.profile?.onboarding_completed),
    pathname: page.url.pathname,
  });
  if (guard.redirectTo) {
    void goto(resolve(guard.redirectTo as '/'), { replaceState: true });
  }
});

$effect(() => {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="robots"]');
  if (meta) {
    meta.setAttribute('content', isPrivateRoute ? 'noindex, nofollow' : 'index, follow');
  }
});

const isDashboardRoute = $derived(page.url.pathname === '/' || page.url.pathname === '/dashboard');
const isAnalyticsRoute = $derived(page.url.pathname.startsWith('/analytics'));
const isCallbackRoute = $derived(page.url.pathname.startsWith('/auth/callback'));
const isPrivateRoute = $derived(
  page.url.pathname !== '/' &&
    !page.url.pathname.startsWith('/download') &&
    !page.url.pathname.startsWith('/legal'),
);

const showNav = $derived(
  authState.initialized &&
    !appState.loading &&
    Boolean(authState.user) &&
    Boolean(appState.profile?.onboarding_completed) &&
    !page.url.pathname.startsWith('/auth') &&
    !page.url.pathname.startsWith('/legal') &&
    !page.url.pathname.startsWith('/download') &&
    !page.url.pathname.startsWith('/onboarding'),
);
</script>

<div
  class="min-h-screen bg-[var(--bg)] text-[var(--text)] pt-safe pl-safe pr-safe"
  data-route={isDashboardRoute ? 'dashboard' : undefined}
>
  {#if !isCallbackRoute && (!authState.initialized || appState.loading || !profileReady)}
    <div class="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
      <div class="h-10 w-10 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center animate-pulse">
        <div class="h-4 w-4 rounded-full bg-[var(--accent)]"></div>
      </div>
      <p class="text-sm font-medium text-[var(--text-muted)]">Loading {APP_NAME}...</p>
    </div>
  {:else if !authState.isConfigured && !page.url.pathname.startsWith('/legal') && !page.url.pathname.startsWith('/download')}
    <div class="min-h-screen flex items-center justify-center p-6">
      <div class="max-w-sm w-full rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-6 space-y-3 text-center">
        <h1 class="text-lg font-bold">Supabase Not Configured</h1>
        <p class="text-xs text-[var(--text-muted)]">
          {authState.configError ?? 'Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY in your environment.'}
        </p>
      </div>
    </div>
  {:else}
    {#if appUpdate?.forceUpdate}
      <div class="min-h-screen flex items-center justify-center p-6">
        <div class="max-w-sm w-full rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-6 space-y-4 text-center">
          <h1 class="text-xl font-bold">Update Required</h1>
          <p class="text-sm text-[var(--text-muted)]">
            TrackFuel v{appUpdate.latestVersion} is required to continue. Please install the latest version.
          </p>
          <a
            href={resolve('/download')}
            class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm flex items-center justify-center"
          >
            Go to Download
          </a>
        </div>
      </div>
    {:else}
      {#if appUpdate?.updateAvailable}
        <div class="bg-[var(--accent-soft)] border-b border-[var(--accent)]/40 px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <span class="font-medium text-[var(--accent)]">TrackFuel v{appUpdate.latestVersion} available</span>
          <a href={resolve('/download')} class="px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-bold">Update</a>
        </div>
      {/if}
      {#if swUpdateReady}
        <div class="bg-[var(--accent-soft)] border-b border-[var(--accent)]/40 px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <span class="font-medium text-[var(--accent)]">New version available</span>
          <button
            type="button"
            onclick={() => void applySwUpdate()}
            class="px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-bold cursor-pointer"
          >
            Reload
          </button>
        </div>
      {/if}
      {#if !appState.isOnline}
        <div class="bg-[var(--warn)]/15 border-b border-[var(--warn)]/40 px-4 py-1.5 text-center text-xs font-medium text-[var(--warn)]">
          Offline mode — changes are saved locally and will sync when back online.
        </div>
      {:else if (appState.lastSyncError && appState.lastSyncError !== 'offline') || liftingState.syncError}
        <div class="bg-[var(--danger)]/10 border-b border-[var(--danger)]/30 px-4 py-1.5 flex items-center justify-between gap-2 text-xs text-[var(--danger)]">
          <span class="truncate">{liftingState.syncError ?? appState.lastSyncError}</span>
          <button
            type="button"
            onclick={() => {
              void appState.syncNow();
              void liftingState.syncNow();
            }}
            class="px-2.5 py-1 rounded-lg bg-[var(--danger)] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      {/if}
      <main class="mx-auto {isAnalyticsRoute ? 'max-w-[1520px] px-4 sm:px-6 lg:px-8 2xl:px-10' : 'max-w-lg px-4'} pt-4 {showNav ? 'pb-28' : 'pb-10'}">
        {@render children()}
      </main>
      {#if showNav}
        <BottomNav />
      {/if}
      <Toast />
    {/if}
  {/if}
</div>
