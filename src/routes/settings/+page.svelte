<script lang="ts">
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { getPlanId } from '#lib/entitlements/index';
import { formatExerciseName, type ExerciseNameStyle } from '#lib/exercises/index';
import { getPlatform } from '#lib/platform/index';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { todayIso } from '#lib/units/convert';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';
import ThemeToggle from '../../components/ThemeToggle.svelte';

let confirmDelete = $state(false);
let deleteBusy = $state(false);

onMount(() => {
  void liftingState.ensureLoaded();
});

const previewSamples = [
  { name: 'Lateral Raise (Cable)', movement: 'Lateral Raise', equipment: ['cable' as const], variant: '', implied_equipment: false, display_name_override: null },
  { name: 'Bench Press (Barbell)', movement: 'Bench Press', equipment: ['barbell' as const], variant: '', implied_equipment: false, display_name_override: null },
];

async function setUnits(units: 'kg' | 'lb') {
  await appState.updateProfile({ units });
  appState.toast(`Units set to ${units}`, 'success');
}

async function exportAllJson() {
  const json = appState.exportJson();
  await getPlatform().files.saveFile(
    `trackfuel-backup-${todayIso()}.json`,
    json,
    'application/json',
  );
  appState.toast('JSON backup exported', 'success');
}

async function handleSignOut() {
  await authState.signOut();
  await goto(resolve('/auth'), { replaceState: true });
}

