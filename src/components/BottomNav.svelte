<script lang="ts">
import { resolve } from '$app/paths';
import { page } from '$app/state';
import Icon, { type IconName } from './Icon.svelte';

const tabs: Array<{
  href: '/' | '/lift' | '/weight' | '/foods' | '/settings';
  label: string;
  icon: IconName;
}> = [
  { href: '/', label: 'Today', icon: 'home' },
  { href: '/lift', label: 'Lift', icon: 'flame' },
  { href: '/weight', label: 'Weight', icon: 'scale' },
  { href: '/foods', label: 'Foods', icon: 'foods' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
];

function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/' || pathname === '/index.html';
  return pathname === href || pathname.startsWith(`${href}/`);
}
</script>

<nav
  aria-label="Primary"
  class="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--bg-elevated)]/92 backdrop-blur-lg pb-safe"
>
  <div class="mx-auto max-w-lg grid grid-cols-5">
    {#each tabs as tab (tab.href)}
      {@const active = isActive(tab.href, page.url.pathname)}
      <a
        href={resolve(tab.href)}
        class="flex flex-col items-center justify-center gap-1 min-h-[60px] py-2 text-[11px] font-medium transition active:scale-95 {active
          ? 'text-[var(--accent)]'
          : 'text-[var(--text-subtle)] hover:text-[var(--text-muted)]'}"
      >
        <Icon name={tab.icon} size={20} strokeWidth={active ? 2.2 : 1.8} />
        <span>{tab.label}</span>
      </a>
    {/each}
  </div>
</nav>
