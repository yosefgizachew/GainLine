<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import {
    EQUIPMENT_LABELS,
    filterExercises,
    MUSCLE_GROUPS,
    type SetType,
    type WorkoutSetRecord,
  } from '#lib/exercises/index';
  import { estimate1RmEpley } from '#lib/lifting/pr';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { displayToKg, formatShortDate, kgToDisplay } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';
  import SectionCsvSheet from '../../components/SectionCsvSheet.svelte';
  import NumberStepper from '../../components/ui/NumberStepper.svelte';
  import RestTimerSheet from '../../components/ui/RestTimerSheet.svelte';
  import RirSheet from '../../components/ui/RirSheet.svelte';
  import SetTypeSheet from '../../components/ui/SetTypeSheet.svelte';

  let showPicker = $state(false);
  let pickerSearch = $state('');
  let routineName = $state('');
  let showSaveRoutine = $state(false);

  let setTypeTarget = $state<WorkoutSetRecord | null>(null);
  let rirTarget = $state<WorkoutSetRecord | null>(null);
  let restSheetOpen = $state(false);
  let csvOpen = $state(false);

  onMount(() => {
    void liftingState.ensureLoaded();
  });

  const activeExercisesInWorkout = $derived(
    liftingState.activeWorkout
      ? liftingState.workoutExercises
          .filter((we) => we.workout_id === liftingState.activeWorkout?.id && !we.deleted_at)
          .sort((a, b) => a.sort_order - b.sort_order)
      : [],
  );

  const pickerResults = $derived(
    filterExercises(liftingState.allExercises, { search: pickerSearch }).slice(0, 30),
  );

  async function pickExercise(id: string) {
    if (!liftingState.activeWorkout) {
      await liftingState.startWorkout('Workout');
    }
    if (liftingState.activeWorkout) {
      await liftingState.addExerciseToWorkout(liftingState.activeWorkout.id, id, 3);
    }
    showPicker = false;
    pickerSearch = '';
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

<div class="space-y-5">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Lift</h1>
      <p class="text-xs text-[var(--text-muted)]">Workout logger, routines, PRs, and weekly volume.</p>
    </div>
    <div class="flex items-center gap-1.5">
      <a
        href={resolve('/training')}
        class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)]"
      >
        Engine
      </a>
      <a
        href={resolve('/cardio')}
        class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold hover:bg-[var(--bg-hover)]"
      >
        Cardio
      </a>
      <a
        href={resolve('/exercises')}
        class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold hover:bg-[var(--bg-hover)]"
      >
        Library
      </a>
      <button
        type="button"
        onclick={() => (csvOpen = true)}
        class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
      >
        CSV
      </button>
    </div>
  </header>

  <button
    type="button"
    onclick={() => (restSheetOpen = true)}
    class="w-full flex items-center justify-between rounded-2xl border px-4 py-2.5 cursor-pointer {liftingState.restSecondsLeft > 0
      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
      : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
  >
    <span class="text-xs font-semibold">
      {liftingState.restSecondsLeft > 0
        ? `Rest timer: ${formatTimer(liftingState.restSecondsLeft)}`
        : 'Rest timer (tap to set)'}
    </span>
    <span class="text-xs font-semibold">
      {liftingState.restSecondsLeft > 0 ? 'Adjust' : '90s'}
    </span>
  </button>

  {#if liftingState.activeWorkout}
    <section class="space-y-4">
      <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
        <div>
          <h2 class="text-base font-bold">{liftingState.activeWorkout.name}</h2>
          <p class="text-[11px] text-[var(--text-muted)]">In progress</p>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            onclick={() => (showSaveRoutine = !showSaveRoutine)}
            class="h-9 px-3 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer"
          >
            Save routine
          </button>
          <button
            type="button"
            onclick={() => liftingState.activeWorkout && liftingState.finishWorkout(liftingState.activeWorkout.id)}
            class="h-9 px-3.5 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Finish
          </button>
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
            class="px-4 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>
      {/if}

      {#each activeExercisesInWorkout as we (we.id)}
        {@const ex = liftingState.exerciseById.get(we.exercise_id)}
        {@const note = liftingState.exerciseNotes[we.exercise_id]}
        {@const weSets = liftingState.sets
          .filter((s) => s.workout_exercise_id === we.id && !s.deleted_at)
          .sort((a, b) => a.set_number - b.set_number)}
        <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <a href={resolve('/exercises/[slug]', { slug: we.exercise_id })} class="text-sm font-bold text-[var(--accent)] hover:underline truncate block">
                {ex?.name ?? we.exercise_id}
              </a>
              {#if note}
                <p class="text-[11px] text-[var(--text-muted)] truncate">Note: {note}</p>
              {/if}
            </div>
            <button
              type="button"
              onclick={() => liftingState.addSet(we.id)}
              class="h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer shrink-0"
            >
              + Set
            </button>
          </div>

          <div class="space-y-2">
            <div class="grid grid-cols-12 gap-1.5 text-[10px] font-semibold uppercase text-[var(--text-subtle)] px-1">
              <span class="col-span-2">Set</span>
              <span class="col-span-4 text-center">{appState.units}</span>
              <span class="col-span-3 text-center">Reps</span>
              <span class="col-span-2 text-center">RIR</span>
              <span class="col-span-1 text-right">✓</span>
            </div>
            {#each weSets as s (s.id)}
              {@const badge = setBadgeLabel(s)}
              {@const e1rm = estimate1RmEpley(s.weight_kg, s.reps)}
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
                    {s.rir ?? 2}
                  </button>
                </div>
                <div class="col-span-1 flex justify-end">
                  <button
                    type="button"
                    onclick={() => liftingState.toggleSetComplete(s.id)}
                    title="e1RM ~{kgToDisplay(e1rm, appState.units).toFixed(1)} {appState.units}"
                    class="h-10 w-9 inline-flex items-center justify-center rounded-xl border transition cursor-pointer {s.completed_at
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-zinc-950'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                    aria-label="Complete set"
                  >
                    <Icon name="check" size={15} />
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/each}

      <button
        type="button"
        onclick={() => (showPicker = true)}
        class="w-full min-h-[48px] rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-sm cursor-pointer"
      >
        + Add exercise
      </button>
    </section>
  {:else}
    <div class="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onclick={() => liftingState.startWorkout('Workout')}
        class="min-h-[52px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm active:scale-[0.98] transition cursor-pointer"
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

    {#if liftingState.routines.length > 0}
      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
        <h2 class="text-sm font-semibold">Saved routines</h2>
        <div class="space-y-2">
          {#each liftingState.routines as r (r.id)}
            <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <div>
                <p class="text-sm font-semibold">{r.name}</p>
                <p class="text-xs text-[var(--text-muted)]">{r.items.length} exercises</p>
              </div>
              <button
                type="button"
                onclick={() => liftingState.startWorkout(r.name, r.id)}
                class="h-9 px-3.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
              >
                Start
              </button>
            </div>
          {/each}
        </div>
      </section>
    {/if}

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
      <div class="px-4 py-3 border-b border-[var(--border)]/70">
        <h2 class="text-sm font-semibold">Recent workouts</h2>
      </div>
      {#if liftingState.completedWorkouts.length === 0}
        <p class="p-6 text-sm text-center text-[var(--text-muted)]">No workouts logged yet.</p>
      {:else}
        <ul class="divide-y divide-[var(--border)]/50">
          {#each liftingState.completedWorkouts.slice(0, 10) as w (w.id)}
            {@const count = liftingState.sets.filter((s) => s.workout_id === w.id && !s.deleted_at).length}
            <li class="flex items-center justify-between px-4 py-3">
              <div>
                <p class="text-sm font-semibold">{w.name}</p>
                <p class="text-xs text-[var(--text-muted)]">{formatShortDate(w.started_at.slice(0, 10))} · {count} sets</p>
              </div>
              <button
                type="button"
                onclick={() => (liftingState.activeWorkoutId = w.id)}
                class="h-8 px-3 rounded-lg border border-[var(--border)] text-xs font-medium cursor-pointer"
              >
                Edit
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
</div>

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
  seconds={liftingState.restSecondsLeft}
  onStart={(s) => liftingState.startRestTimer(s)}
  onClose={() => (restSheetOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="workouts" onClose={() => (csvOpen = false)} />

{#if showPicker}
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs">
    <div class="w-full max-w-lg rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe max-h-[85vh] flex flex-col gap-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Pick exercise</h2>
        <button type="button" onclick={() => (showPicker = false)} class="text-xs text-[var(--text-muted)] cursor-pointer">Close</button>
      </div>
      <input
        bind:value={pickerSearch}
        placeholder="Search name, muscle, alias..."
        class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      {#if !pickerSearch.trim() && liftingState.recentExerciseIds.length > 0}
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          {#each liftingState.recentExerciseIds.slice(0, 5) as rid (rid)}
            {@const rex = liftingState.exerciseById.get(rid)}
            {#if rex}
              <button
                type="button"
                onclick={() => pickExercise(rex.id)}
                class="shrink-0 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)] cursor-pointer"
              >
                {rex.name}
              </button>
            {/if}
          {/each}
        </div>
      {/if}
      <div class="overflow-y-auto space-y-1.5">
        {#each pickerResults as ex (ex.id)}
          <button
            type="button"
            onclick={() => pickExercise(ex.id)}
            class="w-full flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <div class="min-w-0 pr-2">
              <p class="text-sm font-semibold truncate">{ex.name}</p>
              <p class="text-[11px] text-[var(--text-muted)]">{ex.primary_muscle} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}</p>
            </div>
            <Icon name="plus" size={16} class="text-[var(--accent)] shrink-0" />
          </button>
        {/each}
      </div>
    </div>
  </div>
{/if}
