<script lang="ts">
import { resolve } from '$app/paths';
import { page } from '$app/state';
import { appState } from '#lib/state/app.svelte';
import { analyticsState } from '#lib/state/analytics.svelte';
import Icon, { type IconName } from './Icon.svelte';

const tabs: Array<{
  href: '/' | '/foods' | '/lift' | '/analytics' | '/weight' | '/settings';
  label: string;
  icon: IconName;
  matchPrefixes: string[];
}> = [
  { href: '/', label: 'Home', icon: 'home', matchPrefixes: ['/'] },
  { href: '/foods', label: 'Food', icon: 'foods', matchPrefixes: ['/foods', '/photo'] },
  { href: '/lift', label: 'Workout', icon: 'flame', matchPrefixes: ['/lift', '/workout', '/training', '/exercises'] },
  { href: '/analytics', label: 'Analytics', icon: 'chart', matchPrefixes: ['/analytics'] },
  { href: '/weight', label: 'Progress', icon: 'checkin', matchPrefixes: ['/weight', '/checkin', '/cardio', '/dashboard'] },
  { href: '/settings', label: 'Profile', icon: 'user', matchPrefixes: ['/settings', '/feedback', '/dev'] },
];

function isActive(tab: (typeof tabs)[number], pathname: string): boolean {
  if (tab.href === '/') return pathname === '/' || pathname === '/index.html';
  return tab.matchPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const checkinReady = $derived.by(() => {
  if (!appState.profile) return false;
  if (appState.weights.filter((w) => !w.deleted_at).length < 4) return false;
  const last = appState.checkins[0]?.date;
  if (!last) return true;
  const daysSince = (Date.now() - new Date(last).getTime()) / (1000 * 60 * 60 * 24);
  return daysSince >= 7;
});
</script>

<nav
  aria-label="Primary"
  class="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--bg-elevated)]/92 backdrop-blur-lg pb-safe"
>
  <div class="mx-auto max-w-lg grid grid-cols-6">
    {#each tabs as tab (tab.href)}
      {@const active = isActive(tab, page.url.pathname)}
      <a
        href={resolve(tab.href)}
        class="relative flex flex-col items-center justify-center gap-1 min-h-[60px] py-2 text-[10px] font-medium transition active:scale-95 {active
          ? 'text-[var(--accent)] font-semibold'
          : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
      >
        <span class="relative inline-flex">
          <Icon name={tab.icon} size={20} strokeWidth={active ? 2.2 : 1.8} />
          {#if tab.href === '/weight' && checkinReady}
            <span
              class="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-elevated)]"
              aria-label="New check-in ready"
            ></span>
          {:else if tab.href === '/analytics' && analyticsState.unreadCount > 0}
            <span
              class="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-elevated)]"
              aria-label="New weekly analytics report"
            ></span>
          {/if}
        </span>
        <span>{tab.label}</span>
        {#if active}
          <span class="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent)] transition-all"></span>
        {/if}
      </a>
    {/each}
  </div>
</nav>
