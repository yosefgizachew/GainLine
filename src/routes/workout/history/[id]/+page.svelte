<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { getWorkoutDurationMinutes } from '#lib/lifting/history';
  import { summarizeExerciseSessions } from '#lib/lifting/pr';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { displayToKg, formatShortDate, kgToDisplay } from '#lib/units/convert';
  import Icon from '../../../../components/Icon.svelte';
  import NumberStepper from '../../../../components/ui/NumberStepper.svelte';

  const idParam = $derived(page.params.id ?? '');
  let editingMeta = $state(false);
  let editTitle = $state('');
  let editNotes = $state('');

  onMount(async () => {
    await liftingState.ensureLoaded();
    if (workout) {
      editTitle = workout.name;
      editNotes = workout.notes;
    }
  });

  const workout = $derived(
    liftingState.workouts.find((w) => w.id === idParam && !w.deleted_at) ?? null,
  );

  const workoutExercises = $derived(
    workout
      ? liftingState.workoutExercises
          .filter((we) => we.workout_id === workout.id && !we.deleted_at)
          .sort((a, b) => a.sort_order - b.sort_order)
      : [],
  );

  const durationMin = $derived(workout ? getWorkoutDurationMinutes(workout) : null);

  function getPrSetIdsForExercise(exerciseId: string): Set<string> {
    if (!workout) return new Set();
    const exSets = liftingState.sets.filter((s) => s.exercise_id === exerciseId && !s.deleted_at);
    const sessions = summarizeExerciseSessions(exSets);
    return sessions.find((s) => s.workoutId === workout.id)?.prSetIds ?? new Set();
  }

  async function saveMeta(e: SubmitEvent) {
    e.preventDefault();
    if (!workout) return;
    await liftingState.updateWorkoutDetails(workout.id, {
      name: editTitle.trim() || workout.name,
      notes: editNotes.trim(),
    });
    editingMeta = false;
    appState.toast('Workout updated', 'success');
  }

  async function handleRepeat() {
    if (!workout) return;
    await liftingState.repeatWorkout(workout.id);
    await goto(resolve('/lift'));
  }

  async function handleSaveAsRoutine() {
    if (!workout) return;
    await liftingState.saveRoutineFromWorkout(workout.id, workout.name);
  }

  async function handleDelete() {
    if (!workout) return;
    await liftingState.deleteWorkouts([workout.id]);
    appState.toast('Moved workout to trash', 'info');
    await goto(resolve('/workout/history'));
  }

  async function handleShare() {
    if (!workout) return;
    const text = `${workout.name} (${formatShortDate(workout.started_at.slice(0, 10))}) — ${workoutExercises.length} exercises`;
    await getPlatform().share.shareText(workout.name, text);
  }
</script>

{#if !workout}
  <div class="py-12 text-center space-y-3">
    <p class="text-sm text-[var(--text-muted)]">Workout not found.</p>
    <a href={resolve('/workout/history')} class="text-sm font-semibold text-[var(--accent)]">Back to History</a>
  </div>
{:else}
  <div class="space-y-4">
    <header class="flex items-center justify-between gap-2">
      <a href={resolve('/workout/history')} class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]" aria-label="Back">
        <Icon name="chevron-left" size={18} />
      </a>
      <div class="min-w-0 flex-1 text-center">
        <h1 class="text-base font-bold truncate">{workout.name}</h1>
        <p class="text-[11px] text-[var(--text-muted)]">
          {formatShortDate(workout.started_at.slice(0, 10))}
          {#if durationMin} · {durationMin} min{/if}
        </p>
      </div>
      <button type="button" onclick={handleShare} class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer">
        Share
      </button>
    </header>

    <!-- Action row -->
    <div class="grid grid-cols-4 gap-1.5 text-[11px] font-semibold">
      <button type="button" onclick={handleRepeat} class="min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer">Repeat</button>
      <button type="button" onclick={handleSaveAsRoutine} class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] cursor-pointer">Save routine</button>
      <button type="button" onclick={() => { editingMeta = !editingMeta; editTitle = workout.name; editNotes = workout.notes; }} class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] cursor-pointer">Edit</button>
      <button type="button" onclick={handleDelete} class="min-h-[40px] rounded-xl border border-[var(--danger)]/40 text-[var(--danger)] bg-[var(--bg-card)] cursor-pointer">Delete</button>
    </div>

    {#if editingMeta}
      <form onsubmit={saveMeta} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
        <input bind:value={editTitle} placeholder="Workout title" class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm" />
        <input bind:value={editNotes} placeholder="Notes" class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />
        <button type="submit" class="w-full min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">Save changes</button>
      </form>
    {:else if workout.notes}
      <p class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-xs text-[var(--text-muted)]">{workout.notes}</p>
    {/if}

    <div class="space-y-3">
      {#each workoutExercises as we (we.id)}
        {@const exSets = liftingState.sets.filter((s) => s.workout_exercise_id === we.id && !s.deleted_at).sort((a, b) => a.set_number - b.set_number)}
        {@const prIds = getPrSetIdsForExercise(we.exercise_id)}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <a href={resolve('/exercises/[slug]', { slug: we.exercise_id })} class="text-sm font-bold text-[var(--accent)] hover:underline truncate">
              {liftingState.displayName(we.exercise_id)}
            </a>
            {#if prIds.size > 0}
              <span class="rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-2 py-0.5 text-[10px] font-bold">PR</span>
            {/if}
          </div>
          <div class="space-y-2">
            {#each exSets as s (s.id)}
              <div class="grid grid-cols-12 gap-1.5 items-center text-xs">
                <span class="col-span-2 font-bold text-[var(--text-muted)]">
                  {s.set_type === 'warm-up' ? 'W' : s.set_type === 'drop' ? 'D' : s.set_type === 'failure' ? 'F' : s.set_number}
                  {#if prIds.has(s.id)}<span class="text-[var(--accent)]">★</span>{/if}
                </span>
                <div class="col-span-4">
                  <NumberStepper
                    decimal={true}
                    step={2.5}
                    value={Number(kgToDisplay(s.weight_kg, appState.units).toFixed(1))}
                    onchange={(v) => liftingState.updateSet(s.id, { weight_kg: displayToKg(v, appState.units) })}
                    ariaLabel="Weight"
                  />
                </div>
                <div class="col-span-3">
                  <NumberStepper
                    step={1}
                    value={s.reps}
                    onchange={(v) => liftingState.updateSet(s.id, { reps: v })}
                    ariaLabel="Reps"
                  />
                </div>
                <span class="col-span-2 text-center text-[11px] text-[var(--text-muted)] tabular-nums">
                  {s.partial_reps && s.partial_reps > 0 ? `+${s.partial_reps}p${s.partial_type ? ` (${s.partial_type.replace(/_/g, ' ')})` : ''} · ` : ''}{s.rir !== null ? `RIR ${s.rir}` : s.rpe !== null ? `RPE ${s.rpe}` : '—'}
                </span>
                <button type="button" onclick={() => liftingState.deleteSet(s.id)} class="col-span-1 text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer" aria-label="Delete set">
                  <Icon name="trash" size={13} />
                </button>
              </div>
            {/each}
          </div>
        </section>
      {/each}
    </div>
  </div>
{/if}
