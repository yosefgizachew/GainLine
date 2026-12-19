<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import {
    EQUIPMENT_LABELS,
    filterExercises,
    MUSCLE_GROUPS,
    type SetType,
  } from '#lib/exercises/index';
  import { estimate1RmEpley } from '#lib/lifting/pr';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { displayToKg, formatShortDate, kgToDisplay } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';

  let showPicker = $state(false);
  let pickerSearch = $state('');
  let routineName = $state('');
  let showSaveRoutine = $state(false);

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
        Library ({liftingState.allExercises.length})
      </a>
    </div>
  </header>

  {#if liftingState.restSecondsLeft > 0}
    <div class="flex items-center justify-between rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5">
      <span class="text-xs font-semibold text-[var(--accent)]">
        Rest timer: <span class="text-sm font-bold tabular-nums">{formatTimer(liftingState.restSecondsLeft)}</span>
      </span>
      <div class="flex items-center gap-2">
        <button type="button" onclick={() => liftingState.startRestTimer(liftingState.restSecondsLeft + 30)} class="text-xs font-semibold cursor-pointer">+30s</button>
        <button type="button" onclick={() => liftingState.stopRestTimer()} class="text-xs text-[var(--text-muted)] cursor-pointer">Skip</button>
      </div>
    </div>
  {/if}

  {#if liftingState.activeWorkout}
    <!-- Active Workout -->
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
        {@const weSets = liftingState.sets
          .filter((s) => s.workout_exercise_id === we.id && !s.deleted_at)
          .sort((a, b) => a.set_number - b.set_number)}
        <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <a href={resolve('/exercises/[slug]', { slug: we.exercise_id })} class="text-sm font-bold text-[var(--accent)] hover:underline truncate">
              {ex?.name ?? we.exercise_id}
            </a>
            <button
              type="button"
              onclick={() => liftingState.addSet(we.id)}
              class="h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
            >
              + Set
            </button>
          </div>

          <div class="space-y-2">
            <div class="grid grid-cols-12 gap-1.5 text-[10px] font-semibold uppercase text-[var(--text-subtle)] px-1">
              <span class="col-span-2">Type</span>
              <span class="col-span-3">{appState.units}</span>
              <span class="col-span-2">Reps</span>
              <span class="col-span-2">RIR</span>
              <span class="col-span-3 text-right">Done</span>
            </div>
            {#each weSets as s (s.id)}
              {@const e1rm = estimate1RmEpley(s.weight_kg, s.reps)}
              <div class="grid grid-cols-12 gap-1.5 items-center">
                <select
                  value={s.set_type}
                  onchange={(e) => liftingState.updateSet(s.id, { set_type: (e.currentTarget.value as SetType) })}
                  class="col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1 text-[10px]"
                >
                  <option value="working">Work</option>
                  <option value="warm-up">Warm</option>
                  <option value="drop">Drop</option>
                  <option value="failure">Fail</option>
                </select>
                <input
                  type="number"
                  inputmode="decimal"
                  step="0.5"
                  value={Number(kgToDisplay(s.weight_kg, appState.units).toFixed(1))}
                  onchange={(e) =>
                    liftingState.updateSet(s.id, {
                      weight_kg: displayToKg(Number(e.currentTarget.value) || 0, appState.units),
                    })}
                  class="col-span-3 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"
                />
                <input
                  type="number"
                  inputmode="numeric"
                  value={s.reps}
                  onchange={(e) => liftingState.updateSet(s.id, { reps: Math.max(0, Number(e.currentTarget.value) || 0) })}
                  class="col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"
                />
                <input
                  type="number"
                  inputmode="decimal"
                  step="0.5"
                  min="0"
                  max="10"
                  value={s.rir ?? 2}
                  onchange={(e) => liftingState.updateSet(s.id, { rir: Number(e.currentTarget.value) })}
                  class="col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"
                />
                <div class="col-span-3 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onclick={() => liftingState.toggleSetComplete(s.id)}
                    title="e1RM ~{kgToDisplay(e1rm, appState.units).toFixed(1)} {appState.units}"
                    class="h-9 w-9 inline-flex items-center justify-center rounded-xl border transition cursor-pointer {s.completed_at
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-zinc-950'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                    aria-label="Complete set"
                  >
                    <Icon name="check" size={15} />
                  </button>
                  <button
                    type="button"
                    onclick={() => liftingState.deleteSet(s.id)}
                    class="h-9 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
                    aria-label="Delete set"
                  >
                    <Icon name="trash" size={13} />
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
    <!-- Start Workout / Routines / Weekly Volume -->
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

    <!-- Weekly hard-set counts -->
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

    <!-- Past workouts -->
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
