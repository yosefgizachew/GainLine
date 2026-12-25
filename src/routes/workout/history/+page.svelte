<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { MUSCLE_GROUPS, type MuscleSlug } from '#lib/exercises/index';
  import {
    buildHistoryCards,
    computeHistoryHeaderStats,
    filterHistoryCards,
    groupHistoryByMonth,
    paginateHistory,
  } from '#lib/lifting/history';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { formatShortDate, kgToDisplay, todayIso } from '#lib/units/convert';
  import Icon from '../../../components/Icon.svelte';
  import SectionCsvSheet from '../../../components/SectionCsvSheet.svelte';
  import WorkoutSubNav from '../../../components/WorkoutSubNav.svelte';
  import PickerSheet from '../../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../../components/ui/SelectTrigger.svelte';

  let search = $state('');
  let muscleFilter = $state<MuscleSlug | 'all'>('all');
  let musclePickerOpen = $state(false);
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
    void liftingState.ensureLoaded();
  });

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
      muscle: muscleFilter,
      dayIso: selectedDay,
      userNames: liftingState.userExerciseNames,
    }),
  );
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

    <!-- Search & Filter -->
    <div class="flex items-center gap-2">
      <input
        bind:value={search}
        placeholder="Search title or exercise..."
        class="flex-1 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      <div class="w-32 shrink-0">
        <SelectTrigger
          valueLabel={muscleFilter === 'all' ? 'All muscles' : (MUSCLE_GROUPS.find((m) => m.slug === muscleFilter)?.name ?? muscleFilter)}
          onclick={() => (musclePickerOpen = true)}
        />
      </div>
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
                    {#if c.prCount > 0}
                      <span class="rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-2 py-0.5 text-[10px] font-bold shrink-0">
                        {c.prCount} PR{c.prCount > 1 ? 's' : ''}
                      </span>
                    {/if}
                  </div>
                  <p class="text-xs text-[var(--text-muted)] tabular-nums">
                    {formatShortDate(c.dateIso)}
                    {#if c.durationMin} · {c.durationMin}m{/if}
                    · {c.exerciseCount} ex · {c.setCount} sets · {Math.round(kgToDisplay(c.volumeKg, appState.units)).toLocaleString()} {appState.units}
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
</div>

<PickerSheet
  open={musclePickerOpen}
  title="Filter by muscle"
  value={muscleFilter}
  options={[{ value: 'all', label: 'All muscles' }, ...MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))]}
  onSelect={(v) => (muscleFilter = v as MuscleSlug | 'all')}
  onClose={() => (musclePickerOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="workouts" onClose={() => (csvOpen = false)} />
