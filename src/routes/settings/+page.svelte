<script lang="ts">
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { formatExerciseName, type ExerciseNameStyle } from '#lib/exercises/index';
import { CUISINE_PACKS, type CuisinePackId } from '#lib/foodPresets/packs';
import { COUNTRY_OPTIONS, type FirstDayOfWeek } from '#lib/i18n/region';
import { getPlatform } from '#lib/platform/index';
import { analyticsState } from '#lib/state/analytics.svelte';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { todayIso } from '#lib/units/convert';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';
import ThemeToggle from '../../components/ThemeToggle.svelte';
import PickerSheet from '../../components/ui/PickerSheet.svelte';
import SelectTrigger from '../../components/ui/SelectTrigger.svelte';
import Switch from '../../components/ui/Switch.svelte';

let confirmDelete = $state(false);
let deleteBusy = $state(false);
let deletePhrase = $state('');

let displayNameInput = $state('');
let savingName = $state(false);
let countryPickerOpen = $state(false);

onMount(() => {
  void liftingState.ensureLoaded();
  void analyticsState.ensureLoaded();
  displayNameInput = authState.user?.displayName ?? '';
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
  if (deletePhrase.trim() !== 'DELETE') {
    appState.toast('Type DELETE to confirm account deletion', 'error');
    return;
  }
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
    appState.measurements = [];
    await goto(resolve('/auth'), { replaceState: true });
  } finally {
    deleteBusy = false;
    confirmDelete = false;
    deletePhrase = '';
  }
}

