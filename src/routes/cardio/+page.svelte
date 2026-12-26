<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { CardioActivityType, Vo2MaxOrigin } from '#lib/cardio/index';
  import { VO2_MAX_ORIGIN_LABELS } from '#lib/cardio/index';
  import { getActiveHealthProvider } from '#lib/health/index';
  import { STEP_SOURCE_LABELS } from '#lib/steps/index';
  import { appState } from '#lib/state/app.svelte';
  import { cardioState } from '#lib/state/cardio.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import { formatShortDate, todayIso } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';
  import SectionCsvSheet, { type CsvSection } from '../../components/SectionCsvSheet.svelte';
  import DatePickerSheet from '../../components/ui/DatePickerSheet.svelte';
  import PickerSheet from '../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../components/ui/SelectTrigger.svelte';

  let date = $state(todayIso());
  let activityType = $state<CardioActivityType>('run');
  let datePickerOpen = $state(false);
  let activityPickerOpen = $state(false);
  let vo2OriginPickerOpen = $state(false);
  let csvOpen = $state(false);
  let csvSection = $state<CsvSection>('cardio');
  const barChartMod = import('../../components/charts/BarSeriesChart.svelte');
  const trendChartMod = import('../../components/charts/Chart.svelte');
  let durationMin = $state('30');
  let distanceKm = $state('');
  let avgHr = $state('');
  let maxHr = $state('');
  let calories = $state('');
  let rpe = $state('6');
  let z2 = $state('');
  let z3 = $state('');
  let z4 = $state('');
  let notes = $state('');
  let stepsInput = $state('');
  let vo2Input = $state('');
  let vo2Origin = $state<Extract<Vo2MaxOrigin, 'manual' | 'lab_measured'>>('manual');
  let vo2Notes = $state('');

  onMount(() => {
    void cardioState.ensureLoaded();
    void weeklyPlanState.ensureLoaded();
    void cardioState.refreshHealthStatus();
  });

  const activities: Array<{ value: CardioActivityType; label: string }> = [
    { value: 'run', label: 'Run' },
    { value: 'walk', label: 'Walk' },
    { value: 'cycle', label: 'Cycle' },
    { value: 'row', label: 'Row' },
    { value: 'swim', label: 'Swim' },
    { value: 'stairs', label: 'Stairs' },
    { value: 'other', label: 'Other' },
  ];

  const currentWeek = $derived(cardioState.weeklySummaries[cardioState.weeklySummaries.length - 1]);
  const selectedDaySteps = $derived(cardioState.activeSteps.find((s) => s.date === date));
  const dailyStepsGoal = $derived(weeklyPlanState.targets.dailyStepsTarget || 10000);
  const weeklyStepBars = $derived(
    cardioState.weeklyStepSummaries.map((w) => ({ label: w.weekStart.slice(5), value: w.avgDailySteps })),
  );

  async function submitCardio(e: SubmitEvent) {
    e.preventDefault();
    const dur = Number(durationMin);
    if (!Number.isFinite(dur) || dur <= 0) return;

    await cardioState.addCardio({
      date,
      activity_type: activityType,
      duration_min: dur,
      distance_km: distanceKm ? Number(distanceKm) : null,
      avg_hr: avgHr ? Number(avgHr) : null,
      max_hr: maxHr ? Number(maxHr) : null,
      calories: calories ? Number(calories) : null,
      rpe: rpe ? Number(rpe) : null,
      zone_minutes: {
        z2: z2 ? Number(z2) : undefined,
        z3: z3 ? Number(z3) : undefined,
        z4: z4 ? Number(z4) : undefined,
      },
      notes: notes.trim(),
    });
    distanceKm = '';
    avgHr = '';
    maxHr = '';
    calories = '';
    z2 = '';
    z3 = '';
    z4 = '';
    notes = '';
    appState.toast('Cardio session logged', 'success');
  }

  async function submitSteps(e: SubmitEvent) {
    e.preventDefault();
    const s = Number(stepsInput);
    if (!Number.isFinite(s) || s < 0) return;
    await cardioState.logSteps(date, s);
    stepsInput = '';
    appState.toast(`Logged ${Math.round(s).toLocaleString()} steps`, 'success');
  }

  async function submitVo2Max(e: SubmitEvent) {
    e.preventDefault();
    const val = Number(vo2Input);
    if (!Number.isFinite(val) || val < 10 || val > 100) {
      appState.toast('Enter a valid VO₂ max between 10 and 100 mL/kg/min.', 'error');
      return;
    }
    await cardioState.addVo2Max({
      date,
      vo2_max: val,
      origin: vo2Origin,
      source: 'manual',
      notes: vo2Notes.trim(),
    });
    vo2Input = '';
    vo2Notes = '';
    appState.toast('VO₂ max saved', 'success');
  }

  async function handleHealthSync() {
    const res = await cardioState.syncHealthConnect(30);
    appState.toast(res.message, res.ok ? 'success' : 'info');
  }

  async function openHealthSettings() {
    const provider = await getActiveHealthProvider();
    await provider.openSettings();
  }
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between gap-2.5">
    <div class="flex items-center gap-2.5">
      <a
        href={resolve('/lift')}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
        aria-label="Back to Lift"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <div>
        <h1 class="text-xl font-bold tracking-tight">Activity &amp; Fitness</h1>
        <p class="text-xs text-[var(--text-muted)]">Steps, cardio &amp; VO₂ max — never double-counted in adaptive TDEE.</p>
      </div>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onclick={() => {
          csvSection = 'steps';
          csvOpen = true;
        }}
        class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
      >
        Steps CSV
      </button>
      <button
        type="button"
        onclick={() => {
          csvSection = 'cardio';
          csvOpen = true;
        }}
        class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
      >
        Cardio CSV
      </button>
    </div>
  </header>

  {#if currentWeek}
    <div class="grid grid-cols-3 gap-2.5">
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
        <p class="text-[11px] text-[var(--text-subtle)]">This week</p>
        <p class="mt-0.5 text-base font-bold tabular-nums text-[var(--accent)]">{currentWeek.totalMinutes} min</p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
        <p class="text-[11px] text-[var(--text-subtle)]">Distance</p>
        <p class="mt-0.5 text-base font-bold tabular-nums">{currentWeek.totalDistanceKm} km</p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
        <p class="text-[11px] text-[var(--text-subtle)]">Avg steps</p>
        <p class="mt-0.5 text-base font-bold tabular-nums">{currentWeek.avgDailySteps.toLocaleString()}</p>
      </div>
    </div>
  {/if}

  <!-- Health Connect (Android) / HealthKit-ready status -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <h2 class="text-sm font-semibold">Health Connect</h2>
        {#if cardioState.healthAvailability.available}
          <span class="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
            {cardioState.healthAuthorized ? 'Connected' : 'Ready'}
          </span>
        {/if}
      </div>
      <p class="text-xs text-[var(--text-muted)]">
        {#if cardioState.healthAvailability.available}
          {cardioState.lastHealthSyncAt
            ? `Last synced ${formatShortDate(cardioState.lastHealthSyncAt.slice(0, 10))}`
            : 'Import steps, walking, running, cycling, swimming & VO₂ max.'}
        {:else if cardioState.healthAvailability.platform === 'ios'}
          Apple HealthKit sync is planned for iOS. Manual entry works everywhere.
        {:else}
          Available in the Android app. Manual entry works on all devices.
        {/if}
      </p>
    </div>
    {#if cardioState.healthAvailability.available}
      <div class="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={cardioState.healthSyncing}
          onclick={() => void handleHealthSync()}
          class="btn-primary h-9 px-3 text-xs"
        >
          {cardioState.healthSyncing ? 'Syncing...' : cardioState.healthAuthorized ? 'Sync' : 'Connect'}
        </button>
        <button
          type="button"
          onclick={() => void openHealthSettings()}
          class="btn-secondary h-9 px-2.5 text-xs"
        >
          Settings
        </button>
      </div>
    {/if}
  </section>

  <!-- Steps quick entry + goal progress + weekly chart -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="text-sm font-semibold">Daily Steps ({formatShortDate(date)})</h2>
          {#if selectedDaySteps}
            <span class="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
              {STEP_SOURCE_LABELS[selectedDaySteps.source ?? 'manual']}
            </span>
          {/if}
        </div>
        <p class="text-xs text-[var(--text-muted)] tabular-nums">
          {(selectedDaySteps?.steps ?? 0).toLocaleString()} / {dailyStepsGoal.toLocaleString()} goal
        </p>
      </div>
      <div class="flex gap-1.5">
        {#each [1000, 2500, 5000] as delta (delta)}
          <button
            type="button"
            onclick={() => void cardioState.addSteps(date, delta)}
            class="h-8 px-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold cursor-pointer"
          >
            +{(delta / 1000).toFixed(delta % 1000 ? 1 : 0)}k
          </button>
        {/each}
      </div>
    </div>

    <div class="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
      <div
        class="h-full bg-[var(--accent)] rounded-full transition-all"
        style:width={`${Math.min(100, Math.round(((selectedDaySteps?.steps ?? 0) / dailyStepsGoal) * 100))}%`}
      ></div>
    </div>

    <form onsubmit={submitSteps} class="flex items-end gap-2.5">
      <div class="flex-1">
        <label for="c-steps" class="sr-only">Daily steps</label>
        <input
          id="c-steps"
          type="text"
          inputmode="numeric"
          bind:value={stepsInput}
          placeholder="Set exact steps (e.g. 9500)"
          class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
        />
      </div>
      <button type="submit" class="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">
        Save
      </button>
    </form>

    {#if weeklyStepBars.some((b) => b.value > 0)}
      <div class="pt-2 border-t border-[var(--border)]/60">
        <p class="text-[11px] font-semibold text-[var(--text-muted)] mb-1">Avg daily steps by week</p>
        {#await barChartMod then mod}
          <mod.default data={weeklyStepBars} unit="steps/day" height={150} />
        {/await}
      </div>
    {/if}
  </section>

  <!-- VO2 max tracking & trend -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-semibold">VO₂ max</h2>
        {#if cardioState.vo2MaxTrend.latest}
          {@const latest = cardioState.vo2MaxTrend.latest}
          <div class="flex items-center gap-2 mt-0.5">
            <span class="text-lg font-bold tabular-nums">{latest.vo2_max} <span class="text-xs font-normal text-[var(--text-muted)]">mL/kg/min</span></span>
            <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
              {VO2_MAX_ORIGIN_LABELS[latest.origin]}
            </span>
          </div>
        {:else}
          <p class="text-xs text-[var(--text-muted)]">No readings yet. Sync from Health Connect or log below.</p>
        {/if}
      </div>
      {#if cardioState.vo2MaxTrend.deltaFromPrevious !== null}
        {@const delta = cardioState.vo2MaxTrend.deltaFromPrevious}
        <span class="rounded-full bg-[var(--bg-elevated)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold tabular-nums">
          {delta >= 0 ? `+${delta}` : delta} vs prev
        </span>
      {/if}
    </div>

    {#if cardioState.vo2MaxTrend.points.length >= 2}
      {#await trendChartMod then mod}
        <mod.default data={cardioState.vo2MaxTrend.points} unitLabel="mL/kg/min" height={140} />
      {/await}
    {/if}

    <form onsubmit={submitVo2Max} class="grid grid-cols-12 gap-2 items-end">
      <div class="col-span-4">
        <label for="c-vo2" class="block text-[11px] text-[var(--text-muted)] mb-1">Value</label>
        <input
          id="c-vo2"
          type="text"
          inputmode="decimal"
          bind:value={vo2Input}
          placeholder="e.g. 46.5"
          class="input-field w-full min-h-[42px] px-2.5 text-xs tabular-nums outline-none"
        />
      </div>
      <div class="col-span-5">
        <SelectTrigger
          label="Measurement"
          valueLabel={VO2_MAX_ORIGIN_LABELS[vo2Origin]}
          onclick={() => (vo2OriginPickerOpen = true)}
        />
      </div>
      <div class="col-span-3">
        <button type="submit" class="btn-primary w-full min-h-[42px] text-xs">
          Log
        </button>
      </div>
    </form>

    {#if cardioState.activeVo2Max.length > 0}
      <ul class="divide-y divide-[var(--border)]/50 pt-1">
        {#each cardioState.activeVo2Max.slice(0, 5) as v (v.id)}
          <li class="flex items-center justify-between py-2 text-xs">
            <div class="min-w-0">
              <span class="font-semibold tabular-nums">{v.vo2_max} mL/kg/min</span>
              <span class="ml-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                {VO2_MAX_ORIGIN_LABELS[v.origin]}
              </span>
              <span class="ml-1 text-[11px] text-[var(--text-subtle)]">
                · {formatShortDate(v.date)} · {v.source_name || STEP_SOURCE_LABELS[v.source]}
              </span>
            </div>
            <button
              type="button"
              onclick={() => cardioState.deleteVo2Max(v.id)}
              class="h-7 w-7 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
              aria-label="Delete VO₂ max entry"
            >
              <Icon name="trash" size={13} />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <!-- Cardio form -->
  <form onsubmit={submitCardio} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <h2 class="text-sm font-semibold">Log cardio session</h2>

    <SelectTrigger
      label="Activity type"
      valueLabel={activities.find((a) => a.value === activityType)?.label ?? activityType}
      icon="checkin"
      onclick={() => (activityPickerOpen = true)}
    />

    <div class="grid grid-cols-3 gap-2">
      <SelectTrigger
        label="Date"
        valueLabel={formatShortDate(date)}
        onclick={() => (datePickerOpen = true)}
      />
      <div>
        <label for="c-dur" class="block text-[11px] text-[var(--text-muted)] mb-1">Minutes</label>
        <input id="c-dur" type="number" step="0.5" min="1" bind:value={durationMin} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      </div>
      <div>
        <label for="c-dist" class="block text-[11px] text-[var(--text-muted)] mb-1">Distance (km)</label>
        <input id="c-dist" type="number" step="0.05" min="0" bind:value={distanceKm} placeholder="0" class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      </div>
    </div>

    <div class="grid grid-cols-4 gap-2">
      <input type="number" bind:value={avgHr} placeholder="Avg HR" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      <input type="number" bind:value={maxHr} placeholder="Max HR" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      <input type="number" bind:value={calories} placeholder="kcal" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      <input type="number" step="0.5" min="1" max="10" bind:value={rpe} placeholder="RPE" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
    </div>

    <div class="grid grid-cols-3 gap-2">
      <input type="number" bind:value={z2} placeholder="Zone 2 min" class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      <input type="number" bind:value={z3} placeholder="Zone 3 min" class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
      <input type="number" bind:value={z4} placeholder="Zone 4 min" class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs tabular-nums" />
    </div>

    <input bind:value={notes} placeholder="Notes (optional)" class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />

    <button type="submit" class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">
      Save cardio
    </button>
  </form>

  <!-- Recent sessions -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
    <div class="px-4 py-3 border-b border-[var(--border)]/70">
      <h2 class="text-sm font-semibold">Recent sessions</h2>
    </div>
    {#if cardioState.activeCardio.length === 0}
      <p class="p-6 text-sm text-center text-[var(--text-muted)]">No cardio sessions yet.</p>
    {:else}
      <ul class="divide-y divide-[var(--border)]/50">
        {#each cardioState.activeCardio.slice(0, 12) as c (c.id)}
          <li class="flex items-center justify-between px-4 py-3">
            <div>
              <div class="flex items-center gap-2">
                <p class="text-sm font-semibold capitalize">{c.activity_type} · {c.duration_min} min</p>
                <span class="rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                  {STEP_SOURCE_LABELS[c.source ?? 'manual']}
                </span>
              </div>
              <p class="text-xs text-[var(--text-muted)] tabular-nums">
                {formatShortDate(c.date)}
                {#if c.distance_km} · {c.distance_km} km{/if}
                {#if c.avg_hr} · {c.avg_hr} bpm{/if}
              </p>
            </div>
            <button
              type="button"
              onclick={() => cardioState.deleteCardio(c.id)}
              class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
              aria-label="Delete session"
            >
              <Icon name="trash" size={14} />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<DatePickerSheet
  open={datePickerOpen}
  value={date}
  onSelect={(d) => (date = d)}
  onClose={() => (datePickerOpen = false)}
/>

<PickerSheet
  open={activityPickerOpen}
  title="Cardio Activity"
  value={activityType}
  options={activities.map((a) => ({ value: a.value, label: a.label, icon: 'checkin' }))}
  onSelect={(v) => (activityType = v as CardioActivityType)}
  onClose={() => (activityPickerOpen = false)}
/>

<PickerSheet
  open={vo2OriginPickerOpen}
  title="VO₂ max measurement type"
  value={vo2Origin}
  options={[
    { value: 'manual', label: 'Manual', description: 'Entered manually from an estimate or test' },
    { value: 'lab_measured', label: 'Lab-measured', description: 'Measured via metabolic cart / clinical test' },
  ]}
  onSelect={(v) => (vo2Origin = v as 'manual' | 'lab_measured')}
  onClose={() => (vo2OriginPickerOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section={csvSection} onClose={() => (csvOpen = false)} />