async function handleDeleteAccount() {
  deleteBusy = true;
  try {
    const res = await authState.deleteAccount();
    if (res.error) {
      appState.toast(res.error, 'error');
      return;
    }
    appState.profile = null;
    appState.weights = [];
    appState.foods = [];
    appState.customFoods = [];
    appState.savedMeals = [];
    appState.checkins = [];
    await goto(resolve('/auth'), { replaceState: true });
  } finally {
    deleteBusy = false;
    confirmDelete = false;
  }
}
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Profile</h1>
      <p class="text-xs text-[var(--text-muted)]">Units, equipment, muscle landmarks, backup &amp; account.</p>
    </div>
    <ThemeToggle />
  </header>

  <section class="grid grid-cols-2 gap-2.5">
    <a href={resolve('/exercises')} class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-xs font-semibold hover:bg-[var(--bg-hover)] transition">
      My Equipment →
      <span class="block text-[11px] font-normal text-[var(--text-muted)] mt-0.5">Filter usable exercises</span>
    </a>
    <a href={resolve('/training')} class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-xs font-semibold hover:bg-[var(--bg-hover)] transition">
      Muscle Landmarks →
      <span class="block text-[11px] font-normal text-[var(--text-muted)] mt-0.5">MV / MEV / MAV / MRV</span>
    </a>
  </section>

  <!-- Units & Profile -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <p class="text-sm font-semibold">Units</p>
        <p class="text-xs text-[var(--text-muted)]">Always stored metric in database.</p>
      </div>
      <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]">
        {#each (['kg', 'lb'] as const) as u (u)}
          <button
            type="button"
            onclick={() => setUnits(u)}
            class="px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer {appState.units === u
              ? 'bg-[var(--accent)] text-zinc-950'
              : 'text-[var(--text-muted)]'}"
          >
            {u}
          </button>
        {/each}
      </div>
    </div>

    <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between">
      <div>
        <p class="text-sm font-semibold">Plan</p>
        <p class="text-xs text-[var(--text-muted)] capitalize">{getPlanId()} (all features unlocked)</p>
      </div>
      <a
        href={resolve('/onboarding')}
        class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-hover)]"
      >
        Edit goals
      </a>
    </div>

    <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div>
        <p class="text-sm font-semibold">Exercise Name Style</p>
        <p class="text-xs text-[var(--text-muted)]">Applies across library, logger, history, charts, and exports.</p>
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        {#each ([
          { k: 'movement_paren', l: 'Movement (Eq)' },
          { k: 'equipment_first', l: 'Eq Movement' },
          { k: 'movement_dash', l: 'Movement - Eq' },
        ] as Array<{ k: ExerciseNameStyle; l: string }>) as opt (opt.k)}
          <button
            type="button"
            onclick={() => liftingState.setNameStyle(opt.k)}
            class="min-h-[38px] rounded-xl border text-[11px] font-semibold cursor-pointer {liftingState.nameStyle === opt.k
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {opt.l}
          </button>
        {/each}
      </div>
      <div class="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-muted)] space-y-0.5">
        <p class="text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">Live preview</p>
        {#each previewSamples as sample (sample.name)}
          <p class="font-medium text-[var(--text)]">{formatExerciseName(sample, liftingState.nameStyle)}</p>
        {/each}
      </div>
      <button
        type="button"
        onclick={async () => {
          const count = await liftingState.mergeDuplicateExercises();
          appState.toast(count > 0 ? `Merged ${count} duplicate exercise(s)` : 'No duplicate exercises found', 'info');
        }}
        class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        Merge duplicate exercises
      </button>
    </div>
  </section>

  <!-- Sync -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <div>
        <p class="text-sm font-semibold flex items-center gap-2">
          <Icon name="cloud" size={16} class="text-[var(--accent)]" />
          Sync status
        </p>
        <p class="text-xs text-[var(--text-muted)]">
          {#if !appState.isCloudUser}
            Local-only IndexedDB mode (configure Supabase env vars for cloud sync).
          {:else if !appState.isOnline}
            Offline · {appState.pendingOutbox} changes queued.
          {:else if appState.lastSyncError}
            Sync error: {appState.lastSyncError}
          {:else}
            Up to date · {appState.pendingOutbox} queued.
          {/if}
        </p>
      </div>
      {#if appState.isCloudUser}
        <button
          type="button"
          onclick={() => appState.syncNow()}
          disabled={appState.syncing}
          class="rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] px-3.5 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          {appState.syncing ? 'Syncing...' : 'Sync now'}
        </button>
      {/if}
    </div>
  </section>

  <!-- Full JSON Backup -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <div>
        <p class="text-sm font-semibold">Full JSON Backup</p>
        <p class="text-xs text-[var(--text-muted)]">Complete backup of all TrackFuel data. Per-section CSVs live inside Foods, Lift, Cardio, and Weight.</p>
      </div>
      <button
        type="button"
        onclick={exportAllJson}
        class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
      >
        <Icon name="download" size={14} />
        Export
      </button>
    </div>
  </section>

  <!-- Account -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <div class="min-w-0 pr-3">
        <p class="text-sm font-semibold flex items-center gap-2">
          <Icon name="user" size={15} class="text-[var(--text-muted)]" />
          Account
        </p>
        <p class="text-xs text-[var(--text-muted)] truncate">
          {authState.user?.email ?? 'Local profile (no email linked)'}
        </p>
      </div>
      <button
        type="button"
        onclick={handleSignOut}
        class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
      >
        <Icon name="log-out" size={14} />
        Sign out
      </button>
    </div>

    <div class="pt-3 border-t border-[var(--border)]">
      {#if !confirmDelete}
        <button
          type="button"
          onclick={() => (confirmDelete = true)}
          class="text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer"
        >
          Delete account and all local data
        </button>
      {:else}
        <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 space-y-2.5">
          <p class="text-xs text-[var(--text)]">
            This permanently deletes your account and wipes all cached data on this device. Export a backup first if you want to keep your history.
          </p>
          <div class="flex gap-2">
            <button
              type="button"
              onclick={handleDeleteAccount}
              disabled={deleteBusy}
              class="flex-1 min-h-[40px] rounded-xl bg-[var(--danger)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {deleteBusy ? 'Deleting...' : 'Confirm delete'}
            </button>
            <button
              type="button"
              onclick={() => (confirmDelete = false)}
              class="flex-1 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      {/if}
    </div>
  </section>

  <!-- About & Licenses -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
    <p class="text-sm font-semibold">About &amp; Data Attributions</p>
    <ul class="space-y-1.5 text-xs text-[var(--text-muted)] leading-relaxed">
      <li>
        <span class="font-medium text-[var(--text)]">USDA FoodData Central</span> — Foundation, SR Legacy &amp; Survey (FNDDS) datasets (Public Domain / CC0).
      </li>
      <li>
        <span class="font-medium text-[var(--text)]">Open Food Facts</span> — Packaged food &amp; barcode lookups licensed under ODbL 1.0 (openfoodfacts.org).
      </li>
      <li>
        <span class="font-medium text-[var(--text)]">Free Exercise DB</span> — Exercise catalog and demonstration frames (Unlicense; personal/educational use).
      </li>
    </ul>
  </section>

  <!-- Medical disclaimer -->
  <p class="px-2 text-[11px] leading-relaxed text-[var(--text-subtle)] text-center">
    TrackFuel is a personal nutrition and training tracking tool, not medical advice. Consult a qualified healthcare professional before making significant dietary or exercise changes.
  </p>
</div>
