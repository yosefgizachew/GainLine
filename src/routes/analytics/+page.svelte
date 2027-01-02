<script lang="ts">
import { onMount } from 'svelte';
import { fade, fly } from 'svelte/transition';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import {
  type AnalyticsCardId,
  type AnalyticsFilter,
  type AnalyticsTab,
  buildAnalyticsCsv,
  buildAnalyticsPrintHtml,
  computeCachedAnalyticsSnapshot,
  createEmptyFilter,
  formatRegionLabel,
  getAnalyticsRegionsForMuscle,
  type GlobalPeriod,
  getMondayIso,
  getSundayIso,
  type MuscleVolumeMetric,
  resolveGlobalPeriodRange,
} from '#lib/analytics/index';
import { authState } from '#lib/auth/auth.svelte';
import { MUSCLE_GROUPS, type MuscleSlug } from '#lib/exercises/types';
import { getPlatform } from '#lib/platform/index';
import { analyticsState } from '#lib/state/analytics.svelte';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
import { formatWeight, todayIso } from '#lib/units/convert';
import Icon from '../../components/Icon.svelte';
import PickerSheet from '../../components/ui/PickerSheet.svelte';

let activeTab = $state<AnalyticsTab>('weekly');
let globalPeriod = $state<GlobalPeriod>('month');
let selectedWeekStart = $state<string>(getMondayIso());
let radarMode = $state<'direct' | 'effective'>('effective');
let trendMetric = $state<'volumeKg' | 'effectiveSets' | 'directSets' | 'workouts'>('volumeKg');
let activeRegionMuscle = $state<MuscleVolumeMetric | null>(null);
let hoverPreview = $state<{ muscle: MuscleVolumeMetric; x: number; y: number } | null>(null);
let filterOpen = $state(false);
let customizeOpen = $state(false);
let notifOpen = $state(false);
let musclePickerOpen = $state(false);
let exercisePickerOpen = $state(false);
let routinePickerOpen = $state(false);
let blockPickerOpen = $state(false);
let customFrom = $state('');
let customTo = $state('');

// Progressive lazy chart imports
const radarMod = import('../../components/charts/RadarChart.svelte');
const stackedMod = import('../../components/charts/StackedBarChart.svelte');
const areaMod = import('../../components/charts/AnalyticsLineAreaChart.svelte');
const scatterMod = import('../../components/charts/IntensityScatterChart.svelte');
const heatmapMod = import('../../components/charts/TrainingHeatmap.svelte');
const distMod = import('../../components/charts/DistributionChart.svelte');

onMount(() => {
  const weekParam = page.url.searchParams.get('week');
  if (weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam)) {
    activeTab = 'weekly';
    selectedWeekStart = weekParam;
  }
  void analyticsState.ensureLoaded().then(() => {
    if (weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam)) {
      selectedWeekStart = weekParam;
      return;
    }
    if (
      analyticsState.reports.length > 0 &&
      !analyticsState.reports.some((r) => r.weekStart === selectedWeekStart)
    ) {
      selectedWeekStart = analyticsState.reports[0].weekStart;
    }
  });
});

$effect(() => {
  const weekParam = page.url.searchParams.get('week');
  if (weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam)) {
    activeTab = 'weekly';
    selectedWeekStart = weekParam;
  }
});

const activeFilterCount = $derived(
  analyticsState.filter.muscles.length +
    analyticsState.filter.exerciseIds.length +
    analyticsState.filter.routineIds.length +
    analyticsState.filter.blockIds.length +
    (analyticsState.filter.dateFrom ? 1 : 0) +
    (analyticsState.filter.dateTo ? 1 : 0),
);

const earliestWorkoutIso = $derived.by(() => {
  let min: string | null = null;
  for (const w of liftingState.completedWorkouts) {
    const d = (w.completed_at ?? w.started_at).slice(0, 10);
    if (!min || d < min) min = d;
  }
  return min;
});

const selectedReport = $derived(
  analyticsState.reports.find((r) => r.weekStart === selectedWeekStart) ?? null,
);

const weekOptions = $derived.by(() => {
  const cur = getMondayIso();
  const set = new Set<string>([cur, ...analyticsState.reports.map((r) => r.weekStart)]);
  return [...set].sort((a, b) => b.localeCompare(a));
});

const rangeInfo = $derived.by(() => {
  if (activeTab === 'weekly') {
    const ws = selectedWeekStart;
    return {
      dateFrom: ws,
      dateTo: getSundayIso(ws),
      label: `Week of ${ws}`,
      prevLabel: 'Previous week',
      isSingleWeek: true,
    };
  }
  const r = resolveGlobalPeriodRange(
    globalPeriod,
    todayIso(),
    earliestWorkoutIso,
    customFrom || null,
    customTo || null,
  );
  return {
    dateFrom: r.dateFrom,
    dateTo: r.dateTo,
    label: r.label,
    prevLabel: r.prevLabel,
    isSingleWeek: false,
  };
});

const snapshot = $derived.by(() => {
  const userId = authState.user?.id;
  if (!userId) return null;
  // If no active filter and viewing a stored finalized/early report verbatim, we can still compute consistently
  return computeCachedAnalyticsSnapshot(
    {
      userId,
      workouts: liftingState.workouts,
      sets: liftingState.sets,
      exercises: liftingState.allExercises,
      routines: liftingState.routines,
      weeklyPlan: weeklyPlanState.currentPlan,
      weeklyTargets: weeklyPlanState.targets,
      activeBlock: analyticsState.activeBlock,
    },
    {
      dateFrom: rangeInfo.dateFrom,
      dateTo: rangeInfo.dateTo,
      periodLabel: rangeInfo.label,
      previousLabel: rangeInfo.prevLabel,
      filter: analyticsState.filter,
      isSingleWeek: rangeInfo.isSingleWeek,
    },
  );
});

