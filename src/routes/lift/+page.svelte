<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import {
    EQUIPMENT_LABELS,
    filterExercises,
    MUSCLE_GROUPS,
    type EquipmentSlug,
    type MuscleSlug,
    type SetType,
    type WorkoutSetRecord,
  } from '#lib/exercises/index';
  import { idbGet } from '#lib/db/idb';
  import { estimate1RmEpley, formatPartialHint, formatSetDisplay } from '#lib/lifting/pr';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import { DAY_NAMES, type SpecializationPlan } from '#lib/training/index';
  import { displayToKg, formatShortDate, kgToDisplay } from '#lib/units/convert';
  import ExerciseMediaPlayer from '../../components/ExerciseMediaPlayer.svelte';
  import Icon from '../../components/Icon.svelte';
  import MuscleMap from '../../components/MuscleMap.svelte';
  import SectionCsvSheet from '../../components/SectionCsvSheet.svelte';
  import SessionFeedbackSheet from '../../components/SessionFeedbackSheet.svelte';
  import WorkoutSubNav from '../../components/WorkoutSubNav.svelte';
  import NumberStepper from '../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../components/ui/PickerSheet.svelte';
  import RestTimerSheet from '../../components/ui/RestTimerSheet.svelte';
  import RirSheet from '../../components/ui/RirSheet.svelte';
  import SetTypeSheet from '../../components/ui/SetTypeSheet.svelte';
  import Switch from '../../components/ui/Switch.svelte';

  // Multi-add exercise picker state
  let showPicker = $state(false);
  let pickerMuscle = $state<MuscleSlug | 'all'>('all');
  let pickerEquipment = $state<EquipmentSlug | 'all'>('all');
  let pickerEqOpen = $state(false);
  let pickerSearch = $state('');
  let selectedIds = $state<string[]>([]);

  // Routine & guards
  let routineName = $state('');
  let showSaveRoutine = $state(false);
  let guardOpen = $state(false);
  let guardMode = $state<'empty' | 'unfinished'>('empty');
  let feedbackWorkoutId = $state<string | null>(null);
  let feedbackMuscles = $state<MuscleSlug[]>([]);

  // Set sheets & rest settings
  let setTypeTarget = $state<WorkoutSetRecord | null>(null);
  let rirTarget = $state<WorkoutSetRecord | null>(null);
  let restSheetOpen = $state(false);
  let restTargetExerciseId = $state<string | null>(null);
  let csvOpen = $state(false);

  // History delete / bulk delete / undo
  let bulkSelectMode = $state(false);
  let bulkDeleteIds = $state<string[]>([]);
  let confirmDeleteIds = $state<string[] | null>(null);
  let lastDeletedIds = $state<string[] | null>(null);

  // Drag reorder & inline demo state
  let draggingWeId = $state<string | null>(null);
  let expandedMediaWeIds = $state<string[]>([]);

  function toggleMediaWe(weId: string) {
    expandedMediaWeIds = expandedMediaWeIds.includes(weId)
      ? expandedMediaWeIds.filter((id) => id !== weId)
      : [...expandedMediaWeIds, weId];
  }

  let activeBlock = $state<{
    id: string;
    name: string;
    startedAt: string;
    plan: SpecializationPlan;
    routineIds: string[];
  } | null>(null);

  onMount(() => {
    void liftingState.ensureLoaded();
    void weeklyPlanState.ensureLoaded();
    void (async () => {
      const saved = await idbGet<{
        key: string;
        value: {
          activeBlockEntry?: {
            id: string;
            name: string;
            startedAt: string;
            plan: SpecializationPlan;
            routineIds: string[];
          } | null;
          activePlan?: SpecializationPlan | null;
        };
      }>('meta', 'training_engine_v1');
      if (saved?.value?.activeBlockEntry) {
        activeBlock = saved.value.activeBlockEntry;
      } else if (saved?.value?.activePlan) {
        activeBlock = {
          id: saved.value.activePlan.id,
          name: `${saved.value.activePlan.blockWeeks}-Week ${saved.value.activePlan.targetMuscle} Specialization`,
          startedAt: saved.value.activePlan.startDate ?? new Date().toISOString(),
          plan: saved.value.activePlan,
          routineIds: [],
        };
      }
    })();
  });

  const todayDow = $derived.by(() => {
    const d = new Date().getDay();
    return (d === 0 ? 7 : d) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  });

  const todayPlanDay = $derived(
    weeklyPlanState.currentPlan.days.find((d) => d.dayOfWeek === todayDow) ?? null,
  );

  const hasScheduledRoutine = $derived(
    weeklyPlanState.currentPlan.days.some((d) => d.slotType !== 'rest'),
  );

  const upcomingPlanDays = $derived.by(() => {
    const days = weeklyPlanState.currentPlan.days;
    const ordered = [];
    for (let offset = 1; offset <= 6; offset += 1) {
      const dow = (((todayDow - 1 + offset) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      const found = days.find((d) => d.dayOfWeek === dow);
      if (found) ordered.push(found);
    }
    return ordered.slice(0, 4);
  });

  const activeBlockToday = $derived.by(() => {
    if (!activeBlock) return null;
    const wk1 = activeBlock.plan.weeks[0];
    if (!wk1) return null;
    const totalSessions = activeBlock.plan.weeks.reduce((s, w) => s + w.sessions.length, 0);
    const done = liftingState.completedWorkouts.filter(
      (w) =>
        w.started_at.slice(0, 10) >= activeBlock!.startedAt.slice(0, 10) &&
        (w.name.toLowerCase().includes('spec ·') ||
          (activeBlock!.routineIds.length > 0 && w.routine_id && activeBlock!.routineIds.includes(w.routine_id))),
    ).length;
    const clampedDone = Math.min(totalSessions, done);
    const allSessions = activeBlock.plan.weeks.flatMap((w) =>
      w.sessions.map((s) => ({ weekNumber: w.weekNumber, label: s.label, exercises: s.exercises })),
    );
    const nextSession = allSessions[clampedDone] ?? null;
    const todaySlot = todayPlanDay?.slotType === 'block_session' ? todayPlanDay : null;
    return {
      block: activeBlock,
      done: clampedDone,
      total: totalSessions,
      todaySlot,
      nextSession,
    };
  });

  const activeExercisesInWorkout = $derived(
    liftingState.activeWorkout
      ? liftingState.workoutExercises
          .filter((we) => we.workout_id === liftingState.activeWorkout?.id && !we.deleted_at)
          .sort((a, b) => a.sort_order - b.sort_order)
      : [],
  );

  const pickerResults = $derived(
    filterExercises(liftingState.allExercises, {
      muscle: pickerMuscle,
      equipment: pickerEquipment,
      search: pickerSearch,
    }).slice(0, 40),
  );

  function togglePickId(id: string) {
    void getPlatform().haptics.impact('light');
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
  }

  function addByMuscleQuick() {
    if (pickerMuscle === 'all') return;
    const favs = liftingState.allExercises
      .filter((e) => e.primary_muscle === pickerMuscle && (liftingState.favoriteExerciseIds.includes(e.id) || e.is_featured))
      .slice(0, 3)
      .map((e) => e.id);
    const merged = [...selectedIds];
    for (const id of favs) if (!merged.includes(id)) merged.push(id);
    selectedIds = merged;
  }

  async function commitMultiAdd() {
    if (selectedIds.length === 0) return;
    if (!liftingState.activeWorkout) {
      await liftingState.startWorkout('Workout');
    }
    const wId = liftingState.activeWorkout?.id;
    if (wId) {
      for (const exId of selectedIds) {
        await liftingState.addExerciseToWorkout(wId, exId, 3);
      }
    }
    selectedIds = [];
    pickerSearch = '';
    showPicker = false;
  }

  function tryFinishWorkout() {
    if (!liftingState.activeWorkout) return;
    const wId = liftingState.activeWorkout.id;
    const allSets = liftingState.sets.filter((s) => s.workout_id === wId && !s.deleted_at);
    const completed = allSets.filter((s) => s.completed_at !== null);
    if (activeExercisesInWorkout.length === 0 || completed.length === 0) {
      guardMode = 'empty';
      guardOpen = true;
      return;
    }
    const unfinished = allSets.filter((s) => s.completed_at === null);
    if (unfinished.length > 0) {
      guardMode = 'unfinished';
      guardOpen = true;
      return;
    }
    const muscles = [...new Set(
      activeExercisesInWorkout
        .map((we) => liftingState.exerciseById.get(we.exercise_id)?.primary_muscle)
        .filter((m): m is MuscleSlug => Boolean(m)),
    )];
    void liftingState
      .finishWorkout(wId, false)
      .then(() => {
        if (muscles.length > 0) {
          feedbackWorkoutId = wId;
          feedbackMuscles = muscles;
        }
      })
      .catch((err) => {
        appState.toast(err instanceof Error ? err.message : 'Could not save workout.', 'error');
      });
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteIds || confirmDeleteIds.length === 0) return;
    const ids = [...confirmDeleteIds];
    confirmDeleteIds = null;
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
    appState.toast('Workout restored', 'success');
  }

  function handleDropReorder(targetWeId: string) {
    if (!draggingWeId || draggingWeId === targetWeId || !liftingState.activeWorkout) {
      draggingWeId = null;
      return;
    }
    const ids = activeExercisesInWorkout.map((we) => we.id);
    const from = ids.indexOf(draggingWeId);
    const to = ids.indexOf(targetWeId);
    if (from !== -1 && to !== -1) {
      ids.splice(from, 1);
      ids.splice(to, 0, draggingWeId);
      void liftingState.reorderWorkoutExercises(liftingState.activeWorkout.id, ids);
    }
    draggingWeId = null;
  }

  function formatTimer(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function setBadgeLabel(s: WorkoutSetRecord): { text: string; color: string } {
    if (s.set_type === 'warm-up') return { text: 'W', color: '#f59e0b' };
    if (s.set_type === 'drop') return { text: 'D', color: '#c084fc' };
    if (s.set_type === 'failure') return { text: 'F', color: '#f43f5e' };
    return { text: String(s.set_number), color: '#10b981' };
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Workout</h1>
      <p class="text-xs text-[var(--text-muted)]">Logger, routines, specialization blocks, history &amp; library.</p>
    </div>
    <button type="button" onclick={() => (csvOpen = true)} class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-muted)] cursor-pointer">CSV</button>
  </header>

  <WorkoutSubNav />

  <!-- Sticky mini rest timer when active -->
  {#if liftingState.restSecondsLeft > 0}
    <div class="sticky top-2 z-30 flex items-center justify-between rounded-2xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)]/95 backdrop-blur-md px-4 py-2 shadow-lg">
      <span class="text-xs font-semibold text-[var(--accent)]">
        Rest: <span class="text-sm font-bold tabular-nums">{formatTimer(liftingState.restSecondsLeft)}</span>
      </span>
      <div class="flex items-center gap-2">
        <button type="button" onclick={() => liftingState.adjustRestTimer(-15)} class="h-8 px-2 rounded-lg border border-[var(--border)] text-xs font-semibold cursor-pointer">-15s</button>
        <button type="button" onclick={() => liftingState.adjustRestTimer(15)} class="h-8 px-2 rounded-lg border border-[var(--border)] text-xs font-semibold cursor-pointer">+15s</button>
        <button type="button" onclick={() => liftingState.stopRestTimer()} class="h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer">Skip</button>
      </div>
    </div>
  {/if}

  {#if lastDeletedIds}
    <div class="flex items-center justify-between rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-4 py-2.5 text-xs">
      <span>Deleted {lastDeletedIds.length} workout(s)</span>
      <button type="button" onclick={undoDelete} class="font-bold text-[var(--warn)] underline cursor-pointer">Undo</button>
    </div>
  {/if}

  {#if liftingState.activeWorkout}
    <section class="space-y-4">
      <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
        <div class="min-w-0">
          <h2 class="text-base font-bold truncate">{liftingState.activeWorkout.name}</h2>
          <p class="text-[11px] text-[var(--text-muted)]">
            {liftingState.activeWorkout.completed_at ? 'Editing past workout' : 'Crash-safe active session'}
          </p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onclick={() => {
              restTargetExerciseId = null;
              restSheetOpen = true;
            }}
            class="h-9 px-2.5 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer"
          >
            Rest
          </button>
          <button type="button" onclick={() => (showSaveRoutine = !showSaveRoutine)} class="h-9 px-2.5 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Routine</button>
          <button type="button" onclick={tryFinishWorkout} class="h-9 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">Finish</button>
        </div>
      </div>

      {#if showSaveRoutine}
        <div class="flex gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3">
          <input bind:value={routineName} placeholder="Routine name (e.g. Push A)" class="flex-1 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />
          <button
            type="button"
            onclick={async () => {
              if (!liftingState.activeWorkout) return;
              await liftingState.saveRoutineFromWorkout(liftingState.activeWorkout.id, routineName);
              routineName = '';
              showSaveRoutine = false;
            }}
            class="px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>
      {/if}

      {#each activeExercisesInWorkout as we, weIdx (we.id)}
        {@const ex = liftingState.exerciseById.get(we.exercise_id)}
        {@const note = liftingState.exerciseNotes[we.exercise_id]}
        {@const nextTarget = liftingState.getNextTargetForExercise(we.exercise_id)}
        {@const prevExSets = liftingState.getPreviousSetsForExercise(we.exercise_id, liftingState.activeWorkout.id)}
        {@const weSets = liftingState.sets
          .filter((s) => s.workout_exercise_id === we.id && !s.deleted_at)
          .sort((a, b) => a.set_number - b.set_number)}
        <div
          role="listitem"
          draggable={true}
          ondragstart={() => {
            draggingWeId = we.id;
            void getPlatform().haptics.impact('medium');
          }}
          ondragover={(e) => e.preventDefault()}
          ondrop={() => handleDropReorder(we.id)}
          class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3 {draggingWeId === we.id ? 'opacity-60' : ''}"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-[var(--text-subtle)] cursor-grab select-none px-1" title="Drag to reorder">⋮⋮</span>
              {#if ex?.media?.[0]}
                <button
                  type="button"
                  onclick={() => toggleMediaWe(we.id)}
                  class="h-10 w-10 rounded-xl bg-zinc-100 border border-[var(--border)] overflow-hidden shrink-0 cursor-pointer"
                  aria-label="Toggle {ex.name} demonstration"
                  title="Show demonstration"
                >
                  <img
                    src={ex.media[0].posterUrl ?? ex.media[0].url}
                    alt=""
                    loading="lazy"
                    class="h-full w-full object-cover"
                  />
                </button>
              {/if}
              <div class="min-w-0">
                <a href={resolve('/exercises/[slug]', { slug: we.exercise_id })} class="text-sm font-bold text-[var(--accent)] hover:underline truncate block">
                  {ex?.name ?? we.exercise_id}
                </a>
                {#if nextTarget || prevExSets.length > 0}
                  <p class="text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                    {#if prevExSets[0]}
                      Prev: {formatSetDisplay(prevExSets[0].weight_kg, prevExSets[0].reps, appState.units, prevExSets[0].partial_reps, prevExSets[0].partial_type)}
                    {/if}
                    {#if nextTarget}
                      <span class="text-[var(--accent)] font-semibold">
                        {prevExSets[0] ? ' · ' : ''}Target: {kgToDisplay(nextTarget.nextWeightKg, appState.units).toFixed(1)} {appState.units} × {nextTarget.nextTargetReps}
                      </span>
                    {/if}
                  </p>
                {/if}
                {#if note}
                  <p class="text-[11px] text-[var(--text-muted)] truncate">Note: {note}</p>
                {/if}
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              {#if ex}
                <button
                  type="button"
                  onclick={() => toggleMediaWe(we.id)}
                  class="h-8 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer {expandedMediaWeIds.includes(we.id) ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-muted)]'}"
                  aria-label="Toggle demonstration"
                >
                  Demo
                </button>
              {/if}
              <button
                type="button"
                disabled={weIdx === 0}
                onclick={() => liftingState.activeWorkout && liftingState.moveWorkoutExercise(liftingState.activeWorkout.id, we.id, -1)}
                class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                aria-label="Move exercise up"
              >
                <Icon name="arrow-up" size={13} />
              </button>
              <button
                type="button"
                disabled={weIdx === activeExercisesInWorkout.length - 1}
                onclick={() => liftingState.activeWorkout && liftingState.moveWorkoutExercise(liftingState.activeWorkout.id, we.id, 1)}
                class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                aria-label="Move exercise down"
              >
                <Icon name="arrow-down" size={13} />
              </button>
              <button
                type="button"
                onclick={() => {
                  restTargetExerciseId = we.exercise_id;
                  restSheetOpen = true;
                }}
                class="h-8 px-2 rounded-lg border border-[var(--border)] text-[11px] text-[var(--text-muted)] cursor-pointer"
              >
                {liftingState.exerciseRestSeconds[we.exercise_id] ?? liftingState.defaultRestSeconds}s
              </button>
              <button
                type="button"
                onclick={() => liftingState.removeWorkoutExercise(we.id)}
                class="h-8 w-8 rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] inline-flex items-center justify-center cursor-pointer"
                aria-label="Remove exercise"
              >
                <Icon name="trash" size={13} />
              </button>
            </div>
          </div>

          {#if ex && expandedMediaWeIds.includes(we.id)}
            <ExerciseMediaPlayer exercise={ex} compact={true} />
          {/if}

          <div class="space-y-2">
            <div class="grid grid-cols-12 gap-1.5 text-[10px] font-semibold uppercase text-[var(--text-subtle)] px-1">
              <span class="col-span-2">Set</span>
              <span class="col-span-4 text-center">{appState.units}</span>
              <span class="col-span-3 text-center">Reps</span>
              <span class="col-span-2 text-center">RIR</span>
              <span class="col-span-1 text-right">✓</span>
            </div>
            {#each weSets as s, sIdx (s.id)}
              {@const badge = setBadgeLabel(s)}
              {@const prev = prevExSets[sIdx] ?? prevExSets[prevExSets.length - 1]}
              {@const partialHint = prev ? formatPartialHint(prev.reps, prev.partial_reps, prev.partial_type) : null}
              {@const e1rm = estimate1RmEpley(s.weight_kg, s.reps)}
              <div class="space-y-1.5">
                {#if partialHint}
                  <p class="px-1 text-[10px] text-[var(--text-subtle)] tabular-nums">{partialHint}</p>
                {/if}
                <div class="grid grid-cols-12 gap-1.5 items-center">
                  <div class="col-span-2">
                    <button
                      type="button"
                      onclick={() => (setTypeTarget = s)}
                      class="h-10 w-10 rounded-xl border border-[var(--border)] text-xs font-bold inline-flex items-center justify-center cursor-pointer active:scale-95 transition"
                      style:background="{badge.color}20"
                      style:color={badge.color}
                      aria-label="Set {s.set_number} type"
                    >
                      {badge.text}
                    </button>
                  </div>
                  <div class="col-span-4">
                    <NumberStepper
                      decimal={true}
                      step={appState.units === 'lb' ? 5 : 2.5}
                      value={Number(kgToDisplay(s.weight_kg, appState.units).toFixed(1))}
                      onchange={(val) =>
                        liftingState.updateSet(s.id, {
                          weight_kg: displayToKg(val, appState.units),
                        })}
                      ariaLabel="Weight"
                    />
                  </div>
                  <div class="col-span-3">
                    <NumberStepper
                      step={1}
                      value={s.reps}
                      onchange={(val) => liftingState.updateSet(s.id, { reps: Math.round(val) })}
                      ariaLabel="Reps"
                    />
                  </div>
                  <div class="col-span-2">
                    <button
                      type="button"
                      onclick={() => (rirTarget = s)}
                      class="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold tabular-nums cursor-pointer"
                    >
                      {s.rir ?? (s.partial_reps && s.partial_reps > 0 ? 0 : 2)}
                    </button>
                  </div>
                  <div class="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onclick={() => liftingState.toggleSetComplete(s.id)}
                      title="e1RM ~{kgToDisplay(e1rm, appState.units).toFixed(1)} {appState.units}"
                      class="h-10 w-9 inline-flex items-center justify-center rounded-xl border transition cursor-pointer {s.completed_at
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                      aria-label="Complete set"
                    >
                      <Icon name="check" size={15} />
                    </button>
                  </div>
                </div>
                {#if liftingState.shouldTrackPartials(we.exercise_id)}
                  <div class="flex items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-muted)]">
                    <span class="tabular-nums">
                      {kgToDisplay(s.weight_kg, appState.units).toFixed(1)} {appState.units} × {s.reps}{s.partial_reps && s.partial_reps > 0 ? ` + ${s.partial_reps}p` : ''}
                    </span>
                    <div class="flex items-center gap-1.5">
                      <span class="text-[10px]">+ partials</span>
                      <input
                        type="text"
                        inputmode="numeric"
                        value={s.partial_reps ?? ''}
                        placeholder="0"
                        onchange={(e) => {
                          const p = Math.max(0, Math.round(Number(e.currentTarget.value) || 0));
                          void liftingState.updateSet(s.id, {
                            partial_reps: p > 0 ? p : null,
                            rir: p > 0 && s.rir === null ? 0 : s.rir,
                          });
                        }}
                        class="w-12 h-7 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-center text-xs tabular-nums outline-none focus:border-[var(--accent)]"
                        aria-label="Partial reps"
                      />
                    </div>
                  </div>
                {/if}

                <!-- Inline rest timer right under the completed set -->
                {#if liftingState.restForSetId === s.id && liftingState.restSecondsLeft > 0}
                  {@const pct = Math.min(100, (liftingState.restSecondsLeft / Math.max(1, liftingState.restTotalSeconds)) * 100)}
                  <div class="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 space-y-1.5">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-semibold text-[var(--accent)] tabular-nums">Rest {formatTimer(liftingState.restSecondsLeft)}</span>
                      <div class="flex items-center gap-1.5">
                        <button type="button" onclick={() => liftingState.adjustRestTimer(-15)} class="px-2 py-0.5 rounded bg-[var(--bg-card)] text-[11px] font-semibold cursor-pointer">-15s</button>
                        <button type="button" onclick={() => liftingState.adjustRestTimer(15)} class="px-2 py-0.5 rounded bg-[var(--bg-card)] text-[11px] font-semibold cursor-pointer">+15s</button>
                        <button type="button" onclick={() => liftingState.stopRestTimer()} class="px-2 py-0.5 rounded bg-[var(--bg-card)] text-[11px] font-semibold cursor-pointer">Skip</button>
                      </div>
                    </div>
                    <div class="h-1.5 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
                      <div class="h-full bg-[var(--accent)] transition-all duration-200" style:width="{pct}%"></div>
                    </div>
                  </div>
                {/if}
              </div>
            {/each}
          </div>

          <button
            type="button"
            onclick={() => liftingState.addSet(we.id)}
            class="w-full min-h-[38px] rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
          >
            + Add set
          </button>
        </div>
      {/each}

      <button
        type="button"
        onclick={() => (showPicker = true)}
        class="w-full min-h-[48px] rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-sm cursor-pointer"
      >
        + Add exercises
      </button>
    </section>
  {:else}
    <!-- Daily Training Entry Point -->
    <section class="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 space-y-3">
      {#if activeBlockToday}
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
              Active Specialization
            </span>
            <h2 class="text-base font-bold mt-1 truncate">{activeBlockToday.block.name}</h2>
            <p class="text-xs text-[var(--text-muted)]">
              {activeBlockToday.done}/{activeBlockToday.total} sessions completed
            </p>
          </div>
          <a href={resolve('/training')} class="btn-secondary px-3 py-1.5 text-xs shrink-0">Block</a>
        </div>

        {#if activeBlockToday.todaySlot}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase text-[var(--text-subtle)]">Today · {DAY_NAMES[todayDow - 1]}</p>
              <p class="text-sm font-bold truncate">{activeBlockToday.todaySlot.label}</p>
            </div>
            <button
              type="button"
              onclick={() => liftingState.startWorkout(activeBlockToday.todaySlot!.label, activeBlockToday.todaySlot!.routineId)}
              class="btn-primary h-10 px-4 text-xs shrink-0"
            >
              Start Workout
            </button>
          </div>
        {:else if activeBlockToday.nextSession}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase text-[var(--text-subtle)]">
                {todayPlanDay?.slotType === 'rest' ? `Today (${DAY_NAMES[todayDow - 1]}) · Rest Day · Next Session` : 'Next Block Session'}
              </p>
              <p class="text-sm font-bold truncate">
                W{activeBlockToday.nextSession.weekNumber} · {activeBlockToday.nextSession.label}
              </p>
              <p class="text-[11px] text-[var(--text-muted)]">{activeBlockToday.nextSession.exercises.length} exercises</p>
            </div>
            <button
              type="button"
              onclick={() => liftingState.startWorkout(`${activeBlockToday.block.plan.targetMuscle.toUpperCase()} Spec · ${activeBlockToday.nextSession!.label}`)}
              class="btn-primary h-10 px-4 text-xs shrink-0"
            >
              Start
            </button>
          </div>
        {/if}

        <div class="grid grid-cols-4 gap-1.5 text-[11px]">
          {#each upcomingPlanDays as up (up.dayOfWeek)}
            <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5">
              <p class="font-bold text-[var(--text-subtle)]">{DAY_NAMES[up.dayOfWeek - 1]}</p>
              <p class="truncate {up.slotType === 'rest' ? 'text-[var(--text-muted)]' : 'font-semibold'}">
                {up.slotType === 'rest' ? 'Rest' : up.label}
              </p>
            </div>
          {/each}
        </div>

      {:else if hasScheduledRoutine}
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold">Today · {DAY_NAMES[todayDow - 1]}</h2>
            <p class="text-xs text-[var(--text-muted)]">From your fixed weekday routine schedule</p>
          </div>
          <a href={resolve('/workout/routines')} class="btn-secondary px-3 py-1.5 text-xs shrink-0">Edit Schedule</a>
        </div>

        {#if todayPlanDay && todayPlanDay.slotType !== 'rest'}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-bold truncate">{todayPlanDay.label}</p>
              <p class="text-[11px] text-[var(--text-muted)]">Scheduled for {DAY_NAMES[todayDow - 1]}</p>
            </div>
            <button
              type="button"
              onclick={() => liftingState.startWorkout(todayPlanDay.label, todayPlanDay.routineId)}
              class="btn-primary h-10 px-4 text-xs shrink-0"
            >
              Start Workout
            </button>
          </div>
        {:else}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
            <p class="text-sm font-bold">Rest Day</p>
            <p class="text-xs text-[var(--text-muted)]">Recovery day on your schedule. You can still log an empty or saved routine below.</p>
          </div>
        {/if}

        <div class="grid grid-cols-4 gap-1.5 text-[11px]">
          {#each upcomingPlanDays as up (up.dayOfWeek)}
            <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5">
              <p class="font-bold text-[var(--text-subtle)]">{DAY_NAMES[up.dayOfWeek - 1]}</p>
              <p class="truncate {up.slotType === 'rest' ? 'text-[var(--text-muted)]' : 'font-semibold'}">
                {up.slotType === 'rest' ? 'Rest' : up.label}
              </p>
            </div>
          {/each}
        </div>

      {:else}
        <div class="space-y-2">
          <h2 class="text-base font-bold">Ready to train</h2>
          <p class="text-xs text-[var(--text-muted)]">
            No active routine schedule or specialization block yet. Build a manual routine with fixed weekdays or launch a specialization block.
          </p>
          <div class="grid grid-cols-2 gap-2 pt-1">
            <a href={resolve('/workout/routines')} class="btn-secondary min-h-[42px] text-xs">Create Routine</a>
            <a href={resolve('/training')} class="btn-outline min-h-[42px] text-xs">Specialization</a>
          </div>
        </div>
      {/if}
    </section>

    <div class="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onclick={() => liftingState.startWorkout('Workout')}
        class="min-h-[52px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm active:scale-[0.98] transition cursor-pointer"
      >
        + Empty workout
      </button>
      <button
        type="button"
        onclick={() => liftingState.copyLastWorkout()}
        disabled={liftingState.completedWorkouts.length === 0}
        class="min-h-[52px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold disabled:opacity-40 cursor-pointer"
      >
        Copy last workout
      </button>
    </div>

    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold">Weekly hard sets</h2>
        <span class="text-[11px] text-[var(--text-subtle)]">Primary = 1 · Secondary = 0.5</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        {#each MUSCLE_GROUPS.slice(0, 10) as mg (mg.slug)}
          {@const setsCount = liftingState.weeklyHardSets[mg.slug] ?? 0}
          <div class="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
            <span class="text-[var(--text-muted)]">{mg.name}</span>
            <span class="font-bold tabular-nums {setsCount >= 10 ? 'text-[var(--accent)]' : 'text-[var(--text)]'}">{setsCount}</span>
          </div>
        {/each}
      </div>
    </section>

    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
      <div class="px-4 py-3 border-b border-[var(--border)]/70 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <h2 class="text-sm font-semibold">Recent workouts</h2>
          {#if liftingState.completedWorkouts.length > 0}
            {@const overallStatus = liftingState.syncStatus}
            <span
              class="rounded-full px-2 py-0.5 text-[10px] font-semibold {overallStatus === 'Synced'
                ? 'bg-emerald-500/15 text-emerald-400'
                : overallStatus === 'Syncing'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : overallStatus === 'Sync failed'
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'bg-amber-500/15 text-amber-400'}"
            >
              {overallStatus}
            </span>
            {#if overallStatus === 'Sync failed' || overallStatus === 'Saved locally'}
              <button
                type="button"
                onclick={() => void liftingState.syncNow()}
                class="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Retry
              </button>
            {/if}
          {/if}
        </div>
        {#if liftingState.completedWorkouts.length > 0}
          <div class="flex items-center gap-2">
            {#if bulkSelectMode && bulkDeleteIds.length > 0}
              <button
                type="button"
                onclick={() => (confirmDeleteIds = [...bulkDeleteIds])}
                class="text-xs font-bold text-[var(--danger)] cursor-pointer"
              >
                Delete ({bulkDeleteIds.length})
              </button>
            {/if}
            <button
              type="button"
              onclick={() => {
                bulkSelectMode = !bulkSelectMode;
                bulkDeleteIds = [];
              }}
              class="text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
            >
              {bulkSelectMode ? 'Done' : 'Select'}
            </button>
          </div>
        {/if}
      </div>
      {#if liftingState.completedWorkouts.length === 0}
        <p class="p-6 text-sm text-center text-[var(--text-muted)]">No workouts logged yet.</p>
      {:else}
        <ul class="divide-y divide-[var(--border)]/50">
          {#each liftingState.completedWorkouts.slice(0, 20) as w (w.id)}
            {@const count = liftingState.sets.filter((s) => s.workout_id === w.id && !s.deleted_at).length}
            {@const checked = bulkDeleteIds.includes(w.id)}
            <li class="flex items-center justify-between px-4 py-3 gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                {#if bulkSelectMode}
                  <button
                    type="button"
                    onclick={() => (bulkDeleteIds = checked ? bulkDeleteIds.filter((x) => x !== w.id) : [...bulkDeleteIds, w.id])}
                    class="h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer {checked ? 'bg-[var(--danger)] border-[var(--danger)] text-white' : 'border-[var(--border)]'}"
                    aria-label="Select workout"
                  >
                    {#if checked}<Icon name="check" size={12} />{/if}
                  </button>
                {/if}
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{w.name}</p>
                  <p class="text-xs text-[var(--text-muted)]">{formatShortDate(w.started_at.slice(0, 10))} · {count} sets</p>
                </div>
              </div>
              {#if !bulkSelectMode}
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick={() => (liftingState.activeWorkoutId = w.id)} class="h-8 px-3 rounded-lg border border-[var(--border)] text-xs font-medium cursor-pointer">Edit</button>
                  <button
                    type="button"
                    onclick={() => (confirmDeleteIds = [w.id])}
                    class="h-8 w-8 rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] inline-flex items-center justify-center cursor-pointer"
                    aria-label="Delete workout"
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
</div>

<!-- Empty / Unfinished Workout Guard Sheet -->
{#if guardOpen && liftingState.activeWorkout}
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
    <div class="w-full max-w-md rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-7 pb-safe space-y-3">
      <h2 class="text-base font-bold">{guardMode === 'empty' ? 'Empty workout' : 'Unfinished sets'}</h2>
      <p class="text-xs text-[var(--text-muted)]">
        {guardMode === 'empty'
          ? 'No completed sets yet. Discard this workout or keep going?'
          : 'Some sets are not marked complete.'}
      </p>
      {#if guardMode === 'unfinished'}
        <button
          type="button"
          onclick={() => {
            guardOpen = false;
            liftingState.activeWorkout &&
              void liftingState
                .finishWorkout(liftingState.activeWorkout.id, true)
                .catch((err) =>
                  appState.toast(err instanceof Error ? err.message : 'Could not save workout.', 'error'),
                );
          }}
          class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer"
        >
          Finish and remove unfinished sets
        </button>
      {/if}
      <button
        type="button"
        onclick={() => (guardOpen = false)}
        class="w-full min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold cursor-pointer"
      >
        Keep working out
      </button>
      <button
        type="button"
        onclick={() => {
          const id = liftingState.activeWorkout?.id;
          guardOpen = false;
          if (id) {
            void liftingState
              .deleteWorkouts([id])
              .catch((err) =>
                appState.toast(err instanceof Error ? err.message : 'Could not delete workout.', 'error'),
              );
          }
        }}
        class="w-full min-h-[46px] rounded-2xl bg-[var(--danger)]/15 border border-[var(--danger)]/40 text-[var(--danger)] text-sm font-bold cursor-pointer"
      >
        Discard workout
      </button>
    </div>
  </div>
{/if}

<!-- Confirm Delete Saved Workout Sheet -->
{#if confirmDeleteIds}
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
    <div class="w-full max-w-md rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-7 pb-safe space-y-3">
      <h2 class="text-base font-bold">Delete {confirmDeleteIds.length} workout(s)?</h2>
      <p class="text-xs text-[var(--text-muted)]">You can undo right after deleting. PRs and weekly sets update automatically.</p>
      <button type="button" onclick={handleConfirmDelete} class="w-full min-h-[46px] rounded-2xl bg-[var(--danger)] text-white font-bold text-sm cursor-pointer">Delete</button>
      <button type="button" onclick={() => (confirmDeleteIds = null)} class="w-full min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold cursor-pointer">Cancel</button>
    </div>
  </div>
{/if}

<SetTypeSheet
  open={Boolean(setTypeTarget)}
  setNumber={setTypeTarget?.set_number ?? 1}
  value={(setTypeTarget?.set_type ?? 'working') as SetType}
  onSelect={(t) => setTypeTarget && liftingState.updateSet(setTypeTarget.id, { set_type: t })}
  onRemove={() => setTypeTarget && liftingState.deleteSet(setTypeTarget.id)}
  onClose={() => (setTypeTarget = null)}
/>

<RirSheet
  open={Boolean(rirTarget)}
  value={rirTarget?.rir ?? 2}
  onSelect={(rir) => rirTarget && liftingState.updateSet(rirTarget.id, { rir })}
  onClose={() => (rirTarget = null)}
/>

<RestTimerSheet
  open={restSheetOpen}
  seconds={restTargetExerciseId ? (liftingState.exerciseRestSeconds[restTargetExerciseId] ?? liftingState.defaultRestSeconds) : liftingState.restSecondsLeft}
  onStart={(s) => {
    if (restTargetExerciseId) void liftingState.setExerciseRest(restTargetExerciseId, s);
    else liftingState.startRestTimer(s);
  }}
  onClose={() => (restSheetOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="workouts" onClose={() => (csvOpen = false)} />

<PickerSheet
  open={pickerEqOpen}
  title="Filter Equipment"
  value={pickerEquipment}
  options={[
    { value: 'all', label: 'All equipment' },
    ...(Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]).map((eq) => ({ value: eq, label: EQUIPMENT_LABELS[eq] })),
  ]}
  onSelect={(v) => (pickerEquipment = v as EquipmentSlug | 'all')}
  onClose={() => (pickerEqOpen = false)}
/>

<!-- Multi-Add Exercise Picker Sheet -->
{#if showPicker}
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs">
    <div class="w-full max-w-lg rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-5 pb-safe h-[88vh] flex flex-col gap-2.5">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Add exercises</h2>
        <button type="button" onclick={() => (showPicker = false)} class="text-xs font-semibold text-[var(--text-muted)] cursor-pointer">Close</button>
      </div>

      <!-- Muscle-group chips -->
      <div class="flex gap-1.5 overflow-x-auto pb-1 shrink-0">
        <button
          type="button"
          onclick={() => (pickerMuscle = 'all')}
          class="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer {pickerMuscle === 'all' ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          All
        </button>
        {#each MUSCLE_GROUPS as mg (mg.slug)}
          <button
            type="button"
            onclick={() => (pickerMuscle = mg.slug)}
            class="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer {pickerMuscle === mg.slug ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]' : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
          >
            {mg.name}
          </button>
        {/each}
      </div>

      <div class="flex gap-2 shrink-0">
        <input bind:value={pickerSearch} placeholder="Search name, alias..." class="flex-1 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm outline-none focus:border-[var(--accent)]" />
        <button type="button" onclick={() => (pickerEqOpen = true)} class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold shrink-0 cursor-pointer">
          {pickerEquipment === 'all' ? 'Gear' : EQUIPMENT_LABELS[pickerEquipment]}
        </button>
      </div>

      {#if pickerMuscle !== 'all'}
        <button
          type="button"
          onclick={addByMuscleQuick}
          class="w-full min-h-[36px] rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold shrink-0 cursor-pointer"
        >
          + Pre-select top {pickerMuscle} exercises
        </button>
      {/if}

      <div class="flex-1 overflow-y-auto space-y-1.5">
        {#each pickerResults as ex (ex.id)}
          {@const orderIdx = selectedIds.indexOf(ex.id)}
          {@const isSelected = orderIdx !== -1}
          <button
            type="button"
            onclick={() => togglePickId(ex.id)}
            class="w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left cursor-pointer {isSelected
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)]'}"
          >
            <div class="flex items-center gap-2.5 min-w-0 pr-2">
              {#if ex.media?.[0]}
                <img
                  src={ex.media[0].posterUrl ?? ex.media[0].url}
                  alt=""
                  loading="lazy"
                  class="h-10 w-10 rounded-lg bg-zinc-100 object-cover shrink-0 border border-[var(--border)]"
                />
              {:else}
                <div class="h-10 w-10 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center shrink-0">
                  <MuscleMap primary={ex.primary_muscle} size={32} />
                </div>
              {/if}
              <div class="min-w-0">
                <p class="text-sm font-semibold truncate">{ex.name}</p>
                <p class="text-[11px] text-[var(--text-muted)]">{ex.primary_muscle} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}</p>
              </div>
            </div>
            <span class="h-7 w-7 rounded-full inline-flex items-center justify-center text-xs font-bold shrink-0 {isSelected ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'border border-[var(--border)] text-[var(--text-subtle)]'}">
              {isSelected ? orderIdx + 1 : '+'}
            </span>
          </button>
        {/each}
      </div>

      <div class="pt-2 border-t border-[var(--border)] shrink-0 space-y-2">
        <Switch checked={liftingState.autoStartRest} label="Auto-start rest timer on set check" onchange={(v) => liftingState.setAutoStartRest(v)} />
        <button
          type="button"
          onclick={commitMultiAdd}
          disabled={selectedIds.length === 0}
          class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm disabled:opacity-40 cursor-pointer"
        >
          Add {selectedIds.length} {selectedIds.length === 1 ? 'exercise' : 'exercises'}
        </button>
      </div>
    </div>
  </div>
{/if}

<SessionFeedbackSheet
  open={feedbackWorkoutId !== null}
  muscles={feedbackMuscles}
  onSubmit={async (items) => {
    if (feedbackWorkoutId) {
      await liftingState.addSessionFeedback(feedbackWorkoutId, items);
    }
    feedbackWorkoutId = null;
  }}
  onSkip={() => (feedbackWorkoutId = null)}
/>
