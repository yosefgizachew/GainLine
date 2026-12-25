<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { CardioActivityType } from '#lib/cardio/index';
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
  let csvOpen = $state(false);
  let csvSection = $state<CsvSection>('cardio');
  const barChartMod = import('../../components/charts/BarSeriesChart.svelte');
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

  onMount(() => {
    void cardioState.ensureLoaded();
    void weeklyPlanState.ensureLoaded();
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
        <h1 class="text-xl font-bold tracking-tight">Cardio & Steps</h1>
        <p class="text-xs text-[var(--text-muted)]">Tracked separately — not double-counted in adaptive TDEE.</p>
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
              <p class="text-sm font-semibold capitalize">{c.activity_type} · {c.duration_min} min</p>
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

<SectionCsvSheet open={csvOpen} section={csvSection} onClose={() => (csvOpen = false)} />
