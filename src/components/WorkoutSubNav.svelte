<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  const items: Array<{
    href: '/lift' | '/workout/routines' | '/training' | '/workout/history' | '/exercises';
    label: string;
    match: (path: string) => boolean;
  }> = [
    { href: '/lift', label: 'Start', match: (p) => p === '/lift' },
    { href: '/workout/routines', label: 'Routines', match: (p) => p.startsWith('/workout/routines') },
    { href: '/training', label: 'Blocks', match: (p) => p.startsWith('/training') },
    { href: '/workout/history', label: 'History', match: (p) => p.startsWith('/workout/history') },
    { href: '/exercises', label: 'Exercises', match: (p) => p.startsWith('/exercises') },
  ];
</script>

<nav aria-label="Workout sections" class="grid grid-cols-5 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1 text-[11px] font-semibold">
  {#each items as item (item.href)}
    {@const active = item.match(page.url.pathname)}
    <a
      href={resolve(item.href)}
      class="min-h-[38px] rounded-xl flex items-center justify-center transition {active
        ? 'bg-[var(--accent)] text-zinc-950'
        : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
    >
      {item.label}
    </a>
  {/each}
</nav>
