<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import {
    EQUIPMENT_LABELS,
    filterExercises,
    MUSCLE_GROUPS,
    type EquipmentSlug,
    type MuscleSlug,
    type SetType,
    type WorkoutRoutineItem,
  } from '#lib/exercises/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { displayToKg, kgToDisplay } from '#lib/units/convert';
  import Icon from '../../../../components/Icon.svelte';
  import NumberStepper from '../../../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../../../components/ui/PickerSheet.svelte';
  import RestTimerSheet from '../../../../components/ui/RestTimerSheet.svelte';

  const idParam = $derived(page.params.id ?? 'new');
  const isNew = $derived(idParam === 'new');

  let name = $state('');
  let folder = $state('General');
  let notes = $state('');
  let allowedMuscles = $state<MuscleSlug[]>([]);
  let items = $state<WorkoutRoutineItem[]>([]);
  let dirty = $state(false);
  let leaveGuardOpen = $state(false);

  // Multi-add picker
  let showPicker = $state(false);
  let pickerMuscle = $state<MuscleSlug | 'all'>('all');
  let pickerSearch = $state('');
  let selectedIds = $state<string[]>([]);

  // Per-item pickers
  let restTargetIdx = $state<number | null>(null);
  let setTypeTargetIdx = $state<number | null>(null);
  let draggingIdx = $state<number | null>(null);

  onMount(async () => {
    await liftingState.ensureLoaded();
    if (!isNew) {
      const existing = liftingState.routines.find((r) => r.id === idParam && !r.deleted_at);
      if (existing) {
        name = existing.name;
        folder = existing.folder ?? 'General';
        notes = existing.notes ?? '';
        allowedMuscles = existing.allowed_muscles ?? [];
        items = structuredClone($state.snapshot(existing.items));
        dirty = false;
        return;
      }
    } else if (liftingState.routineDraft) {
      name = liftingState.routineDraft.name ?? '';
      folder = liftingState.routineDraft.folder ?? 'General';
      notes = liftingState.routineDraft.notes ?? '';
      items = structuredClone($state.snapshot(liftingState.routineDraft.items ?? []));
    }
  });

  $effect(() => {
    if (dirty && isNew) {
      void liftingState.saveRoutineDraft({ name, folder, notes, items });
    }
  });

  const pickerResults = $derived(
    filterExercises(liftingState.allExercises, {
      muscle: pickerMuscle,
      search: pickerSearch,
      favoriteIds: liftingState.favoriteExerciseIds,
      recentIds: liftingState.recentExerciseIds,
      userNames: liftingState.userExerciseNames,
    }).filter((ex) => allowedMuscles.length === 0 || allowedMuscles.includes(ex.primary_muscle)),
  );

  const pickerMusclesList = $derived(
    allowedMuscles.length > 0
      ? MUSCLE_GROUPS.filter((m) => allowedMuscles.includes(m.slug))
      : MUSCLE_GROUPS,
  );

  function togglePick(id: string) {
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
  }

  function commitAddExercises() {
    const added: WorkoutRoutineItem[] = selectedIds.map((exId) => ({
      exercise_id: exId,
      target_sets: 3,
      target_rep_range: [8, 12],
      target_reps: 10,
      target_weight_kg: null,
      set_type: 'working',
      rest_seconds: liftingState.defaultRestSeconds,
      superset_id: null,
      notes: '',
    }));
    items = [...items, ...added];
    dirty = true;
    selectedIds = [];
    pickerSearch = '';
    showPicker = false;
  }

  function moveItem(idx: number, delta: -1 | 1) {
    const to = idx + delta;
    if (to < 0 || to >= items.length) return;
    const copy = [...items];
    const [m] = copy.splice(idx, 1);
    copy.splice(to, 0, m);
    items = copy;
    dirty = true;
  }

  function handleDrop(targetIdx: number) {
    if (draggingIdx === null || draggingIdx === targetIdx) {
      draggingIdx = null;
      return;
    }
    const copy = [...items];
    const [m] = copy.splice(draggingIdx, 1);
    copy.splice(targetIdx, 0, m);
    items = copy;
    dirty = true;
    draggingIdx = null;
  }

  async function save(startAfter = false) {
    const saved = await liftingState.saveRoutine({
      id: isNew ? undefined : idParam,
      name: name.trim() || 'Untitled Routine',
      folder,
      notes,
      allowed_muscles: allowedMuscles.length > 0 ? allowedMuscles : undefined,
      items,
    });
    dirty = false;
    appState.toast('Routine saved', 'success');
    if (startAfter) {
      await liftingState.startWorkout(saved.name, saved.id);
      await goto(resolve('/lift'));
    } else {
      await goto(resolve('/workout/routines'));
    }
  }

  function tryBack() {
    if (dirty) {
      leaveGuardOpen = true;
    } else {
      void goto(resolve('/workout/routines'));
    }
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <button type="button" onclick={tryBack} class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer" aria-label="Back">
      <Icon name="chevron-left" size={18} />
    </button>
    <h1 class="text-base font-bold truncate">{isNew ? 'New Routine' : 'Edit Routine'}</h1>
    <button type="button" onclick={() => save(false)} class="h-10 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">
      Save
    </button>
  </header>

  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <input
      bind:value={name}
      oninput={() => (dirty = true)}
      placeholder="Routine name (e.g. Upper Push A)"
      class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold outline-none focus:border-[var(--accent)]"
    />
    <div class="grid grid-cols-2 gap-2">
      <input
        bind:value={folder}
        oninput={() => (dirty = true)}
        placeholder="Folder (General)"
        class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
      />
      <input
        bind:value={notes}
        oninput={() => (dirty = true)}
        placeholder="Notes (optional)"
        class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
      />
    </div>
  </section>

  {#if allowedMuscles.length > 0}
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
      Assigned muscles: <strong class="text-[var(--text)] capitalize">{allowedMuscles.join(', ')}</strong> — exercise selection is scoped to these groups.
    </div>
  {/if}

  <section class="space-y-3">
    {#each items as item, idx (item.exercise_id + '-' + idx)}
      {@const ex = liftingState.exerciseById.get(item.exercise_id)}
      <div
        role="listitem"
        draggable={true}
        ondragstart={() => (draggingIdx = idx)}
        ondragover={(e) => e.preventDefault()}
        ondrop={() => handleDrop(idx)}
        class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-[var(--text-subtle)] cursor-grab select-none px-1">⋮⋮</span>
            <div class="min-w-0">
              <p class="text-sm font-bold truncate">{ex ? liftingState.displayName(ex) : item.exercise_id}</p>
              <p class="text-[11px] text-[var(--text-muted)] capitalize">{ex?.primary_muscle ?? ''}</p>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" disabled={idx === 0} onclick={() => moveItem(idx, -1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move up">
              <Icon name="arrow-up" size={13} />
            </button>
            <button type="button" disabled={idx === items.length - 1} onclick={() => moveItem(idx, 1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move down">
              <Icon name="arrow-down" size={13} />
            </button>
            <button type="button" onclick={() => { items = items.filter((_, i) => i !== idx); dirty = true; }} class="h-8 w-8 rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] inline-flex items-center justify-center cursor-pointer" aria-label="Remove">
              <Icon name="trash" size={13} />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div>
            <p class="text-[10px] text-[var(--text-muted)] mb-1">Sets</p>
            <NumberStepper min={1} max={12} step={1} value={item.target_sets} onchange={(v) => { item.target_sets = v; dirty = true; }} ariaLabel="Target sets" />
          </div>
          <div>
            <p class="text-[10px] text-[var(--text-muted)] mb-1">Target reps</p>
            <NumberStepper min={1} max={50} step={1} value={item.target_reps ?? item.target_rep_range?.[0] ?? 10} onchange={(v) => { item.target_reps = v; dirty = true; }} ariaLabel="Target reps" />
          </div>
          <div>
            <p class="text-[10px] text-[var(--text-muted)] mb-1">Weight ({appState.units})</p>
            <NumberStepper decimal={true} min={0} step={2.5} value={item.target_weight_kg ? Number(kgToDisplay(item.target_weight_kg, appState.units).toFixed(1)) : 0} onchange={(v) => { item.target_weight_kg = v > 0 ? displayToKg(v, appState.units) : null; dirty = true; }} ariaLabel="Target weight" />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onclick={() => (restTargetIdx = idx)} class="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] cursor-pointer">
            Rest: {item.rest_seconds ?? liftingState.defaultRestSeconds}s
          </button>
          <button type="button" onclick={() => (setTypeTargetIdx = idx)} class="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] capitalize cursor-pointer">
            Type: {item.set_type ?? 'working'}
          </button>
          <button type="button" onclick={() => { item.superset_id = item.superset_id ? null : 'A'; dirty = true; }} class="h-8 px-2.5 rounded-lg border cursor-pointer {item.superset_id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-muted)]'}">
            Superset {item.superset_id || 'Off'}
          </button>
        </div>
      </div>
    {/each}

    <button
      type="button"
      onclick={() => (showPicker = true)}
      class="w-full min-h-[48px] rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-sm cursor-pointer"
    >
      + Add exercises
    </button>

    {#if items.length > 0}
      <button
        type="button"
        onclick={() => save(true)}
        class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer"
      >
        Save &amp; Start Workout
      </button>
    {/if}
  </section>
</div>

{#if showPicker}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (showPicker = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 h-[82vh] flex flex-col gap-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">Add exercises</h2>
        <button type="button" onclick={() => (showPicker = false)} class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] cursor-pointer"><Icon name="x" size={18} /></button>
      </div>
      <div class="flex gap-1.5 overflow-x-auto pb-1 shrink-0">
        <button type="button" onclick={() => (pickerMuscle = 'all')} class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer {pickerMuscle === 'all' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)]'}">All</button>
        {#each pickerMusclesList as m (m.slug)}
          <button type="button" onclick={() => (pickerMuscle = m.slug)} class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer {pickerMuscle === m.slug ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)]'}">{m.name}</button>
        {/each}
      </div>
      <input bind:value={pickerSearch} placeholder="Search exercises..." class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm shrink-0" />
      <div class="flex-1 overflow-y-auto space-y-1.5">
        {#each pickerResults.slice(0, 60) as ex (ex.id)}
          {@const idx = selectedIds.indexOf(ex.id)}
          <button type="button" onclick={() => togglePick(ex.id)} class="w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left cursor-pointer {idx >= 0 ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--bg-card)]'}">
            <div class="min-w-0 pr-2">
              <p class="text-sm font-semibold truncate">{liftingState.displayName(ex)}</p>
              <p class="text-[11px] text-[var(--text-muted)]">{ex.primary_muscle} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e as EquipmentSlug]).join(', ')}</p>
            </div>
            <span class="h-7 w-7 rounded-full inline-flex items-center justify-center text-xs font-bold shrink-0 {idx >= 0 ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'border border-[var(--border)]'}">{idx >= 0 ? idx + 1 : '+'}</span>
          </button>
        {/each}
      </div>
      <button type="button" onclick={commitAddExercises} disabled={selectedIds.length === 0} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm disabled:opacity-40 shrink-0 cursor-pointer">
        Add {selectedIds.length} {selectedIds.length === 1 ? 'exercise' : 'exercises'}
      </button>
    </div>
  </div>
{/if}

<RestTimerSheet
  open={restTargetIdx !== null}
  seconds={restTargetIdx !== null ? (items[restTargetIdx]?.rest_seconds ?? liftingState.defaultRestSeconds) : 90}
  onStart={(sec: number) => {
    if (restTargetIdx !== null && items[restTargetIdx]) {
      items[restTargetIdx].rest_seconds = sec;
      dirty = true;
    }
  }}
  onClose={() => (restTargetIdx = null)}
/>

<PickerSheet
  open={setTypeTargetIdx !== null}
  title="Set Type"
  value={setTypeTargetIdx !== null ? (items[setTypeTargetIdx]?.set_type ?? 'working') : 'working'}
  options={[
    { value: 'working', label: 'Working' },
    { value: 'warm-up', label: 'Warm-up' },
    { value: 'drop', label: 'Drop set' },
    { value: 'failure', label: 'Failure' },
  ]}
  onSelect={(v) => {
    if (setTypeTargetIdx !== null && items[setTypeTargetIdx]) {
      items[setTypeTargetIdx].set_type = v as SetType;
      dirty = true;
    }
  }}
  onClose={() => (setTypeTargetIdx = null)}
/>

{#if leaveGuardOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (leaveGuardOpen = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 space-y-3">
      <h2 class="text-base font-bold">Unsaved changes</h2>
      <p class="text-xs text-[var(--text-muted)]">Discard your unsaved routine edits or keep editing?</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick={() => (leaveGuardOpen = false)} class="min-h-[44px] rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Keep editing</button>
        <button type="button" onclick={async () => { await liftingState.saveRoutineDraft(null); await goto(resolve('/workout/routines')); }} class="min-h-[44px] rounded-xl bg-[var(--danger)] text-white text-xs font-bold cursor-pointer">Discard</button>
      </div>
    </div>
  </div>
{/if}