function getSupportedRegionsForMuscle(m: MuscleVolumeMetric) {
  const bySlug = new Map(m.regions.map((r) => [r.region, r]));
  const ordered = getAnalyticsRegionsForMuscle(m.muscle).map((slug) => {
    const hit = bySlug.get(slug);
    return (
      hit ?? {
        region: slug,
        label: formatRegionLabel(slug),
        directSets: 0,
        effectiveSets: 0,
        volumeKg: 0,
      }
    );
  });
  for (const r of m.regions) {
    if (!ordered.some((o) => o.region === r.region)) {
      ordered.push(r);
    }
  }
  return ordered.sort((a, b) => b.effectiveSets - a.effectiveSets);
}

function openRegionBreakdown(m: MuscleVolumeMetric) {
  hoverPreview = null;
  activeRegionMuscle = activeRegionMuscle?.muscle === m.muscle ? null : m;
}

function showRegionHover(m: MuscleVolumeMetric, e: MouseEvent) {
  if (typeof window !== 'undefined' && window.innerWidth < 768) return;
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  hoverPreview = {
    muscle: m,
    x: Math.min(window.innerWidth - 270, Math.max(12, rect.left)),
    y: rect.bottom + 8,
  };
}

function cardSpanClass(id: AnalyticsCardId): string {
  switch (id) {
    case 'output_kpis':
    case 'period_comparison':
      return 'md:col-span-1 xl:col-span-6';
    case 'radar_profile':
    case 'direct_vs_effective_stacked':
    case 'muscle_distribution':
    case 'volume_trend':
      return 'md:col-span-1 xl:col-span-6';
    case 'intensity_analysis':
    case 'intensity_scatter':
    case 'rep_range_distribution':
    case 'consistency_heatmap':
    case 'performance_summary':
    case 'specialization_progress':
      return 'md:col-span-1 xl:col-span-4';
    default:
      return 'md:col-span-1 xl:col-span-6';
  }
}

function resetFilters() {
  analyticsState.filter = createEmptyFilter();
  customFrom = '';
  customTo = '';
}

function updateFilter(patch: Partial<AnalyticsFilter>) {
  analyticsState.filter = { ...analyticsState.filter, ...patch };
}

async function toggleCard(id: string) {
  const next = analyticsState.cards.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
  await analyticsState.savePreferences(next, analyticsState.pushEnabled);
}

async function moveCard(index: number, delta: -1 | 1) {
  const target = index + delta;
  if (target < 0 || target >= analyticsState.cards.length) return;
  const copy = [...analyticsState.cards];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  await analyticsState.savePreferences(copy, analyticsState.pushEnabled);
}

async function togglePushNotifications() {
  const next = !analyticsState.pushEnabled;
  if (next) {
    const perm = await getPlatform().notifications.requestPermission();
    if (perm === 'denied') {
      appState.toast('Notification permission denied by browser or device settings', 'error');
      return;
    }
  }
  await analyticsState.savePreferences(analyticsState.cards, next);
  appState.toast(next ? 'Weekly report notifications enabled' : 'Notifications disabled', 'info');
}

async function exportCsv() {
  if (!snapshot) return;
  const csv = buildAnalyticsCsv(snapshot, analyticsState.filter);
  const filename = `trackfuel-analytics-${snapshot.dateFrom}-to-${snapshot.dateTo}.csv`;
  await getPlatform().files.saveFile(filename, csv, 'text/csv;charset=utf-8');
  appState.toast('Analytics CSV exported', 'success');
}

async function exportPdfReport() {
  if (!snapshot) return;
  const title = `TrackFuel ${activeTab === 'weekly' ? 'Weekly' : 'Global'} Analytics (${snapshot.dateFrom} – ${snapshot.dateTo})`;
  const html = buildAnalyticsPrintHtml(snapshot, title);
  if (typeof window !== 'undefined') {
    const w = window.open('', '_blank');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      w.print();
      return;
    }
  }
  await getPlatform().files.saveFile(
    `trackfuel-report-${snapshot.dateFrom}.html`,
    html,
    'text/html;charset=utf-8',
  );
}

function formatDelta(abs: number | null, pct: number | null, suffix = ''): string {
  if (abs === null) return 'No prior baseline';
  const sign = abs > 0 ? '+' : '';
  const pctText = pct !== null ? ` (${pct > 0 ? '+' : ''}${pct}%)` : '';
  return `${sign}${abs}${suffix}${pctText}`;
}
</script>

