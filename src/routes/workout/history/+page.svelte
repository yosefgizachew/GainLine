<script lang="ts">
import { MUSCLE_GROUPS, type MuscleSlug } from '#lib/exercises/index';
import {
  buildHistoryCards,
  computeHistoryHeaderStats,
  filterHistoryCards,
  groupHistoryByMonth,
  paginateHistory,
} from '#lib/lifting/history';
import { formatSetDisplay, summarizeExerciseSessions } from '#lib/lifting/pr';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { formatShortDate, kgToDisplay, todayIso } from '#lib/units/convert';
import { onMount } from 'svelte';
import { resolve } from '$app/paths';
import Icon from '../../../components/Icon.svelte';
import SectionCsvSheet from '../../../components/SectionCsvSheet.svelte';
import PickerSheet from '../../../components/ui/PickerSheet.svelte';
import SelectTrigger from '../../../components/ui/SelectTrigger.svelte';
import WorkoutSubNav from '../../../components/WorkoutSubNav.svelte';

let viewMode = $state<'sessions' | 'exercises'>('sessions');
let search = $state('');
let muscleFilter = $state<MuscleSlug | 'all'>('all');
let routineFilter = $state<string | 'all'>('all');
let exerciseFilter = $state<string | 'all'>('all');
let fromDate = $state('');
let toDate = $state('');
let showFilters = $state(false);
let musclePickerOpen = $state(false);
let routinePickerOpen = $state(false);
let exercisePickerOpen = $state(false);
let selectedExerciseId = $state<string>('');
let exerciseChartMetric = $state<'e1rm' | 'volume'>('e1rm');
let exerciseMetricPickerOpen = $state(false);
let showCalendar = $state(false);
  let selectedDay = $state<string | null>(null);
  let calMonth = $state(todayIso().slice(0, 7)); // YYYY-MM
  let pageCount = $state(1);
  let bulkSelectMode = $state(false);
  let bulkDeleteIds = $state<string[]>([]);
  let lastDeletedIds = $state<string[] | null>(null);
  let showTrash = $state(false);
  let csvOpen = $state(false);

  onMount(() => {
    void liftingState.ensureLoaded().then(() => {
      if (!selectedExerciseId && trainedExercises.length > 0) {
        selectedExerciseId = trainedExercises[0].id;
      }
    });
  });

  const progressChartMod = import('../../../components/charts/ExerciseProgressChart.svelte');

  const trainedExercises = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const s of liftingState.sets) {
      if (s.deleted_at || s.set_type === 'warm-up') continue;
      counts.set(s.exercise_id, (counts.get(s.exercise_id) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({
        id,
        name: liftingState.displayName(id),
        count,
      }));
  });

  const activeExerciseId = $derived(selectedExerciseId || trainedExercises[0]?.id || '');

  const exerciseSessions = $derived.by(() => {
    if (!activeExerciseId) return [];
    const exSets = liftingState.sets.filter((s) => s.exercise_id === activeExerciseId && !s.deleted_at);
    return [...summarizeExerciseSessions(exSets)].reverse();
  });

  const exerciseChartPoints = $derived(
    [...exerciseSessions]
      .reverse()
      .map((s) => {
        const [y, m, d] = s.dateIso.split('-').map(Number);
        return {
          date: new Date(Date.UTC(y, m - 1, d)),
          value:
            exerciseChartMetric === 'e1rm'
              ? Number(kgToDisplay(s.bestE1rmKg, appState.units).toFixed(1))
              : Math.round(kgToDisplay(s.sessionVolumeKg, appState.units)),
        };
      }),
  );

  const workoutById = $derived(new Map(liftingState.workouts.map((w) => [w.id, w])));

  const allCards = $derived(
    buildHistoryCards(
      liftingState.workouts,
      liftingState.workoutExercises,
      liftingState.sets,
      liftingState.exerciseById,
      liftingState.userExerciseNames,
    ),
  );

  const headerStats = $derived(computeHistoryHeaderStats(allCards));
  const filteredCards = $derived(
    filterHistoryCards(allCards, {
      search,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      muscle: muscleFilter,
      exerciseId: exerciseFilter,
      routineId: routineFilter,
      dayIso: selectedDay,
      userNames: liftingState.userExerciseNames,
    }),
  );

  const activeFilterCount = $derived(
    (muscleFilter !== 'all' ? 1 : 0) +
      (routineFilter !== 'all' ? 1 : 0) +
      (exerciseFilter !== 'all' ? 1 : 0) +
      (fromDate ? 1 : 0) +
      (toDate ? 1 : 0) +
      (selectedDay ? 1 : 0),
  );

  function resetHistoryFilters() {
    search = '';
    muscleFilter = 'all';
    routineFilter = 'all';
    exerciseFilter = 'all';
    fromDate = '';
    toDate = '';
    selectedDay = null;
  }
  const paged = $derived(paginateHistory(filteredCards, 20, pageCount));
  const monthGroups = $derived(groupHistoryByMonth(paged.visible));
  const workoutDatesSet = $derived(new Set(allCards.map((c) => c.dateIso)));

  const calDays = $derived.by(() => {
    const [y, m] = calMonth.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const blanks = Array.from({ length: firstDow }, () => null as string | null);
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const d = String(i + 1).padStart(2, '0');
      return `${calMonth}-${d}`;
    });
    return [...blanks, ...days];
  });

  function shiftCalMonth(delta: number) {
    const [y, m] = calMonth.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    calMonth = dt.toISOString().slice(0, 7);
  }

  async function deleteSelected() {
    if (bulkDeleteIds.length === 0) return;
    const ids = [...bulkDeleteIds];
    await liftingState.deleteWorkouts(ids);
    lastDeletedIds = ids;
    bulkDeleteIds = [];
    bulkSelectMode = false;
    setTimeout(() => {
      if (lastDeletedIds === ids) lastDeletedIds = null;
    }, 8000);
  }

  async function undoDelete() {
    if (!lastDeletedIds) return;
    await liftingState.restoreWorkouts(lastDeletedIds);
    lastDeletedIds = null;
    appState.toast('Restored workouts', 'success');
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">History</h1>
      <p class="text-xs text-[var(--text-muted)]">All workouts, PRs, calendar &amp; 30-day trash.</p>
    </div>
    <div class="flex items-center gap-1.5">
      <button type="button" onclick={() => (showCalendar = !showCalendar)} class="h-10 px-3 rounded-xl border text-xs font-semibold cursor-pointer {showCalendar ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}">
        Calendar
      </button>
      <button type="button" onclick={() => (csvOpen = true)} class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer">
        CSV
      </button>
    </div>
  </header>

  <WorkoutSubNav />

  {#if liftingState.loadError}
    <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-4 flex items-center justify-between text-xs">
      <span class="text-[var(--danger)]">{liftingState.loadError}</span>
      <button type="button" onclick={() => liftingState.retryLoad()} class="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] font-semibold cursor-pointer">Retry</button>
    </div>
  {:else if !liftingState.loaded}
    <div class="space-y-2.5">
      {#each [1, 2, 3] as n (n)}
        <div class="h-24 rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] animate-pulse"></div>
      {/each}
    </div>
  {:else}
    <!-- Header stats -->
    <section class="grid grid-cols-4 gap-2">
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 text-center">
        <p class="text-[10px] text-[var(--text-muted)]">This wk</p>
        <p class="text-base font-bold tabular-nums">{headerStats.workoutsThisWeek}</p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 text-center">
        <p class="text-[10px] text-[var(--text-muted)]">This mo</p>
        <p class="text-base font-bold tabular-nums">{headerStats.workoutsThisMonth}</p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 text-center">
        <p class="text-[10px] text-[var(--text-muted)]">Volume</p>
        <p class="text-sm font-bold tabular-nums">{Math.round(kgToDisplay(headerStats.totalVolumeKg, appState.units)).toLocaleString()} {appState.units}</p>
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 text-center">
        <p class="text-[10px] text-[var(--text-muted)]">Streak</p>
        <p class="text-base font-bold tabular-nums text-[var(--accent)]">{headerStats.currentStreakWeeks}w</p>
      </div>
    </section>

    {#if lastDeletedIds}
      <div class="flex items-center justify-between rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-4 py-2.5 text-xs">
        <span>Moved {lastDeletedIds.length} workout(s) to trash</span>
        <button type="button" onclick={undoDelete} class="font-bold text-[var(--warn)] underline cursor-pointer">Undo</button>
      </div>
    {/if}

    {#if showCalendar}
      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <div class="flex items-center justify-between">
          <button type="button" onclick={() => shiftCalMonth(-1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center cursor-pointer" aria-label="Previous month">
            <Icon name="chevron-left" size={14} />
          </button>
          <span class="text-xs font-bold">{calMonth}</span>
          <button type="button" onclick={() => shiftCalMonth(1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center cursor-pointer" aria-label="Next month">
            <Icon name="chevron-right" size={14} />
          </button>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-subtle)]">
          <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
          {#each calDays as d, i (i)}
            {#if !d}
              <span></span>
            {:else}
              {@const hasWorkout = workoutDatesSet.has(d)}
              {@const isPicked = selectedDay === d}
              <button
                type="button"
                onclick={() => (selectedDay = isPicked ? null : d)}
                class="h-8 rounded-lg flex flex-col items-center justify-center text-xs cursor-pointer {isPicked ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold' : hasWorkout ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold' : 'text-[var(--text-muted)]'}"
              >
                <span>{Number(d.slice(8))}</span>
                {#if hasWorkout && !isPicked}
                  <span class="h-1 w-1 rounded-full bg-[var(--accent)]"></span>
                {/if}
              </button>
            {/if}
          {/each}
        </div>
      </section>
    {/if}

    <!-- View mode switch: Sessions vs Exercise History -->
    <div class="grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1 gap-1">
      <button
        type="button"
        onclick={() => (viewMode = 'sessions')}
        class="min-h-[36px] rounded-xl text-xs font-semibold transition cursor-pointer {viewMode === 'sessions'
          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
          : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
      >
        Sessions ({filteredCards.length})
      </button>
      <button
        type="button"
        onclick={() => (viewMode = 'exercises')}
        class="min-h-[36px] rounded-xl text-xs font-semibold transition cursor-pointer {viewMode === 'exercises'
          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
          : 'text-[var(--text-muted)] hover:text-[var(--text)]'}"
      >
        Exercise History ({trainedExercises.length})
      </button>
    </div>

    {#if viewMode === 'exercises'}
      <section class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <SelectTrigger
            valueLabel={activeExerciseId ? liftingState.displayName(activeExerciseId) : 'Select exercise'}
            onclick={() => (exercisePickerOpen = true)}
          />
          <SelectTrigger
            valueLabel={exerciseChartMetric === 'e1rm' ? 'Estimated 1RM (Strength)' : 'Session Volume'}
            onclick={() => (exerciseMetricPickerOpen = true)}
          />
        </div>

        {#if !activeExerciseId || exerciseSessions.length === 0}
          <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center text-xs text-[var(--text-muted)]">
            No logged sets for this exercise yet.
          </div>
        {:else}
          <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold">{liftingState.displayName(activeExerciseId)}</p>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {exerciseChartMetric === 'e1rm'
                    ? 'Estimated 1RM (strength progression, not hypertrophy)'
                    : 'Total working-set volume per session'}
                </p>
              </div>
              <a
                href={resolve('/exercises/[slug]', { slug: activeExerciseId })}
                class="text-[11px] font-semibold text-[var(--accent)] hover:underline shrink-0"
              >
                Exercise page →
              </a>
            </div>
            {#await progressChartMod}
              <div class="h-48 rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
            {:then mod}
              <mod.default
                data={exerciseChartPoints}
                unit={exerciseChartMetric === 'e1rm' ? `Est. 1RM (${appState.units})` : `Volume (${appState.units})`}
              />
            {/await}
          </div>

          <div class="space-y-2.5">
            {#each exerciseSessions as sess, idx (sess.workoutId)}
              {@const prev = idx + 1 < exerciseSessions.length ? exerciseSessions[idx + 1] : null}
              {@const e1rmDeltaKg = prev ? Number((sess.bestE1rmKg - prev.bestE1rmKg).toFixed(1)) : null}
              {@const wMeta = workoutById.get(sess.workoutId)}
              <a
                href={resolve('/workout/history/[id]', { id: sess.workoutId })}
                class="block rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2 hover:border-[var(--border-strong)] transition"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-xs font-bold truncate">{wMeta?.name ?? 'Workout'}</p>
                    <p class="text-[11px] text-[var(--text-muted)]">{formatShortDate(sess.dateIso)}</p>
                  </div>
                  <div class="text-right shrink-0">
                    <p class="text-xs font-bold tabular-nums">
                      e1RM {kgToDisplay(sess.bestE1rmKg, appState.units).toFixed(1)} {appState.units}
                      {#if e1rmDeltaKg !== null && e1rmDeltaKg !== 0}
                        <span class="ml-1 {e1rmDeltaKg > 0 ? 'text-emerald-400' : 'text-[var(--warn)]'}">
                          ({e1rmDeltaKg > 0 ? '+' : ''}{kgToDisplay(e1rmDeltaKg, appState.units).toFixed(1)})
                        </span>
                      {/if}
                    </p>
                    <p class="text-[10px] text-[var(--text-subtle)] tabular-nums">
                      Vol {Math.round(kgToDisplay(sess.sessionVolumeKg, appState.units)).toLocaleString()} {appState.units}
                      {#if sess.prSetIds.size > 0} · <span class="text-[var(--accent)] font-bold">PR</span>{/if}
                    </p>
                  </div>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  {#each sess.sets as s (s.id)}
                    <span class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] tabular-nums text-[var(--text-muted)]">
                      {#if s.set_type === 'warm-up'}<strong class="text-amber-400 mr-1">W</strong>
                      {:else if s.set_type === 'drop'}<strong class="text-purple-400 mr-1">D</strong>
                      {:else if s.set_type === 'failure'}<strong class="text-rose-400 mr-1">F</strong>
                      {/if}
                      {formatSetDisplay(s.weight_kg, s.reps, appState.units, s.partial_reps, s.partial_type)}
                      {s.rir !== null ? ` · RIR ${s.rir}` : ''}
                    </span>
                  {/each}
                </div>
              </a>
            {/each}
          </div>
        {/if}
      </section>
    {:else}
    <!-- Search & Filters -->
    <div class="space-y-2">
      <div class="flex items-center gap-2">
        <input
          bind:value={search}
          placeholder="Search title or exercise..."
          class="flex-1 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <button
          type="button"
          onclick={() => (showFilters = !showFilters)}
          class="h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer {showFilters || activeFilterCount > 0
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          <Icon name="filter" size={14} />
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
      </div>

      {#if showFilters}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <SelectTrigger
              valueLabel={muscleFilter === 'all' ? 'All muscles' : (MUSCLE_GROUPS.find((m) => m.slug === muscleFilter)?.name ?? muscleFilter)}
              onclick={() => (musclePickerOpen = true)}
            />
            <SelectTrigger
              valueLabel={routineFilter === 'all' ? 'All routines' : (liftingState.routines.find((r) => r.id === routineFilter)?.name ?? 'Routine')}
              onclick={() => (routinePickerOpen = true)}
            />
            <SelectTrigger
              valueLabel={exerciseFilter === 'all' ? 'All exercises' : liftingState.displayName(exerciseFilter)}
              onclick={() => (exercisePickerOpen = true)}
            />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input
              type="date"
              bind:value={fromDate}
              aria-label="From date"
              class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs"
            />
            <input
              type="date"
              bind:value={toDate}
              aria-label="To date"
              class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs"
            />
          </div>
          {#if activeFilterCount > 0 || search}
            <button type="button" onclick={resetHistoryFilters} class="text-[11px] font-semibold text-[var(--accent)] underline cursor-pointer">
              Reset all filters
            </button>
          {/if}
        </div>
      {/if}
    </div>

    <div class="flex items-center justify-between text-xs px-1">
      <div class="flex items-center gap-2">
        {#if selectedDay}
          <button type="button" onclick={() => (selectedDay = null)} class="rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-2.5 py-0.5 font-semibold cursor-pointer">
            Day: {formatShortDate(selectedDay)} ×
          </button>
        {/if}
        {#if liftingState.trashedWorkouts.length > 0}
          <button type="button" onclick={() => (showTrash = !showTrash)} class="text-[var(--text-muted)] underline cursor-pointer">
            Trash ({liftingState.trashedWorkouts.length})
          </button>
        {/if}
      </div>
      {#if allCards.length > 0}
        <div class="flex items-center gap-2">
          {#if bulkSelectMode && bulkDeleteIds.length > 0}
            <button type="button" onclick={deleteSelected} class="font-bold text-[var(--danger)] cursor-pointer">
              Delete ({bulkDeleteIds.length})
            </button>
          {/if}
          <button type="button" onclick={() => { bulkSelectMode = !bulkSelectMode; bulkDeleteIds = []; }} class="font-semibold text-[var(--text-muted)] cursor-pointer">
            {bulkSelectMode ? 'Done' : 'Select'}
          </button>
        </div>
      {/if}
    </div>

    {#if showTrash && liftingState.trashedWorkouts.length > 0}
      <section class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--bg-card)] p-3.5 space-y-2">
        <p class="text-xs font-bold text-[var(--warn)]">30-Day Trash (tap Restore)</p>
        {#each liftingState.trashedWorkouts as tw (tw.id)}
          <div class="flex items-center justify-between text-xs py-1 border-t border-[var(--border)]/40">
            <span class="truncate">{tw.name} · {formatShortDate(tw.started_at.slice(0, 10))}</span>
            <button type="button" onclick={() => liftingState.restoreWorkouts([tw.id])} class="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-semibold cursor-pointer">
              Restore
            </button>
          </div>
        {/each}
      </section>
    {/if}

    <!-- Grouped reverse-chronological list -->
    {#if monthGroups.length === 0}
      <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center space-y-2">
        <p class="text-sm font-semibold">No workouts found</p>
        <p class="text-xs text-[var(--text-muted)]">Start a workout in Start or import your Hevy CSV via the CSV button above.</p>
      </div>
    {:else}
      <div class="space-y-4">
        {#each monthGroups as grp (grp.monthKey)}
          <section class="space-y-2">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">{grp.label}</h2>
            {#each grp.items as c (c.workout.id)}
              {@const checked = bulkDeleteIds.includes(c.workout.id)}
              <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 flex items-center gap-2.5">
                {#if bulkSelectMode}
                  <button
                    type="button"
                    onclick={() => (bulkDeleteIds = checked ? bulkDeleteIds.filter((x) => x !== c.workout.id) : [...bulkDeleteIds, c.workout.id])}
                    class="h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer {checked ? 'bg-[var(--danger)] border-[var(--danger)] text-white' : 'border-[var(--border)]'}"
                    aria-label="Select workout"
                  >
                    {#if checked}<Icon name="check" size={12} />{/if}
                  </button>
                {/if}
                <a href={resolve('/workout/history/[id]', { id: c.workout.id })} class="min-w-0 flex-1 space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-bold truncate">{c.workout.name}</p>
                    <div class="flex items-center gap-1.5 shrink-0">
                      {#if liftingState.getWorkoutSyncStatus(c.workout.id) !== 'Synced'}
                        {@const wSync = liftingState.getWorkoutSyncStatus(c.workout.id)}
                        <span
                          class="rounded-full px-2 py-0.5 text-[10px] font-semibold {wSync === 'Syncing'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            : wSync === 'Sync failed'
                              ? 'bg-rose-500/15 text-rose-400'
                              : 'bg-amber-500/15 text-amber-400'}"
                        >
                          {wSync}
                        </span>
                      {/if}
                      {#if c.prCount > 0}
                        <span class="rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-2 py-0.5 text-[10px] font-bold">
                          {c.prCount} PR{c.prCount > 1 ? 's' : ''}
                        </span>
                      {/if}
                    </div>
                  </div>
                  <p class="text-xs text-[var(--text-muted)] tabular-nums">
                    {formatShortDate(c.dateIso)}
                    {#if c.durationMin} · {c.durationMin}m{/if}
                    · {c.exerciseCount} ex · {c.setCount} sets
                    {#if c.partialRepsCount > 0} (+{c.partialRepsCount}p){/if}
                    · {Math.round(kgToDisplay(c.volumeKg, appState.units)).toLocaleString()} {appState.units}
                  </p>
                  {#if c.muscles.length > 0}
                    <div class="flex flex-wrap gap-1 pt-0.5">
                      {#each [...new Set(c.muscles)].slice(0, 4) as m (m)}
                        <span class="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] capitalize text-[var(--text-subtle)]">{m}</span>
                      {/each}
                    </div>
                  {/if}
                </a>
              </div>
            {/each}
          </section>
        {/each}
      </div>

      {#if paged.hasMore}
        <button
          type="button"
          onclick={() => (pageCount += 1)}
          class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
        >
          Load older workouts ({filteredCards.length - paged.visible.length} remaining)
        </button>
      {/if}
    {/if}
    {/if}
  {/if}
</div>

<PickerSheet
  open={musclePickerOpen}
  title="Filter by muscle"
  value={muscleFilter}
  options={[{ value: 'all', label: 'All muscles' }, ...MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))]}
  onSelect={(v) => (muscleFilter = v as MuscleSlug | 'all')}
  onClose={() => (musclePickerOpen = false)}
/>

<PickerSheet
  open={routinePickerOpen}
  title="Filter by routine"
  value={routineFilter}
  options={[{ value: 'all', label: 'All routines' }, ...liftingState.routines.filter((r) => !r.deleted_at).map((r) => ({ value: r.id, label: r.name }))]}
  onSelect={(v) => (routineFilter = v)}
  onClose={() => (routinePickerOpen = false)}
/>

<PickerSheet
  open={exercisePickerOpen}
  title={viewMode === 'exercises' ? 'Select exercise history' : 'Filter by exercise'}
  searchable
  value={viewMode === 'exercises' ? activeExerciseId : exerciseFilter}
  options={
    viewMode === 'exercises'
      ? trainedExercises.map((e) => ({ value: e.id, label: e.name, subtitle: `${e.count} sets` }))
      : [{ value: 'all', label: 'All exercises' }, ...trainedExercises.map((e) => ({ value: e.id, label: e.name }))]
  }
  onSelect={(v) => {
    if (viewMode === 'exercises') selectedExerciseId = v;
    else exerciseFilter = v;
  }}
  onClose={() => (exercisePickerOpen = false)}
/>

<PickerSheet
  open={exerciseMetricPickerOpen}
  title="Progression metric"
  value={exerciseChartMetric}
  options={[
    { value: 'e1rm', label: 'Estimated 1RM (Strength)', description: 'Estimated max strength over time (not hypertrophy)' },
    { value: 'volume', label: 'Session Volume', description: 'Total weight × full reps per session' },
  ]}
  onSelect={(v) => (exerciseChartMetric = v as 'e1rm' | 'volume')}
  onClose={() => (exerciseMetricPickerOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="workouts" onClose={() => (csvOpen = false)} />
