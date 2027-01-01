<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  const items: Array<{
    href: '/weight' | '/checkin' | '/cardio' | '/dashboard';
    label: string;
    match: (path: string) => boolean;
  }> = [
    { href: '/weight', label: 'Weight', match: (p) => p === '/weight' },
    { href: '/checkin', label: 'Check-in', match: (p) => p.startsWith('/checkin') },
    { href: '/cardio', label: 'Cardio', match: (p) => p.startsWith('/cardio') },
    { href: '/dashboard', label: 'Charts', match: (p) => p.startsWith('/dashboard') },
  ];
</script>

<nav aria-label="Progress sections" class="grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1 text-[11px] font-semibold">
  {#each items as item (item.href)}
    {@const active = item.match(page.url.pathname)}
    <a
      href={resolve(item.href)}
      class="min-h-[38px] rounded-xl flex items-center justify-center transition {active
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
    >
      {item.label}
    </a>
  {/each}
</nav>