<div class="space-y-4 pb-6">
  <!-- Header -->
  <header class="flex items-end justify-between gap-2 pt-1">
    <div>
      <p class="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
        Performance Lab
      </p>
      <h1 class="text-2xl font-extrabold tracking-tight leading-tight">Analytics</h1>
    </div>
    <div class="flex items-center gap-1.5">
      <button
        type="button"
        onclick={() => {
          notifOpen = true;
          void analyticsState.markAllNotificationsRead();
        }}
        class="relative h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
        aria-label="Weekly report notifications"
      >
        <Icon name="bell" size={16} />
        {#if analyticsState.unreadCount > 0}
          <span class="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-card)]"></span>
        {/if}
      </button>
      <button
        type="button"
        onclick={() => (filterOpen = true)}
        class="relative h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
      >
        <Icon name="filter" size={14} />
        Filters
        {#if activeFilterCount > 0}
          <span class="rounded-full bg-sky-400/20 text-sky-300 px-1.5 py-0.2 text-[10px] font-bold tabular-nums">
            {activeFilterCount}
          </span>
        {/if}
      </button>
      <button
        type="button"
        onclick={() => (customizeOpen = true)}
        class="h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
        aria-label="Customize analytics cards"
      >
        <Icon name="sliders" size={15} />
      </button>
    </div>
  </header>

  <!-- Weekly / Global Switch -->
  <div class="grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1 gap-1">
    <button
      type="button"
      onclick={() => (activeTab = 'weekly')}
      class="min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer {activeTab === 'weekly'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
    >
      Weekly Analytics
    </button>
    <button
      type="button"
      onclick={() => (activeTab = 'global')}
      class="min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer {activeTab === 'global'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
    >
      Global Analytics
    </button>
  </div>

  <!-- Sub-controls: Weekly report selector OR Global period selector + Exports -->
  <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2.5">
    {#if activeTab === 'weekly'}
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-[var(--text-muted)]">Week:</span>
          <div class="flex flex-wrap gap-1.5">
            {#each weekOptions.slice(0, 6) as ws (ws)}
              {@const rep = analyticsState.reports.find((r) => r.weekStart === ws)}
              <button
                type="button"
                onclick={() => (selectedWeekStart = ws)}
                class="px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer {selectedWeekStart === ws
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--text-muted)]'}"
              >
                {ws.slice(5)}
                {#if rep}
                  <span class="ml-1 text-[9px] uppercase opacity-80">
                    {rep.status === 'early' ? 'Early' : 'Final'}
                  </span>
                {/if}
              </button>
            {/each}
          </div>
        </div>
        {#if selectedReport}
          <span
            class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase {selectedReport.status === 'finalized'
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'bg-[var(--warn)]/15 text-[var(--warn)]'}"
          >
            {selectedReport.status === 'finalized' ? 'Finalized Weekly Report' : 'Early Living Snapshot'}
          </span>
        {:else}
          <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            In Progress
          </span>
        {/if}
      </div>
    {:else}
      <div class="flex flex-wrap gap-1.5">
        {#each [
          { id: 'month', label: 'Month' },
          { id: 'year', label: 'Year' },
          { id: '3y', label: '3 Years' },
          { id: 'all', label: 'All Time' },
          { id: 'custom', label: 'Custom' },
        ] as p (p.id)}
          <button
            type="button"
            onclick={() => (globalPeriod = p.id as GlobalPeriod)}
            class="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer {globalPeriod === p.id
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] text-[var(--text-muted)]'}"
          >
            {p.label}
          </button>
        {/each}
      </div>
      {#if globalPeriod === 'custom'}
        <div class="grid grid-cols-2 gap-2 pt-1">
          <input
            type="date"
            bind:value={customFrom}
            aria-label="Custom start date"
            class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs"
          />
          <input
            type="date"
            bind:value={customTo}
            aria-label="Custom end date"
            class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs"
          />
        </div>
      {/if}
    {/if}

    <div class="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)]/60 text-xs">
      <span class="text-[var(--text-muted)]">
        {rangeInfo.dateFrom} → {rangeInfo.dateTo}
      </span>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          onclick={() => void exportCsv()}
          disabled={!snapshot}
          class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <Icon name="download" size={12} /> CSV
        </button>
        <button
          type="button"
          onclick={() => void exportPdfReport()}
          disabled={!snapshot}
          class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <Icon name="printer" size={12} /> PDF
        </button>
      </div>
    </div>
  </div>

  <!-- Weekly Report Identity Summary -->
  {#if activeTab === 'weekly' && snapshot}
    <div
      class="rounded-2xl border p-3.5 flex items-center justify-between gap-3 {selectedReport?.status === 'finalized'
        ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
        : selectedReport?.status === 'early'
          ? 'border-amber-500/35 bg-amber-500/[0.06]'
          : 'border-[var(--border)] bg-[var(--bg-card)]'}"
    >
      <div class="space-y-0.5 min-w-0">
        <p class="text-[10px] font-bold uppercase tracking-wider {selectedReport?.status === 'finalized'
          ? 'text-emerald-400'
          : selectedReport?.status === 'early'
            ? 'text-amber-400'
            : 'text-[var(--text-subtle)]'}">
          {selectedReport?.status === 'finalized'
            ? 'Finalized Weekly Report'
            : selectedReport?.status === 'early'
              ? 'Early Living Snapshot · Updates Automatically'
              : 'Current Week In Progress'}
        </p>
        <p class="text-xs font-semibold text-[var(--text)] truncate">
          {snapshot.output.totalWorkouts} workouts · {snapshot.output.totalDirectSets} direct / {snapshot.output.totalEffectiveSets} effective sets
          {#if snapshot.performance.prCount > 0}
            · {snapshot.performance.prCount} e1RM PR{snapshot.performance.prCount > 1 ? 's' : ''}
          {/if}
        </p>
      </div>
      {#if snapshot.consistency.adherencePct !== null}
        <div class="shrink-0 text-right">
          <p class="text-base font-extrabold tabular-nums text-emerald-400">
            {snapshot.consistency.adherencePct}%
          </p>
          <p class="text-[10px] text-[var(--text-subtle)]">adherence</p>
        </div>
      {/if}
    </div>
  {/if}

  <!-- Active Filter Chips -->
  {#if activeFilterCount > 0}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each analyticsState.filter.muscles as m (m)}
        <button
          type="button"
          onclick={() => updateFilter({ muscles: analyticsState.filter.muscles.filter((x) => x !== m) })}
          class="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold cursor-pointer"
        >
          {m} ×
        </button>
      {/each}
      {#each analyticsState.filter.exerciseIds as eid (eid)}
        <button
          type="button"
          onclick={() => updateFilter({ exerciseIds: analyticsState.filter.exerciseIds.filter((x) => x !== eid) })}
          class="px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold cursor-pointer"
        >
          {liftingState.exerciseById.get(eid)?.name ?? eid} ×
        </button>
      {/each}
      <button
        type="button"
        onclick={resetFilters}
        class="px-2.5 py-1 rounded-full border border-[var(--border)] text-[11px] text-[var(--text-muted)] cursor-pointer"
      >
        Reset filters
      </button>
    </div>
  {/if}

  {#if analyticsState.loading}
    <div class="space-y-3">
      <div class="h-28 rounded-2xl bg-[var(--bg-card)] animate-pulse"></div>
      <div class="h-44 rounded-2xl bg-[var(--bg-card)] animate-pulse"></div>
    </div>
  {:else if !snapshot}
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-6 text-center text-xs text-[var(--text-muted)]">
      Sign in to view your training analytics.
    </div>
  {:else}
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-start">
    {#each analyticsState.cards as card (card.id)}
      {#if card.visible}
        {#if card.id === 'output_kpis'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-sm font-bold tracking-tight">Training Output</h2>
                <p class="text-[11px] text-[var(--text-muted)]">Session volume, workload &amp; frequency</p>
              </div>
              <a href={resolve('/workout/history')} class="text-[11px] text-sky-400 hover:underline font-semibold">
                Workout History →
              </a>
            </div>
            {#if snapshot.output.totalWorkouts === 0}
              <p class="text-xs text-[var(--text-muted)] py-2">
                No completed workouts found in this period. Log a session in Workout to populate analytics.
              </p>
            {:else}
              <div class="grid grid-cols-2 gap-2.5">
                <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 border-t-2 border-t-emerald-500/70">
                  <p class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Workouts</p>
                  <p class="text-xl font-extrabold tabular-nums mt-0.5">{snapshot.output.totalWorkouts}</p>
                  <p class="text-[11px] text-emerald-400 font-medium">{snapshot.output.frequencyPerWeek} / week</p>
                </div>
                <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 border-t-2 border-t-sky-400/70">
                  <p class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Direct / Effective</p>
                  <p class="text-xl font-extrabold tabular-nums mt-0.5">
                    {snapshot.output.totalDirectSets} <span class="text-sm font-semibold text-[var(--text-subtle)]">/</span> {snapshot.output.totalEffectiveSets}
                  </p>
                  <p class="text-[11px] text-sky-400 font-medium">working sets</p>
                </div>
                <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 border-t-2 border-t-amber-400/70">
                  <p class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Volume Load</p>
                  <p class="text-xl font-extrabold tabular-nums mt-0.5">
                    {formatWeight(snapshot.output.totalVolumeKg, appState.units, 0)}
                  </p>
                  <p class="text-[11px] text-[var(--text-muted)]">
                    {snapshot.output.totalReps} reps
                    {#if snapshot.output.totalPartialReps > 0}
                      <span class="text-amber-400">(+{snapshot.output.totalPartialReps}p)</span>
                    {/if}
                  </p>
                </div>
                <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 border-t-2 border-t-purple-400/70">
                  <p class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Duration</p>
                  <p class="text-xl font-extrabold tabular-nums mt-0.5">{snapshot.output.totalDurationMinutes} <span class="text-xs font-semibold text-[var(--text-muted)]">min</span></p>
                  <p class="text-[11px] text-[var(--text-muted)]">completed time</p>
                </div>
              </div>
            {/if}
          </section>
        {:else if card.id === 'period_comparison'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 {cardSpanClass(card.id)}">
            <h2 class="text-sm font-bold">
              {snapshot.comparison.periodLabel} vs {snapshot.comparison.previousLabel}
            </h2>
            {#if !snapshot.comparison.hasPreviousData}
              <p class="text-xs text-[var(--text-muted)]">
                No logged workouts in the previous equivalent period to compare against.
              </p>
            {:else}
              <div class="grid grid-cols-2 gap-2 text-xs">
                {#each [
                  { label: 'Workouts', d: snapshot.comparison.workouts, unit: '' },
                  { label: 'Direct Sets', d: snapshot.comparison.directSets, unit: '' },
                  { label: 'Effective Sets', d: snapshot.comparison.effectiveSets, unit: '' },
                  { label: 'Hard Sets', d: snapshot.comparison.hardSets, unit: '' },
                  { label: 'Volume (kg)', d: snapshot.comparison.volumeKg, unit: ' kg' },
                  { label: 'Duration', d: snapshot.comparison.durationMinutes, unit: 'm' },
                ] as item (item.label)}
                  <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                    <p class="text-[10px] text-[var(--text-subtle)]">{item.label}</p>
                    <p class="font-bold tabular-nums">{item.d.current}{item.unit}</p>
                    <p class="text-[11px] {(item.d.absDelta ?? 0) >= 0 ? 'text-[var(--accent)]' : 'text-[var(--warn)]'}">
                      {formatDelta(item.d.absDelta, item.d.pctDelta, item.unit)}
                    </p>
                  </div>
                {/each}
              </div>
            {/if}
          </section>
        {:else if card.id === 'radar_profile'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="text-sm font-bold">Muscle Balance Radar</h2>
                <p class="text-[11px] text-[var(--text-muted)]">Normalized % of target per muscle</p>
              </div>
              <div class="inline-flex rounded-xl border border-[var(--border)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onclick={() => (radarMode = 'effective')}
                  class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer {radarMode === 'effective' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
                >
                  Effective
                </button>
                <button
                  type="button"
                  onclick={() => (radarMode = 'direct')}
                  class="px-2.5 py-1 rounded-lg font-semibold cursor-pointer {radarMode === 'direct' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
                >
                  Direct
                </button>
              </div>
            </div>
            {#await radarMod}
              <div class="h-64 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                axes={radarMode === 'direct' ? snapshot.radarDirect : snapshot.radarEffective}
                primaryLabel="Current ({radarMode})"
                secondaryLabel="Previous ({radarMode})"
              />
            {/await}
          </section>
        {:else if card.id === 'direct_vs_effective_stacked'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div>
              <h2 class="text-sm font-bold">Direct vs Indirect Sets</h2>
              <p class="text-[11px] text-[var(--text-muted)]">
                Primary = 1.0 direct · Secondary = 0.5 indirect · Partial reps excluded from set totals
              </p>
            </div>
            {#await stackedMod}
              <div class="h-40 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default muscles={snapshot.muscles} />
            {/await}
          </section>
        {:else if card.id === 'muscle_distribution'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="text-sm font-bold tracking-tight">Muscle Distribution</h2>
                <p class="text-[11px] text-[var(--text-muted)]">Tap or hover any set count for regional attribution</p>
              </div>
              <a href={resolve('/training')} class="text-[11px] text-sky-400 hover:underline font-semibold shrink-0">
                Targets →
              </a>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {#each snapshot.muscles.filter((m) => m.effectiveSets > 0 || (m.targetDirectSets ?? 0) > 0) as m (m.muscle)}
                {@const targetPct = m.targetDirectSets ? Math.min(100, Math.round((m.directSets / Math.max(1, m.targetDirectSets)) * 100)) : null}
                <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-2 hover:border-[var(--border-strong)] transition">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <p class="text-xs font-bold truncate">{m.label}</p>
                      <p class="text-[10px] text-[var(--text-subtle)]">{m.frequency}×/wk freq</p>
                    </div>
                    <button
                      type="button"
                      onclick={() => openRegionBreakdown(m)}
                      onmouseenter={(e) => showRegionHover(m, e)}
                      onmouseleave={() => (hoverPreview = null)}
                      aria-haspopup="dialog"
                      aria-expanded={activeRegionMuscle?.muscle === m.muscle}
                      class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] hover:border-sky-400/60 transition text-right cursor-pointer shrink-0"
                    >
                      <span class="text-xs font-bold tabular-nums text-sky-400">{m.directSets}d</span>
                      <span class="text-[10px] text-[var(--text-subtle)] mx-0.5">/</span>
                      <span class="text-xs font-bold tabular-nums text-emerald-400">{m.effectiveSets}e</span>
                      {#if m.regions.length > 0}
                        <span class="ml-1 text-[9px] text-[var(--text-subtle)]">▾</span>
                      {/if}
                    </button>
                  </div>
                  {#if m.targetDirectSets !== null && targetPct !== null}
                    <div class="space-y-1">
                      <div class="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                        <span>Target {m.targetDirectSets} direct</span>
                        <span class="tabular-nums font-semibold">{targetPct}%</span>
                      </div>
                      <div class="h-1.5 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
                        <div class="h-full rounded-full bg-emerald-500 transition-[width] duration-300" style:width="{targetPct}%"></div>
                      </div>
                    </div>
                  {/if}
                </div>
              {:else}
                <p class="text-xs text-[var(--text-muted)] col-span-full">No muscle sets recorded for this filter.</p>
              {/each}
            </div>
          </section>
        {:else if card.id === 'volume_trend'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <h2 class="text-sm font-bold">Progression Trend</h2>
              <div class="inline-flex rounded-xl border border-[var(--border)] p-0.5 text-[10px]">
                {#each [
                  { id: 'volumeKg', label: 'Volume' },
                  { id: 'effectiveSets', label: 'Eff. Sets' },
                  { id: 'directSets', label: 'Direct' },
                  { id: 'workouts', label: 'Workouts' },
                ] as opt (opt.id)}
                  <button
                    type="button"
                    onclick={() => (trendMetric = opt.id as typeof trendMetric)}
                    class="px-2 py-1 rounded-lg font-semibold cursor-pointer {trendMetric === opt.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
                  >
                    {opt.label}
                  </button>
                {/each}
              </div>
            </div>
            {#await areaMod}
              <div class="h-44 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                points={snapshot.trendSeries}
                metric={trendMetric}
                unitLabel={trendMetric === 'volumeKg' ? 'kg' : 'sets'}
              />
            {/await}
          </section>
        {:else if card.id === 'intensity_analysis'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold">Intensity &amp; Effort</h2>
              <span class="text-[11px] text-[var(--text-muted)]">
                Avg RIR: {snapshot.intensity.avgRir ?? '—'} · Avg {snapshot.intensity.avgRelativeLoadPct ?? '—'}% 1RM
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <p class="text-[10px] text-[var(--text-subtle)]">Hard Sets</p>
                <p class="text-base font-bold tabular-nums">{snapshot.intensity.hardSets}</p>
              </div>
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <p class="text-[10px] text-[var(--text-subtle)]">Close (RIR 1–2)</p>
                <p class="text-base font-bold tabular-nums text-[var(--accent)]">{snapshot.intensity.closeToFailureSets}</p>
              </div>
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <p class="text-[10px] text-[var(--text-subtle)]">Tech Failure</p>
                <p class="text-base font-bold tabular-nums text-[var(--danger)]">{snapshot.intensity.technicalFailureSets}</p>
              </div>
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <p class="text-[10px] text-[var(--text-subtle)]">Lower Effort (4+)</p>
                <p class="text-base font-bold tabular-nums">{snapshot.intensity.lowerEffortSets}</p>
              </div>
            </div>
          </section>
        {:else if card.id === 'intensity_scatter'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 {cardSpanClass(card.id)}">
            <h2 class="text-sm font-bold">Relative Load (% e1RM) vs Reps</h2>
            {#await scatterMod}
              <div class="h-44 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default points={snapshot.intensity.scatterPoints} />
            {/await}
          </section>
        {:else if card.id === 'rep_range_distribution'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 {cardSpanClass(card.id)}">
            <h2 class="text-sm font-bold">Rep Range Distribution</h2>
            {#await distMod}
              <div class="h-32 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default buckets={snapshot.intensity.byRepRange} />
            {/await}
          </section>
        {:else if card.id === 'consistency_heatmap'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-3 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold">Consistency &amp; Adherence</h2>
              {#if snapshot.consistency.adherencePct !== null}
                <span class="text-xs font-bold text-[var(--accent)]">
                  {snapshot.consistency.completedWorkouts}/{snapshot.consistency.plannedWorkouts} ({snapshot.consistency.adherencePct}%)
                </span>
              {/if}
            </div>
            {#if snapshot.consistency.missedScheduledCount !== null && snapshot.consistency.missedScheduledCount > 0}
              <p class="text-xs text-[var(--warn)]">
                {snapshot.consistency.missedScheduledCount} missed scheduled session(s) identified this week.
              </p>
            {/if}
            {#await heatmapMod}
              <div class="h-40 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default consistency={snapshot.consistency} />
            {/await}
          </section>
        {:else if card.id === 'performance_summary'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold">Performance &amp; Progression</h2>
              <a href={resolve('/workout/history')} class="text-[11px] text-[var(--accent)] font-semibold">
                Exercise Detail →
              </a>
            </div>
            {#if snapshot.performance.topE1rmGains.length === 0}
              <p class="text-xs text-[var(--text-muted)]">No e1RM benchmarks in this period yet.</p>
            {:else}
              <div class="space-y-1.5">
                {#each snapshot.performance.topE1rmGains as g (g.exerciseId)}
                  <div class="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                    <span class="font-medium truncate pr-2">{g.exerciseName}</span>
                    <span class="tabular-nums shrink-0">
                      <strong>{g.currentBestE1rmKg} kg</strong>
                      {#if g.deltaKg !== null}
                        <span class="ml-1 {g.deltaKg >= 0 ? 'text-[var(--accent)]' : 'text-[var(--warn)]'}">
                          ({g.deltaKg >= 0 ? '+' : ''}{g.deltaKg})
                        </span>
                      {/if}
                    </span>
                  </div>
                {/each}
              </div>
            {/if}
          </section>
        {:else if card.id === 'specialization_progress'}
          <section class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2 {cardSpanClass(card.id)}">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold">Specialization Progress</h2>
              <a href={resolve('/training')} class="text-[11px] text-[var(--accent)] font-semibold">
                Manage Block →
              </a>
            </div>
            {#if !snapshot.specialization}
              <p class="text-xs text-[var(--text-muted)]">
                No active specialization block. Start one in Workout → Specialization to track priority targets.
              </p>
            {:else}
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                <p class="font-bold">
                  Priority: {snapshot.specialization.priorityMuscles.join(' + ')} (Week {snapshot.specialization.weeksCompleted}/{snapshot.specialization.totalWeeks})
                </p>
                <p class="text-[var(--text-muted)]">
                  Completed: {snapshot.specialization.completedDirectSets} direct / {snapshot.specialization.completedEffectiveSets} effective sets
                  {#if snapshot.specialization.plannedTargetSets > 0}
                    · Target: {snapshot.specialization.plannedTargetSets} ({snapshot.specialization.adherencePct}%)
                  {/if}
                </p>
              </div>
            {/if}
          </section>
        {/if}
      {/if}
    {/each}
    </div>
  {/if}
</div>

<!-- Desktop Hover Quick Preview (unclipped fixed portal) -->
{#if hoverPreview && !activeRegionMuscle}
  {@const m = hoverPreview.muscle}
  <div
    transition:fade={{ duration: 100 }}
    style:left="{hoverPreview.x}px"
    style:top="{hoverPreview.y}px"
    class="fixed z-50 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 shadow-2xl pointer-events-none space-y-1.5"
  >
    <div class="flex items-center justify-between text-xs">
      <span class="font-bold">{m.label}</span>
      <span class="tabular-nums text-[11px] text-[var(--text-muted)]">{m.directSets}d · {m.effectiveSets}e</span>
    </div>
    {#if m.regions.length > 0}
      {#each m.regions as reg (reg.region)}
        <div class="flex items-center justify-between text-[11px]">
          <span class="text-[var(--text-muted)]">{reg.label}</span>
          <span class="tabular-nums font-semibold">{reg.directSets}d ({Math.round((reg.directSets / Math.max(1, m.directSets)) * 100)}%)</span>
        </div>
      {/each}
    {:else}
      <p class="text-[11px] text-[var(--text-subtle)]">No regional targeting attributed.</p>
    {/if}
  </div>
{/if}

<!-- Interactive Regional Breakdown Sheet/Popover -->
{#if activeRegionMuscle}
  {@const m = activeRegionMuscle}
  {@const attributedDirect = m.regions.reduce((s, r) => s + r.directSets, 0)}
  {@const unassignedDirect = Math.max(0, Number((m.directSets - attributedDirect).toFixed(1)))}
  {@const supportedRegions = getSupportedRegionsForMuscle(m)}
  <div
    class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    aria-label="{m.label} regional breakdown"
    onkeydown={(e) => {
      if (e.key === 'Escape') activeRegionMuscle = null;
    }}
  >
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (activeRegionMuscle = null)} aria-label="Close"></button>
    <div
      transition:fly={{ y: 120, duration: 180 }}
      class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 pb-safe shadow-2xl space-y-4"
    >
      <div class="flex items-center justify-between">
        <div>
          <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">Regional Attribution</p>
          <h2 class="text-base font-bold">{m.label}</h2>
        </div>
        <button
          type="button"
          onclick={() => (activeRegionMuscle = null)}
          class="h-8 w-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          aria-label="Close"
        >
          <Icon name="x" size={16} />
        </button>
      </div>

      <div class="grid grid-cols-3 gap-2 text-xs">
        <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-2.5">
          <p class="text-[10px] text-[var(--text-subtle)]">Direct</p>
          <p class="text-base font-bold tabular-nums text-sky-400">{m.directSets}</p>
        </div>
        <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-2.5">
          <p class="text-[10px] text-[var(--text-subtle)]">Indirect (0.5×)</p>
          <p class="text-base font-bold tabular-nums text-[var(--text-muted)]">{m.indirectSets}</p>
        </div>
        <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-2.5">
          <p class="text-[10px] text-[var(--text-subtle)]">Effective</p>
          <p class="text-base font-bold tabular-nums text-emerald-400">{m.effectiveSets}</p>
        </div>
      </div>

      {#if supportedRegions.length === 0}
        <p class="text-xs text-[var(--text-muted)] py-2">
          Logged exercises for {m.label} do not specify supported regional targeting. Sets remain unassigned rather than fabricated.
        </p>
      {:else}
        <div class="space-y-2.5 max-h-[45vh] overflow-y-auto pr-0.5">
          {#each supportedRegions as reg (reg.region)}
            {@const sharePct = m.directSets > 0 ? Math.round((reg.directSets / m.directSets) * 100) : 0}
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold {reg.directSets === 0 ? 'text-[var(--text-subtle)]' : ''}">{reg.label}</span>
                <span class="tabular-nums text-[var(--text-muted)]">
                  <strong class="text-sky-400">{reg.directSets}d</strong> ·
                  <strong class="text-emerald-400">{reg.effectiveSets}e</strong>
                  <span class="text-[11px] text-[var(--text-subtle)] ml-1">({sharePct}%)</span>
                </span>
              </div>
              <div class="h-2 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
                <div class="h-full rounded-full bg-sky-400 transition-[width] duration-300" style:width="{sharePct}%"></div>
              </div>
            </div>
          {/each}
          {#if unassignedDirect > 0}
            {@const unPct = Math.round((unassignedDirect / Math.max(1, m.directSets)) * 100)}
            <div class="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border)]/60 text-[var(--text-subtle)]">
              <span>Unassigned / general</span>
              <span class="tabular-nums">{unassignedDirect}d ({unPct}%)</span>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}

<!-- Filter Drawer -->
{#if filterOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Analytics Filters">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (filterOpen = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 pb-safe space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Analytics Filters</h2>
        <button type="button" onclick={() => (filterOpen = false)} class="h-8 w-8 rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div class="space-y-2">
        <button type="button" onclick={() => (musclePickerOpen = true)} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 flex items-center justify-between text-xs">
          <span>Muscle Groups</span>
          <span class="text-[var(--text-muted)]">{analyticsState.filter.muscles.length || 'All'}</span>
        </button>
        <button type="button" onclick={() => (exercisePickerOpen = true)} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 flex items-center justify-between text-xs">
          <span>Exercises</span>
          <span class="text-[var(--text-muted)]">{analyticsState.filter.exerciseIds.length || 'All'}</span>
        </button>
        <button type="button" onclick={() => (routinePickerOpen = true)} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 flex items-center justify-between text-xs">
          <span>Routines</span>
          <span class="text-[var(--text-muted)]">{analyticsState.filter.routineIds.length || 'All'}</span>
        </button>
        <button type="button" onclick={() => (blockPickerOpen = true)} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 flex items-center justify-between text-xs">
          <span>Specialization Blocks</span>
          <span class="text-[var(--text-muted)]">{analyticsState.filter.blockIds.length || 'All'}</span>
        </button>
        <div class="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={analyticsState.filter.dateFrom ?? ''}
            onchange={(e) => updateFilter({ dateFrom: e.currentTarget.value || null })}
            aria-label="Filter start date"
            class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs"
          />
          <input
            type="date"
            value={analyticsState.filter.dateTo ?? ''}
            onchange={(e) => updateFilter({ dateTo: e.currentTarget.value || null })}
            aria-label="Filter end date"
            class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs"
          />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button type="button" onclick={resetFilters} class="btn-secondary min-h-[44px] text-xs">Reset</button>
        <button type="button" onclick={() => (filterOpen = false)} class="btn-primary min-h-[44px] text-xs">Done</button>
      </div>
    </div>
  </div>
{/if}

<!-- Customize Layout Modal -->
{#if customizeOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Customize Analytics">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (customizeOpen = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 pb-safe max-h-[82vh] overflow-y-auto space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Customize Analytics</h2>
        <button type="button" onclick={() => (customizeOpen = false)} class="h-8 w-8 rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div class="space-y-2">
        {#each analyticsState.cards as card, idx (card.id)}
          <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2">
            <button type="button" onclick={() => void toggleCard(card.id)} class="flex items-center gap-2.5 flex-1 text-left cursor-pointer">
              <span class="h-5 w-5 rounded-md border flex items-center justify-center {card.visible ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border)]'}">
                {#if card.visible}<Icon name="check" size={12} />{/if}
              </span>
              <span class="text-xs font-semibold">{card.label}</span>
            </button>
            <div class="flex items-center gap-1">
              <button type="button" onclick={() => void moveCard(idx, -1)} disabled={idx === 0} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move up">
                <Icon name="arrow-up" size={13} />
              </button>
              <button type="button" onclick={() => void moveCard(idx, 1)} disabled={idx === analyticsState.cards.length - 1} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move down">
                <Icon name="arrow-down" size={13} />
              </button>
            </div>
          </div>
        {/each}
      </div>
      <button type="button" onclick={() => void analyticsState.restoreDefaultLayout()} class="btn-secondary w-full min-h-[42px] text-xs">
        Restore default layout
      </button>
    </div>
  </div>
{/if}

<!-- Notifications Drawer -->
{#if notifOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Weekly Report Notifications">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (notifOpen = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 pb-safe max-h-[82vh] overflow-y-auto space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Weekly Report Notifications</h2>
        <button type="button" onclick={() => (notifOpen = false)} class="h-8 w-8 rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <button
        type="button"
        onclick={() => void togglePushNotifications()}
        class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 flex items-center justify-between text-xs cursor-pointer"
      >
        <span>Optional push notifications</span>
        <span class="font-bold {analyticsState.pushEnabled ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}">
          {analyticsState.pushEnabled ? 'Enabled' : 'Off'}
        </span>
      </button>
      {#if analyticsState.notifications.length === 0}
        <p class="py-6 text-center text-xs text-[var(--text-muted)]">
          No weekly report notifications yet. Complete your final scheduled workout or finish a week to generate one.
        </p>
      {:else}
        <div class="space-y-2">
          {#each analyticsState.notifications as n (n.id)}
            <button
              type="button"
              onclick={() => {
                activeTab = 'weekly';
                selectedWeekStart = n.weekStart;
                notifOpen = false;
              }}
              class="w-full text-left rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-1 cursor-pointer hover:border-[var(--accent)]"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold">{n.title}</span>
                <span class="text-[10px] uppercase text-[var(--accent)]">{n.status}</span>
              </div>
              <p class="text-xs text-[var(--text-muted)]">{n.body}</p>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </div>
{/if}

<PickerSheet
  open={musclePickerOpen}
  title="Filter by Muscle Group"
  multiple
  values={analyticsState.filter.muscles}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onApply={(vals) => updateFilter({ muscles: vals as MuscleSlug[] })}
  onClose={() => (musclePickerOpen = false)}
/>

<PickerSheet
  open={exercisePickerOpen}
  title="Filter by Exercise"
  multiple
  searchable
  values={analyticsState.filter.exerciseIds}
  options={liftingState.allExercises.slice(0, 200).map((e) => ({ value: e.id, label: e.name, subtitle: e.primary_muscle }))}
  onApply={(vals) => updateFilter({ exerciseIds: vals })}
  onClose={() => (exercisePickerOpen = false)}
/>

<PickerSheet
  open={routinePickerOpen}
  title="Filter by Routine"
  multiple
  values={analyticsState.filter.routineIds}
  options={liftingState.routines.filter((r) => !r.deleted_at).map((r) => ({ value: r.id, label: r.name }))}
  onApply={(vals) => updateFilter({ routineIds: vals })}
  onClose={() => (routinePickerOpen = false)}
/>

<PickerSheet
  open={blockPickerOpen}
  title="Filter by Specialization Block"
  multiple
  values={analyticsState.filter.blockIds}
  options={analyticsState.activeBlock ? [{ value: analyticsState.activeBlock.id, label: `${analyticsState.activeBlock.targetMuscle} specialization (${analyticsState.activeBlock.blockWeeks}w)` }] : []}
  onApply={(vals) => updateFilter({ blockIds: vals })}
  onClose={() => (blockPickerOpen = false)}
/>
