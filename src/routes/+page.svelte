<script lang="ts">
import { onMount } from 'svelte';
import { fade, fly } from 'svelte/transition';
import { authState } from '#lib/auth/auth.svelte';
import { idbGet, idbPut } from '#lib/db/idb';
import { MUSCLE_GROUPS } from '#lib/exercises/index';
import {
  buildMuscleSetBars,
  computeNutritionConsistency,
  computeRecentPrs,
  computeStrengthTrends,
  computeWeeklyWorkoutSummaries,
  DEFAULT_HOME_CARDS,
  type HomeCardId,
  type HomeCardSetting,
} from '#lib/lifting/summaries';
import { assertUniqueKeys } from '#lib/utils/keys';
import { appState } from '#lib/state/app.svelte';
import { cardioState } from '#lib/state/cardio.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
import { getDefaultLandmarks, type SpecializationPlan } from '#lib/training/index';
import {
  addDaysIso,
  formatShortDate,
  formatWeight,
  formatWeightDelta,
  kgToDisplay,
  todayIso,
} from '#lib/units/convert';
import { APP_NAME } from '#lib/brand';
import { resolve } from '$app/paths';
import Icon from '../components/Icon.svelte';
import MacroBars from '../components/MacroBars.svelte';
import ProgressRing from '../components/ProgressRing.svelte';
import ThemeToggle from '../components/ThemeToggle.svelte';

const CARDS_KEY_PREFIX = 'home_card_settings_v1';
const landmarks = getDefaultLandmarks('intermediate');

let cardSettings = $state<HomeCardSetting[]>(DEFAULT_HOME_CARDS.map((c) => ({ ...c })));
let customizeOpen = $state(false);
let strengthRange = $state<'4w' | '12w' | '1y' | 'all'>('12w');
let activePlan = $state<SpecializationPlan | null>(null);
let dashboardError = $state<string | null>(null);
let chartVersion = $state(0);

const trendChartMod = $derived.by(() => {
  void chartVersion;
  return import('../components/charts/Chart.svelte');
});
const barChartMod = $derived.by(() => {
  void chartVersion;
  return import('../components/charts/BarSeriesChart.svelte');
});
const muscleBarsMod = $derived.by(() => {
  void chartVersion;
  return import('../components/charts/HorizontalMuscleBars.svelte');
});
const strengthChartMod = $derived.by(() => {
  void chartVersion;
  return import('../components/charts/StrengthTrendChart.svelte');
});

function cardsKey(): string {
  return `${CARDS_KEY_PREFIX}:${authState.user?.id ?? 'local'}`;
}

async function loadDashboardData() {
  dashboardError = null;
  const results = await Promise.allSettled([
    liftingState.ensureLoaded(),
    cardioState.ensureLoaded(),
    weeklyPlanState.ensureLoaded(),
  ]);
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length > 0) {
    console.error('[GainLine Home] Store load error:', failed.map((f) => (f as PromiseRejectedResult).reason));
    dashboardError = 'Some dashboard data could not be loaded. Your saved logs are safe.';
  }
  try {
    const saved = await idbGet<{ key: string; value: HomeCardSetting[] }>('meta', cardsKey());
    if (saved?.value?.length) {
      const byId = new Map(saved.value.map((c) => [c.id, c]));
      const merged: HomeCardSetting[] = [];
      for (const s of saved.value) {
        const def = DEFAULT_HOME_CARDS.find((d) => d.id === s.id);
        if (def) merged.push({ ...def, visible: s.visible });
      }
      for (const def of DEFAULT_HOME_CARDS) {
        if (!byId.has(def.id)) merged.push({ ...def });
      }
      cardSettings = assertUniqueKeys(merged, (c) => c.id, 'homeCards');
    }
    const planRow = await idbGet<{ key: string; value: { activePlan?: SpecializationPlan | null } }>(
      'meta',
      'training_engine_v1',
    );
    activePlan = planRow?.value?.activePlan ?? null;
  } catch (err) {
    console.error('[GainLine Home] Meta load error:', err);
  }
}

