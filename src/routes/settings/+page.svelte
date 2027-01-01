<script lang="ts">
import { onMount } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import { APP_NAME, BUILD_STAMP } from '#lib/brand';
import { getPlanId } from '#lib/entitlements/index';
import { formatExerciseName, type ExerciseNameStyle } from '#lib/exercises/index';
import { CUISINE_PACKS, type CuisinePackId } from '#lib/foodPresets/packs';
import { COUNTRY_OPTIONS, type FirstDayOfWeek } from '#lib/i18n/region';
import { getPlatform } from '#lib/platform/index';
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
let deletePassword = $state('');

let displayNameInput = $state('');
let newEmailInput = $state('');
let currentPwInput = $state('');
let newPwInput = $state('');
let mfaFactors = $state<Array<{ id: string; friendly_name?: string; status: string }>>([]);
let totpEnroll = $state<{ factorId: string; qrCode: string; secret: string } | null>(null);
let totpCode = $state('');
let countryPickerOpen = $state(false);

onMount(() => {
  void liftingState.ensureLoaded();
  displayNameInput = authState.user?.displayName ?? '';
  if (!authState.user?.isLocalOnly) {
    void authState.listMfaFactors().then((f) => (mfaFactors = f));
  }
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
  if (!authState.user?.isLocalOnly && authState.user?.providers.includes('email') && deletePassword) {
    const re = await authState.reauthenticate(deletePassword);
    if (re.error) {
      appState.toast(re.error, 'error');
      return;
    }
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
  }
}

async function handleAvatarChange(e: Event) {
  const input = e.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const res = await authState.uploadAvatar(file);
  if (res.error) appState.toast(res.error, 'error');
  else appState.toast('Avatar updated', 'success');
}

async function handleChangePassword(e: SubmitEvent) {
  e.preventDefault();
  if (!currentPwInput || newPwInput.length < 8) {
    appState.toast('Enter current password and an 8+ char new password', 'error');
    return;
  }
  const re = await authState.reauthenticate(currentPwInput);
  if (re.error) {
    appState.toast(re.error, 'error');
    return;
  }
  const res = await authState.updatePassword(newPwInput);
  if (res.error) appState.toast(res.error, 'error');
  else {
    currentPwInput = '';
    newPwInput = '';
    appState.toast('Password updated', 'success');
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
            {authState.user?.email ?? 'Local profile (no email linked)'}
          </p>
        </div>
      </div>
      <label class="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer shrink-0">
        Avatar
        <input type="file" accept="image/jpeg,image/png,image/webp" onchange={handleAvatarChange} class="sr-only" />
      </label>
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
        onclick={async () => {
          const res = await authState.updateDisplayName(displayNameInput);
          if (!res.error && appState.profile) {
            await appState.updateProfile({ display_name: displayNameInput.trim() });
          }
          appState.toast(res.error ?? 'Display name saved', res.error ? 'error' : 'success');
        }}
        class="px-3.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
      >
        Save
      </button>
    </div>

    {#if !authState.user?.isLocalOnly}
      <!-- Connected accounts -->
      <div class="pt-3 border-t border-[var(--border)] space-y-2">
        <p class="text-xs font-semibold text-[var(--text-muted)]">Connected accounts</p>
        {#each authState.user?.identities ?? [] as iden (iden.id)}
          <div class="flex items-center justify-between text-xs rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
            <span class="capitalize font-medium">{iden.provider} ({iden.email ?? 'linked'})</span>
            <button
              type="button"
              onclick={async () => {
                const res = await authState.unlinkIdentity(iden.id);
                appState.toast(res.error ?? 'Unlinked', res.error ? 'error' : 'info');
              }}
              class="text-[var(--danger)] font-semibold cursor-pointer"
            >
              Unlink
            </button>
          </div>
        {/each}
        {#if !authState.user?.providers.includes('google')}
          <button
            type="button"
            onclick={async () => {
              const res = await authState.linkGoogle();
              if (res.error) appState.toast(res.error, 'error');
            }}
            class="w-full min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
          >
            Link Google account
          </button>
        {/if}
      </div>

      {#if authState.user?.providers.includes('email')}
        <!-- Change email & password -->
        <div class="pt-3 border-t border-[var(--border)] space-y-2.5">
          <p class="text-xs font-semibold text-[var(--text-muted)]">Email &amp; Password</p>
          <div class="flex gap-2">
            <input bind:value={newEmailInput} type="email" placeholder="New email address" class="flex-1 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />
            <button
              type="button"
              onclick={async () => {
                const res = await authState.updateEmail(newEmailInput);
                appState.toast(res.error ?? 'Confirmation sent to new email', res.error ? 'error' : 'success');
              }}
              class="px-3 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer"
            >
              Update email
            </button>
          </div>
          <form onsubmit={handleChangePassword} class="grid grid-cols-3 gap-1.5">
            <input bind:value={currentPwInput} type="password" autocomplete="current-password" placeholder="Current pw" class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs" />
            <input bind:value={newPwInput} type="password" autocomplete="new-password" placeholder="New pw (8+)" class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs" />
            <button type="submit" class="min-h-[38px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] text-xs font-semibold cursor-pointer">Change pw</button>
          </form>
        </div>
      {/if}

      <!-- TOTP MFA -->
      <div class="pt-3 border-t border-[var(--border)] space-y-2">
        <div class="flex items-center justify-between">
          <p class="text-xs font-semibold text-[var(--text-muted)]">Two-Factor Authentication (TOTP)</p>
          {#if mfaFactors.length === 0 && !totpEnroll}
            <button
              type="button"
              onclick={async () => {
                const res = await authState.enrollTotp();
                if (res.error) appState.toast(res.error, 'error');
                else if (res.factorId && res.qrCode && res.secret) {
                  totpEnroll = { factorId: res.factorId, qrCode: res.qrCode, secret: res.secret };
                }
              }}
              class="text-xs font-semibold text-[var(--accent)] cursor-pointer"
            >
              Enable 2FA
            </button>
          {/if}
        </div>
        {#if totpEnroll}
          <div class="rounded-2xl bg-[var(--bg-elevated)] p-3 space-y-2 text-xs">
            <img src={totpEnroll.qrCode} alt="TOTP QR code" class="h-32 w-32 mx-auto rounded-lg bg-white p-1" />
            <p class="text-[11px] text-center break-all text-[var(--text-muted)]">Manual key: <code>{totpEnroll.secret}</code></p>
            <div class="flex gap-2">
              <input bind:value={totpCode} inputmode="numeric" placeholder="6-digit code" class="flex-1 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs" />
              <button
                type="button"
                onclick={async () => {
                  const res = await authState.verifyTotp(totpEnroll!.factorId, totpCode);
                  if (res.error) appState.toast(res.error, 'error');
                  else {
                    totpEnroll = null;
                    totpCode = '';
                    mfaFactors = await authState.listMfaFactors();
                    appState.toast('2FA enabled', 'success');
                  }
                }}
                class="px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold cursor-pointer"
              >
                Verify
              </button>
            </div>
          </div>
        {/if}
        {#each mfaFactors as f (f.id)}
          <div class="flex items-center justify-between text-xs rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
            <span>Authenticator ({f.status})</span>
            <button
              type="button"
              onclick={async () => {
                const res = await authState.unenrollTotp(f.id);
                if (res.error) appState.toast(res.error, 'error');
                else mfaFactors = await authState.listMfaFactors();
              }}
              class="text-[var(--danger)] font-semibold cursor-pointer"
            >
              Disable
            </button>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Session controls -->
    <div class="pt-3 border-t border-[var(--border)] grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
      <button type="button" onclick={handleSignOut} class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] cursor-pointer">
        Sign out
      </button>
      <button type="button" onclick={async () => { await authState.signOut('others'); appState.toast('Signed out other devices', 'info'); }} class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] cursor-pointer">
        Other devices
      </button>
      <button type="button" onclick={async () => { await authState.signOut('global'); await goto(resolve('/auth'), { replaceState: true }); }} class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] cursor-pointer">
        Everywhere
      </button>
    </div>

    <div class="pt-3 border-t border-[var(--border)]">
      {#if !confirmDelete}
        <button
          type="button"
          onclick={() => (confirmDelete = true)}
          class="text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer"
        >
          Delete account and all data
        </button>
      {:else}
        <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 space-y-2.5">
          <p class="text-xs text-[var(--text)]">
            This permanently deletes your account, storage avatars, and all cloud + local history. Export a JSON backup first if needed.
          </p>
          {#if !authState.user?.isLocalOnly && authState.user?.providers.includes('email')}
            <input bind:value={deletePassword} type="password" autocomplete="current-password" placeholder="Re-enter password" class="w-full min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs" />
          {/if}
          <input bind:value={deletePhrase} placeholder="Type DELETE to confirm" class="w-full min-h-[38px] rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-card)] px-3 text-xs" />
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
              onclick={() => (confirmDelete = false)}
              class="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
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