async function handleToggleNotifications(enabled: boolean) {
  if (enabled) {
    const perm = await getPlatform().notifications.requestPermission();
    if (perm === 'denied') {
      appState.toast('Notification permission denied by browser/device', 'error');
      return;
    }
  }
  await analyticsState.savePreferences(analyticsState.cards, enabled);
  appState.toast(enabled ? 'Weekly report notifications enabled' : 'Notifications disabled', 'info');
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
    <a href={resolve('/settings/measurements')} class="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 text-xs font-semibold text-[var(--accent)] hover:opacity-90 transition">
      Body Measurements →
      <span class="block text-[11px] font-normal text-[var(--text-muted)] mt-0.5">Monthly progress &amp; deltas</span>
    </a>
    <a href={resolve('/feedback')} class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-xs font-semibold hover:bg-[var(--bg-hover)] transition">
      Report a Bug →
      <span class="block text-[11px] font-normal text-[var(--text-muted)] mt-0.5">Beta feedback &amp; issues</span>
    </a>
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
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)]'}"
          >
            {u}
          </button>
        {/each}
      </div>
    </div>

    <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between">
      <div>
        <p class="text-sm font-semibold">Mobile App</p>
        <p class="text-xs text-[var(--text-muted)]">Android APK &amp; iPhone Home Screen</p>
      </div>
      <a
        href={resolve('/download')}
        class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-hover)]"
      >
        Download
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

    <div class="pt-3 border-t border-[var(--border)] space-y-2">
      <p class="text-sm font-semibold">Training &amp; Partial Reps</p>
      <Switch
        checked={liftingState.trackPartialReps}
        label="Track partial reps (+ partials)"
        onchange={(v) => void liftingState.setPartialTrackingSettings({ trackPartialReps: v })}
      />
      <Switch
        checked={liftingState.countPartialsAsHalfVolume}
        label="Count each partial as 0.5 rep in volume"
        onchange={(v) => void liftingState.setPartialTrackingSettings({ countPartialsAsHalfVolume: v })}
      />
    </div>

    <!-- Food > Cuisine Packs -->
    <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div>
        <p class="text-sm font-semibold">Food · Cuisine Packs</p>
        <p class="text-xs text-[var(--text-muted)]">Enable regional food packs to surface them in food search. All packs start off by default.</p>
      </div>
      <div class="space-y-2">
        {#each CUISINE_PACKS.filter((p) => p.presets.length > 0) as pack (pack.id)}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5">
            <Switch
              checked={appState.enabledCuisinePacks.includes(pack.id)}
              label={`${pack.name} (${pack.regionLabel})`}
              onchange={(v) => void appState.toggleCuisinePack(pack.id as CuisinePackId, v)}
            />
            <p class="text-[11px] text-[var(--text-muted)] mt-0.5">{pack.description}</p>
          </div>
        {/each}
      </div>
    </div>

    <!-- Region & Formats -->
    <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div>
        <p class="text-sm font-semibold">Country &amp; Formats</p>
        <p class="text-xs text-[var(--text-muted)]">Auto-detected from device locale; affects Open Food Facts results and date/number formatting.</p>
      </div>
      <SelectTrigger
        label="Country / Region"
        valueLabel={COUNTRY_OPTIONS.find((c) => c.code === appState.region.countryCode)?.name ?? appState.region.countryCode}
        onclick={() => (countryPickerOpen = true)}
      />
      <div class="grid grid-cols-2 gap-2">
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">First day of week</p>
          <div class="grid grid-cols-3 gap-1">
            {#each (['monday', 'sunday', 'saturday'] as FirstDayOfWeek[]) as d (d)}
              <button
                type="button"
                onclick={() => void appState.setRegionSettings({ firstDayOfWeek: d })}
                class="h-9 rounded-xl border text-[11px] font-semibold capitalize cursor-pointer {appState.region.firstDayOfWeek === d
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
              >
                {d.slice(0, 3)}
              </button>
            {/each}
          </div>
        </div>
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">Time format</p>
          <div class="grid grid-cols-2 gap-1">
            {#each (['12h', '24h'] as const) as tf (tf)}
              <button
                type="button"
                onclick={() => void appState.setRegionSettings({ timeFormat: tf })}
                class="h-9 rounded-xl border text-[11px] font-semibold cursor-pointer {appState.region.timeFormat === tf
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
              >
                {tf}
              </button>
            {/each}
          </div>
        </div>
      </div>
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
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4">
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        {#if authState.user?.avatarUrl}
          <img src={authState.user.avatarUrl} alt="Avatar" class="h-11 w-11 rounded-full object-cover border border-[var(--border)] shrink-0" />
        {:else}
          <div class="h-11 w-11 rounded-full bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <Icon name="user" size={18} />
          </div>
        {/if}
        <div class="min-w-0">
          <p class="text-sm font-semibold truncate">{appState.displayName || `${APP_NAME} Athlete`}</p>
          <p class="text-xs text-[var(--text-muted)] truncate">
            {authState.user?.email ?? 'Signed in'}
          </p>
        </div>
      </div>
      <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-muted)] shrink-0">
        Google Account
      </span>
    </div>

    <!-- Display name -->
    <div class="flex gap-2">
      <input
        bind:value={displayNameInput}
        placeholder="Display name"
        class="flex-1 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
      />
      <button
        type="button"
        disabled={savingName || !displayNameInput.trim()}
        onclick={async () => {
          savingName = true;
          try {
            const res = await authState.updateDisplayName(displayNameInput);
            if (!res.error && appState.profile) {
              await appState.updateProfile({ display_name: displayNameInput.trim() });
            }
            appState.toast(res.error ?? 'Display name saved', res.error ? 'error' : 'success');
          } finally {
            savingName = false;
          }
        }}
        class="px-3.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer disabled:opacity-50"
      >
        {savingName ? 'Saving…' : 'Save'}
      </button>
    </div>

    <!-- Notifications -->
    <div class="pt-3 border-t border-[var(--border)]">
      <Switch
        checked={analyticsState.pushEnabled}
        label="Weekly analytics report notifications"
        onchange={(v) => void handleToggleNotifications(v)}
      />
    </div>

    <!-- Support & Legal -->
    <div class="pt-3 border-t border-[var(--border)] grid grid-cols-2 gap-2 text-xs font-semibold">
      <a
        href={resolve('/feedback')}
        class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 flex items-center justify-center hover:bg-[var(--bg-hover)] transition"
      >
        Report a Bug
      </a>
      <a
        href={resolve('/legal')}
        class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 flex items-center justify-center hover:bg-[var(--bg-hover)] transition"
      >
        Privacy &amp; Terms
      </a>
    </div>

    <!-- Sign out -->
    <div class="pt-3 border-t border-[var(--border)]">
      <button
        type="button"
        onclick={handleSignOut}
        class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        Sign out
      </button>
    </div>
  </section>

  <!-- Danger Zone (separated from ordinary settings) -->
  <section class="rounded-3xl border border-[var(--danger)]/35 bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <p class="text-sm font-semibold text-[var(--danger)]">Danger Zone</p>
        <p class="text-xs text-[var(--text-muted)]">Permanently delete your account and all synced data.</p>
      </div>
      {#if !confirmDelete}
        <button
          type="button"
          onclick={() => (confirmDelete = true)}
          class="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)]/15 cursor-pointer shrink-0"
        >
          Delete account
        </button>
      {/if}
    </div>

    {#if confirmDelete}
      <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 space-y-2.5">
        <p class="text-xs text-[var(--text)]">
          This permanently deletes your account, profile, workouts, nutrition logs, and measurements. Export a JSON backup first if needed.
        </p>
        <input
          bind:value={deletePhrase}
          placeholder="Type DELETE to confirm"
          class="w-full min-h-[38px] rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-card)] px-3 text-xs"
        />
        <div class="flex gap-2">
          <button type="button" onclick={exportAllJson} class="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer">
            Export first
          </button>
          <button
            type="button"
            onclick={handleDeleteAccount}
            disabled={deleteBusy || deletePhrase.trim() !== 'DELETE'}
            class="flex-1 min-h-[40px] rounded-xl bg-[var(--danger)] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            {deleteBusy ? 'Deleting...' : 'Confirm delete'}
          </button>
          <button
            type="button"
            onclick={() => {
              confirmDelete = false;
              deletePhrase = '';
            }}
            class="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    {/if}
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
    <p class="pt-2 border-t border-[var(--border)]/60 text-[11px] font-mono text-[var(--text-subtle)]">
      {APP_NAME} v{BUILD_STAMP.version} ({BUILD_STAMP.commit}) · {BUILD_STAMP.builtAt}
    </p>
  </section>

  <!-- Medical disclaimer -->
  <p class="px-2 text-[11px] leading-relaxed text-[var(--text-subtle)] text-center">
    {APP_NAME} is a personal nutrition and training tracking tool, not medical advice. Consult a qualified healthcare professional before making significant dietary or exercise changes.
  </p>
</div>

<PickerSheet
  open={countryPickerOpen}
  title="Country / Region"
  searchable={true}
  value={appState.region.countryCode}
  options={COUNTRY_OPTIONS.map((c) => ({ value: c.code, label: c.name, subtitle: c.code }))}
  onSelect={(code) => {
    const found = COUNTRY_OPTIONS.find((c) => c.code === code);
    void appState.setRegionSettings({
      countryCode: code,
      ...(found ? { firstDayOfWeek: found.defaultFirstDay } : {}),
    });
  }}
  onClose={() => (countryPickerOpen = false)}
/>