onMount(() => {
  if (authState.user) {
    void loadDashboardData();
  }
});

async function saveCardSettings(next: HomeCardSetting[]) {
  cardSettings = next;
  await idbPut('meta', { key: cardsKey(), value: JSON.parse(JSON.stringify(next)) });
}

function toggleCard(id: HomeCardId) {
  void saveCardSettings(cardSettings.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c)));
}

function moveCard(index: number, delta: -1 | 1) {
  const target = index + delta;
  if (target < 0 || target >= cardSettings.length) return;
  const copy = [...cardSettings];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  void saveCardSettings(copy);
}

// Nutrition read-only metrics
const targetKcal = $derived(appState.profile?.target_kcal ?? 2000);
const eatenKcal = $derived(appState.dailyTotals.kcal);
const nutritionConsistency = $derived(
  computeNutritionConsistency(appState.foods, appState.profile?.protein_g ?? 150),
);

// Weight & adaptive check-in read-only status
const trendSparkData = $derived(
  appState.weightTrend
    .filter((p) => p.date >= addDaysIso(todayIso(), -29))
    .map((p) => {
      const [y, m, d] = p.date.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (!Number.isFinite(dt.getTime())) return null;
      return {
        date: dt,
        dateIso: p.date,
        raw: Number(kgToDisplay(p.rawKg, appState.units).toFixed(2)),
        trend: Number(kgToDisplay(p.trendKg, appState.units).toFixed(2)),
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null),
);

const weeklyWeightDeltaKg = $derived.by(() => {
  const pts = appState.weightTrend.filter((p) => p.date >= addDaysIso(todayIso(), -7));
  if (pts.length < 2) return null;
  return pts[pts.length - 1].trendKg - pts[0].trendKg;
});

const checkinReady = $derived.by(() => {
  if (!appState.profile) return false;
  if (appState.weights.filter((w) => !w.deleted_at).length < 4) return false;
  const last = appState.checkins[0]?.date;
  if (!last) return true;
  return (Date.now() - new Date(last).getTime()) / (1000 * 60 * 60 * 24) >= 7;
});

// Active block + Next workout read-only preview
const activeBlockProgress = $derived.by(() => {
  if (!activePlan) return null;
  const totalSessions = activePlan.weeks.reduce((s, w) => s + w.sessions.length, 0);
  const completedCount = liftingState.completedWorkouts.filter((w) =>
    w.name.toLowerCase().includes(activePlan!.targetMuscle),
  ).length;
  const clampedDone = Math.min(totalSessions, completedCount);
  const firstWeekCount = Math.max(1, activePlan.weeks[0]?.sessions.length ?? 3);
  const currentWeek = Math.min(activePlan.weeks.length, Math.floor(clampedDone / firstWeekCount) + 1);
  return {
    title: `${activePlan.targetMuscle.charAt(0).toUpperCase() + activePlan.targetMuscle.slice(1)} specialization`,
    currentWeek,
    totalWeeks: activePlan.weeks.length,
    doneSessions: clampedDone,
    totalSessions,
  };
});

const nextWorkoutPreview = $derived.by(() => {
  if (activePlan) {
    const firstSess = activePlan.weeks[0]?.sessions[0];
    if (firstSess) {
      return {
        title: `${activePlan.targetMuscle.toUpperCase()} · ${firstSess.label}`,
        exercises: firstSess.exercises.map((e) => e.exerciseName),
        estMinutes: Math.max(25, firstSess.exercises.reduce((s, e) => s + e.sets * 3 + 4, 0)),
        source: 'Active block',
      };
    }
  }
  const latestRoutine = liftingState.routines.find((r) => !r.deleted_at);
  if (latestRoutine) {
    return {
      title: latestRoutine.name,
      exercises: latestRoutine.items.map(
        (item) => liftingState.exerciseById.get(item.exercise_id)?.name ?? item.exercise_id,
      ),
      estMinutes: Math.max(25, latestRoutine.items.length * 12),
      source: 'Routine',
    };
  }
  const lastWorkout = liftingState.completedWorkouts[0];
  if (lastWorkout) {
    const wes = liftingState.workoutExercises.filter((we) => we.workout_id === lastWorkout.id);
    return {
      title: lastWorkout.name,
      exercises: wes.map((we) => liftingState.exerciseById.get(we.exercise_id)?.name ?? we.exercise_id),
      estMinutes: Math.max(25, wes.length * 12),
      source: 'Last workout',
    };
  }
  return null;
});

// Training summary charts
const muscleSetBars = $derived(buildMuscleSetBars(liftingState.weeklyHardSets, MUSCLE_GROUPS));
const workoutSummaries = $derived(
  computeWeeklyWorkoutSummaries(liftingState.workouts, liftingState.sets, 12),
);
const strengthSeries = $derived(
  computeStrengthTrends(liftingState.allExercises, liftingState.sets, strengthRange, 5),
);
const recentPrs = $derived(computeRecentPrs(liftingState.allExercises, liftingState.sets, 5));
const cardioBars = $derived(
  cardioState.weeklySummaries.map((w) => ({
    label: formatShortDate(w.weekStart),
    value: w.totalMinutes,
  })),
);
const todaySteps = $derived(
  cardioState.activeSteps.find((s) => s.date === todayIso())?.steps ?? null,
);
</script>

<svelte:head>
  <title>TrackFuel | Fitness &amp; Training</title>
  <meta
    name="description"
    content="TrackFuel is a modern fitness and training app for adaptive calorie tracking, strength logging, and personalized specialization training blocks."
  />
  <link rel="canonical" href="https://trackfuel-fit.vercel.app/" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="TrackFuel" />
  <meta property="og:title" content="TrackFuel | Fitness &amp; Training" />
  <meta
    property="og:description"
    content="TrackFuel is a modern fitness and training app for adaptive calorie tracking, strength logging, and personalized specialization training blocks."
  />
  <meta property="og:url" content="https://trackfuel-fit.vercel.app/" />
  <meta property="og:image" content="https://trackfuel-fit.vercel.app/icon-512.png" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="TrackFuel | Fitness &amp; Training" />
  <meta
    name="twitter:description"
    content="TrackFuel is a modern fitness and training app for adaptive calorie tracking, strength logging, and personalized specialization training blocks."
  />
  <meta name="twitter:image" content="https://trackfuel-fit.vercel.app/icon-512.png" />
</svelte:head>

{#if !authState.user}
  <div class="min-h-[82vh] flex flex-col justify-between py-4 space-y-6">
    <header class="flex items-center justify-between">
      <div class="flex items-center gap-2.5">
        <div class="h-10 w-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
          <Icon name="flame" size={20} />
        </div>
        <span class="text-base font-bold tracking-tight">{APP_NAME}</span>
      </div>
      <div class="flex items-center gap-2">
        <a
          href={resolve('/auth')}
          class="btn-secondary h-10 px-3.5 text-xs"
        >
          Sign in
        </a>
        <ThemeToggle />
      </div>
    </header>

    <section class="space-y-4">
      <div class="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
        Adaptive Nutrition &amp; Strength Engine
      </div>
      <h1 class="text-3xl font-bold tracking-tight leading-tight">
        Train smarter. Fuel with precision.
      </h1>
      <p class="text-sm text-[var(--text-muted)] leading-relaxed">
        {APP_NAME} pairs adaptive calorie targets with structured strength logging, cardio tracking, and personalized muscle specialization blocks.
      </p>

      <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
        <a
          href={resolve('/auth')}
          class="btn-primary min-h-[48px] flex-1 rounded-2xl text-sm"
        >
          Continue to {APP_NAME}
        </a>
        <a
          href={resolve('/onboarding')}
          class="btn-secondary min-h-[48px] flex-1 rounded-2xl text-sm"
        >
          Build your plan
        </a>
      </div>
    </section>

    <section class="grid grid-cols-1 gap-2.5">
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-1">
        <p class="text-xs font-bold text-[var(--text)]">Adaptive Calorie Target</p>
        <p class="text-xs text-[var(--text-muted)]">
          Weekly TDEE calibration from your actual weight trend and food logs.
        </p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-1">
        <p class="text-xs font-bold text-[var(--text)]">Specialization Mesocycles</p>
        <p class="text-xs text-[var(--text-muted)]">
          Prioritize up to two muscle groups with regional emphasis while maintaining full-body volume.
        </p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-1">
        <p class="text-xs font-bold text-[var(--text)]">Offline-First &amp; Cloud Synced</p>
        <p class="text-xs text-[var(--text-muted)]">
          Fast logging in the gym with automatic cloud backup across devices.
        </p>
      </div>
    </section>

    <footer class="flex items-center justify-between text-[11px] text-[var(--text-subtle)] pt-2 border-t border-[var(--border)]">
      <span>{APP_NAME} · Fitness &amp; Training</span>
      <div class="flex items-center gap-3">
        <a href={resolve('/download')} class="underline hover:text-[var(--text-muted)]">Download</a>
        <a href={resolve('/legal')} class="underline hover:text-[var(--text-muted)]">Terms &amp; Privacy</a>
      </div>
    </footer>
  </div>
{:else}
<div class="space-y-4">
  <header class="flex items-center justify-between">
    <div class="flex items-center gap-2.5">
      <div class="h-10 w-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
        <Icon name="flame" size={20} />
      </div>
      <div>
        <h1 class="text-lg font-bold tracking-tight leading-tight">
          Hi, {appState.displayName || 'there'}
        </h1>
        <p class="text-xs text-[var(--text-muted)]">{APP_NAME} · Daily overview</p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      {#if !appState.isOnline || appState.pendingOutbox > 0}
        <span class="inline-flex items-center gap-1 rounded-lg border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--warn)]">
          <Icon name="cloud" size={12} />
          {!appState.isOnline ? 'Offline' : `${appState.pendingOutbox} queued`}
        </span>
      {/if}
      <button
        type="button"
        onclick={() => (customizeOpen = true)}
        class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
      >
        Customize
      </button>
      <ThemeToggle />
    </div>
  </header>

  {#if dashboardError}
    <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-4 py-3 flex items-center justify-between gap-3 text-xs">
      <span class="text-[var(--warn)] font-medium">{dashboardError}</span>
      <button type="button" onclick={() => void loadDashboardData()} class="btn-secondary px-3 py-1.5 text-xs shrink-0">
        Retry
      </button>
    </div>
  {/if}

  {#each cardSettings as card (card.id)}
    {#if card.visible}
      {#if card.id === 'nutrition_today'}
        <a
          href={resolve('/foods')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--accent)]/40 transition"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold">Nutrition Today</h2>
              <p class="text-[11px] text-[var(--text-muted)]">
                Intake {appState.nutritionRanges.calories.min.toLocaleString()}–{appState.nutritionRanges.calories.max.toLocaleString()} kcal · Pref {appState.nutritionRanges.calories.preferred.toLocaleString()}
              </p>
            </div>
            <span class="text-xs font-semibold text-[var(--accent)] shrink-0">Log food →</span>
          </div>

          <div class="flex flex-col sm:flex-row items-center gap-5">
            <ProgressRing
              consumed={eatenKcal}
              target={targetKcal}
              range={appState.nutritionRanges.calories}
              size={152}
            />
            <div class="flex-1 w-full">
              <MacroBars
                protein={appState.dailyTotals.protein}
                proteinTarget={appState.profile?.protein_g ?? 150}
                proteinRange={appState.nutritionRanges.protein}
                carbs={appState.dailyTotals.carbs}
                carbsTarget={appState.profile?.carbs_g ?? 200}
                carbsRange={appState.nutritionRanges.carbs}
                fat={appState.dailyTotals.fat}
                fatTarget={appState.profile?.fat_g ?? 65}
                fatRange={appState.nutritionRanges.fat}
                showRemaining={true}
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)] text-xs">
            <div class="rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
              <p class="text-[11px] text-[var(--text-muted)]">7-day avg intake</p>
              <p class="font-bold tabular-nums">
                {nutritionConsistency.avgIntake > 0 ? `${nutritionConsistency.avgIntake} / ${appState.nutritionRanges.calories.min}–${appState.nutritionRanges.calories.max} kcal` : 'No logs yet'}
              </p>
            </div>
            <div class="rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
              <p class="text-[11px] text-[var(--text-muted)]">Confidence</p>
              <p class="font-bold capitalize">
                {appState.nutritionRanges.confidence} · {nutritionConsistency.proteinStreakDays}d protein
              </p>
            </div>
          </div>
        </a>

      {:else if card.id === 'body_trend'}
        <a
          href={resolve(checkinReady ? '/checkin' : '/weight')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3 hover:border-[var(--accent)]/40 transition"
        >
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-sm font-bold">Body &amp; Adaptive Target</h2>
              <p class="text-xs text-[var(--text-muted)]">
                {#if appState.latestTrendKg !== null}
                  Trend {formatWeight(appState.latestTrendKg, appState.units)}
                  {#if weeklyWeightDeltaKg !== null}
                    · 7d {formatWeightDelta(weeklyWeightDeltaKg, appState.units)}
                  {/if}
                {:else}
                  Log weigh-ins in Progress to compute trend
                {/if}
              </p>
            </div>
            <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold {checkinReady
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}">
              {checkinReady
                ? 'New target ready →'
                : `Est. TDEE ${appState.nutritionRanges.tdee.min.toLocaleString()}–${appState.nutritionRanges.tdee.max.toLocaleString()}`}
            </span>
          </div>
          {#if trendSparkData.length >= 2}
            {#await trendChartMod}
              <div class="h-[140px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default data={trendSparkData} unitLabel={appState.units} height={140} />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Log at least 2 weigh-ins in the Progress tab to display your trend sparkline.
            </div>
          {/if}
        </a>

      {:else if card.id === 'active_block'}
        {#if activeBlockProgress}
          <a
            href={resolve('/training')}
            class="block rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 hover:bg-[var(--accent)]/20 transition"
          >
            <div class="flex items-center justify-between text-xs font-semibold text-[var(--accent)]">
              <span>{activeBlockProgress.title}, week {activeBlockProgress.currentWeek} of {activeBlockProgress.totalWeeks}</span>
              <span class="tabular-nums">{activeBlockProgress.doneSessions}/{activeBlockProgress.totalSessions} sessions</span>
            </div>
          </a>
        {/if}

      {:else if card.id === 'next_workout'}
        <a
          href={resolve('/workout/plan')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5 hover:border-[var(--accent)]/40 transition"
        >
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Weekly Plan &amp; Next Workout</h2>
            <span class="text-xs font-semibold text-[var(--accent)]">Open Plan →</span>
          </div>
          {#if weeklyPlanState.nextSession}
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold">{weeklyPlanState.nextSession.label}</span>
              <span class="text-[var(--text-muted)]">Scheduled</span>
            </div>
          {:else if nextWorkoutPreview}
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold">{nextWorkoutPreview.title}</span>
              <span class="text-[var(--text-muted)]">{nextWorkoutPreview.source} · ~{nextWorkoutPreview.estMinutes} min</span>
            </div>
            <p class="text-xs text-[var(--text-muted)] line-clamp-2">
              {nextWorkoutPreview.exercises.join(' · ')}
            </p>
          {:else}
            <p class="text-xs text-[var(--text-muted)]">
              No scheduled session yet. Open Workout → Plan to schedule your week or build a beginner plan.
            </p>
          {/if}

          <div class="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)] text-[11px] tabular-nums">
            <div>
              <span class="text-[var(--text-subtle)] block">Workouts</span>
              <span class="font-bold">{workoutSummaries.buckets[workoutSummaries.buckets.length - 1]?.workouts ?? 0} / {weeklyPlanState.targets.workoutsPerWeek}</span>
            </div>
            <div>
              <span class="text-[var(--text-subtle)] block">Cardio</span>
              <span class="font-bold">{cardioBars[cardioBars.length - 1]?.value ?? 0} / {weeklyPlanState.targets.cardioMinutesPerWeek}m</span>
            </div>
            <div>
              <span class="text-[var(--text-subtle)] block">Steps</span>
              <span class="font-bold">{(todaySteps ?? 0).toLocaleString()} / {weeklyPlanState.targets.dailyStepsTarget.toLocaleString()}</span>
            </div>
          </div>
        </a>

      {:else if card.id === 'weekly_sets'}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Weekly Sets per Muscle</h2>
            <a href={resolve('/exercises')} class="text-xs font-semibold text-[var(--accent)]">Library →</a>
          </div>
          {#if muscleSetBars.length > 0}
            {#await muscleBarsMod}
              <div class="h-32 rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default items={muscleSetBars} {landmarks} />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <a href={resolve('/lift')} class="block rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Log working sets in Workout to track weekly volume against MEV/MAV/MRV landmarks.
            </a>
          {/if}
        </section>

      {:else if card.id === 'strength_trend'}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Strength Trend (e1RM)</h2>
            <a href={resolve('/lift')} class="text-xs font-semibold text-[var(--accent)]">Workout →</a>
          </div>
          {#if strengthSeries.length > 0}
            {#await strengthChartMod}
              <div class="h-[220px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                series={strengthSeries}
                units={appState.units}
                range={strengthRange}
                onRangeChange={(r) => (strengthRange = r)}
              />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <a href={resolve('/lift')} class="block rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Log lifting sets in Workout to track estimated 1RM progression on your top lifts.
            </a>
          {/if}
        </section>

      {:else if card.id === 'workouts_per_week'}
        <a
          href={resolve('/lift')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 hover:border-[var(--accent)]/40 transition"
        >
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Workouts per Week</h2>
            <span class="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              {workoutSummaries.currentStreakWeeks} wk streak
            </span>
          </div>
          {#if workoutSummaries.buckets.some((b) => b.workouts > 0)}
            {#await barChartMod}
              <div class="h-[180px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                data={workoutSummaries.buckets.map((b) => ({ label: b.label, value: b.workouts }))}
                unit="sessions / week (12w)"
                height={180}
              />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <p class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Complete workouts in the Workout tab to build your 12-week consistency chart.
            </p>
          {/if}
        </a>

      {:else if card.id === 'weekly_volume_load'}
        <a
          href={resolve('/lift')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 hover:border-[var(--accent)]/40 transition"
        >
          <h2 class="text-sm font-bold">Weekly Volume Load</h2>
          {#if workoutSummaries.buckets.some((b) => b.volumeKg > 0)}
            {#await barChartMod}
              <div class="h-[180px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                data={workoutSummaries.buckets.map((b) => ({
                  label: b.label,
                  value: Math.round(kgToDisplay(b.volumeKg, appState.units)),
                }))}
                unit="{appState.units} × reps (12w)"
                height={180}
              />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <p class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Log weighted sets in Workout to see your 12-week tonnage trend.
            </p>
          {/if}
        </a>

      {:else if card.id === 'recent_prs'}
        <a
          href={resolve('/lift')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 hover:border-[var(--accent)]/40 transition"
        >
          <h2 class="text-sm font-bold">Recent PRs</h2>
          {#if recentPrs.length > 0}
            <div class="divide-y divide-[var(--border)]/60">
              {#each recentPrs as pr, prIdx (`${pr.exerciseId}-${pr.dateIso}-${prIdx}`)}
                <div class="flex items-center justify-between py-2 text-xs">
                  <span class="font-medium truncate pr-2">{pr.exerciseName}</span>
                  <span class="tabular-nums text-[var(--accent)] font-semibold shrink-0">
                    {formatWeight(pr.weightKg, appState.units)} · {formatShortDate(pr.dateIso)}
                  </span>
                </div>
              {/each}
            </div>
          {:else}
            <p class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              PRs will appear here automatically as you log working sets in Workout.
            </p>
          {/if}
        </a>

      {:else if card.id === 'cardio_steps'}
        {@const stepGoal = weeklyPlanState.targets.dailyStepsTarget || 10000}
        {@const stepPct = todaySteps !== null ? Math.min(100, Math.round((todaySteps / stepGoal) * 100)) : 0}
        <a
          href={resolve('/cardio')}
          class="block rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5 hover:border-[var(--accent)]/40 transition"
        >
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">Cardio &amp; Steps</h2>
            {#if todaySteps !== null}
              <span class="text-xs font-semibold tabular-nums text-[var(--accent)]">
                {todaySteps.toLocaleString()} / {stepGoal.toLocaleString()} steps
              </span>
            {:else}
              <span class="text-[11px] text-[var(--text-muted)]">Goal: {stepGoal.toLocaleString()}</span>
            {/if}
          </div>
          <div class="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div class="h-full bg-[var(--accent)] rounded-full transition-all" style:width={`${stepPct}%`}></div>
          </div>
          {#if cardioBars.length > 0}
            {#await barChartMod}
              <div class="h-[170px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default data={cardioBars} unit="weekly cardio minutes" height={170} />
            {:catch}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
                Chart could not load right now.
              </div>
            {/await}
          {:else}
            <p class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
              Log cardio or daily steps in the Progress tab to track weekly endurance minutes.
            </p>
          {/if}
        </a>
      {/if}
    {/if}
  {/each}
</div>

{#if customizeOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Customize Home cards">
    <button
      type="button"
      class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default"
      transition:fade={{ duration: 150 }}
      onclick={() => (customizeOpen = false)}
      aria-label="Close customize sheet"
    ></button>
    <div
      transition:fly={{ y: 240, duration: 200 }}
      class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 pt-4 pb-6 pb-safe max-h-[82vh] overflow-y-auto space-y-3"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Customize Home Cards</h2>
        <button type="button" onclick={() => (customizeOpen = false)} class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={18} />
        </button>
      </div>
      <div class="space-y-2">
        {#each cardSettings as card, idx (card.id)}
          <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5">
            <button
              type="button"
              onclick={() => toggleCard(card.id)}
              class="flex items-center gap-2.5 flex-1 text-left cursor-pointer"
            >
              <span class="h-5 w-5 rounded-md border flex items-center justify-center {card.visible ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border)]'}">
                {#if card.visible}<Icon name="check" size={12} />{/if}
              </span>
              <span class="text-xs font-semibold">{card.label}</span>
            </button>
            <div class="flex items-center gap-1">
              <button type="button" onclick={() => moveCard(idx, -1)} disabled={idx === 0} class="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--border)] disabled:opacity-30 cursor-pointer" aria-label="Move up">
                <Icon name="arrow-up" size={14} />
              </button>
              <button type="button" onclick={() => moveCard(idx, 1)} disabled={idx === cardSettings.length - 1} class="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--border)] disabled:opacity-30 cursor-pointer" aria-label="Move down">
                <Icon name="arrow-down" size={14} />
              </button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}
{/if}
