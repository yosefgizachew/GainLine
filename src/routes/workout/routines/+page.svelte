<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import type { WorkoutRoutineRecord } from '#lib/exercises/types';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import { DAY_NAMES, recommendSplitStructure } from '#lib/training/index';
  import Icon from '../../../components/Icon.svelte';
  import NumberStepper from '../../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../../components/ui/PickerSheet.svelte';
  import WorkoutSubNav from '../../../components/WorkoutSubNav.svelte';

  let search = $state('');
  let folderFilter = $state<string>('All');
  let showArchived = $state(false);
  let menuTarget = $state<WorkoutRoutineRecord | null>(null);
  let renameTarget = $state<WorkoutRoutineRecord | null>(null);
  let renameValue = $state('');
  let moveTarget = $state<WorkoutRoutineRecord | null>(null);
  let moveValue = $state('');
  let confirmDeleteTarget = $state<WorkoutRoutineRecord | null>(null);
  let lastDeletedId = $state<string | null>(null);
  let assignDay = $state<(1 | 2 | 3 | 4 | 5 | 6 | 7) | null>(null);
  let autoSplitOpen = $state(false);
  let autoDays = $state(4);
  const autoSplitPreview = $derived(recommendSplitStructure(autoDays));

  async function createAutoSplit() {
    const split = autoSplitPreview;
    for (const d of [1, 2, 3, 4, 5, 6, 7] as const) {
      await weeklyPlanState.setDayAssignment(d, 'rest', null, 'Rest');
    }
    let firstId: string | null = null;
    for (const day of split.days) {
      const saved = await liftingState.saveRoutine({
        name: day.name,
        folder: split.splitName,
        notes: `Assigned muscles: ${day.allowedMuscles.join(', ')}`,
        allowed_muscles: day.allowedMuscles,
        items: [],
      });
      if (!firstId) firstId = saved.id;
      await weeklyPlanState.setDayAssignment(day.dayOfWeek, 'routine', saved.id, saved.name);
    }
    autoSplitOpen = false;
    appState.toast(`Created ${split.splitName}. Tap a day to add exercises.`, 'success');
    if (firstId) {
      await goto(resolve('/workout/routines/[id]', { id: firstId }));
    }
  }

  onMount(() => {
    void liftingState.ensureLoaded();
    void weeklyPlanState.ensureLoaded();
  });

  const folders = $derived.by(() => {
    const set = new Set<string>(['All', 'General']);
    for (const r of liftingState.activeRoutines) {
      set.add(r.folder?.trim() || 'General');
    }
    return [...set];
  });

  const blockRoutines = $derived(
    liftingState.activeRoutines.filter((r) => Boolean(r.source_block_id) || r.name.includes('Spec ·')),
  );

  const regularRoutines = $derived(
    liftingState.activeRoutines
      .filter((r) => !r.source_block_id && !r.name.includes('Spec ·'))
      .filter((r) => {
        if (folderFilter !== 'All' && (r.folder?.trim() || 'General') !== folderFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return r.name.toLowerCase().includes(q) || (r.notes ?? '').toLowerCase().includes(q);
      }),
  );

  async function startRoutine(r: WorkoutRoutineRecord) {
    await liftingState.startWorkout(r.name, r.id);
    await goto(resolve('/lift'));
  }

  async function confirmDelete() {
    if (!confirmDeleteTarget) return;
    const target = confirmDeleteTarget;
    confirmDeleteTarget = null;
    try {
      await liftingState.deleteRoutine(target.id);
      lastDeletedId = target.id;
      appState.toast(`Deleted "${target.name}". Workout history preserved.`, 'info');
      setTimeout(() => {
        if (lastDeletedId === target.id) lastDeletedId = null;
      }, 8000);
    } catch (err) {
      appState.toast(err instanceof Error ? err.message : 'Could not delete routine.', 'error');
    }
  }

  async function undoDelete() {
    if (!lastDeletedId) return;
    await liftingState.restoreRoutine(lastDeletedId);
    lastDeletedId = null;
    appState.toast('Routine restored', 'success');
  }

  function moveRoutineOrder(idx: number, delta: -1 | 1) {
    const ids = regularRoutines.map((r) => r.id);
    const to = idx + delta;
    if (to < 0 || to >= ids.length) return;
    const [m] = ids.splice(idx, 1);
    ids.splice(to, 0, m);
    void liftingState.reorderRoutines(ids);
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Routines</h1>
      <p class="text-xs text-[var(--text-muted)]">Reusable templates, folders &amp; specialization splits.</p>
    </div>
    <div class="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onclick={() => (autoSplitOpen = true)}
        class="btn-secondary h-10 px-3 text-xs"
      >
        Auto-Split
      </button>
      <a
        href={resolve('/workout/routines/[id]', { id: 'new' })}
        class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-fg)]"
      >
        <Icon name="plus" size={14} />
        New routine
      </a>
    </div>
  </header>

  <WorkoutSubNav />

  {#if liftingState.loadError}
    <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-4 flex items-center justify-between text-xs">
      <span class="text-[var(--danger)]">{liftingState.loadError}</span>
      <button type="button" onclick={() => liftingState.retryLoad()} class="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] font-semibold cursor-pointer">Retry</button>
    </div>
  {/if}

  {#if lastDeletedId}
    <div class="flex items-center justify-between rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-4 py-2.5 text-xs">
      <span>Routine deleted</span>
      <button type="button" onclick={undoDelete} class="font-bold text-[var(--warn)] underline cursor-pointer">Undo</button>
    </div>
  {/if}

  <div class="space-y-2">
    <input
      bind:value={search}
      placeholder="Search routines..."
      class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
    />
    <div class="flex gap-1.5 overflow-x-auto pb-1">
      {#each folders as f (f)}
        <button
          type="button"
          onclick={() => (folderFilter = f)}
          class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer {folderFilter === f
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          {f}
        </button>
      {/each}
      {#if liftingState.archivedRoutines.length > 0}
        <button
          type="button"
          onclick={() => (showArchived = !showArchived)}
          class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer {showArchived
            ? 'border-[var(--warn)] bg-[var(--warn)]/15 text-[var(--warn)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          Archived ({liftingState.archivedRoutines.length})
        </button>
      {/if}
    </div>
  </div>

  <!-- Fixed Weekday Schedule (Mon-Sun) -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div>
      <h2 class="text-sm font-bold">Fixed Weekday Schedule</h2>
      <p class="text-[11px] text-[var(--text-muted)]">Assign workout days or rest days across Mon–Sun.</p>
    </div>
    <div class="grid grid-cols-7 gap-1">
      {#each weeklyPlanState.currentPlan.days as day (day.dayOfWeek)}
        <button
          type="button"
          onclick={() => (assignDay = day.dayOfWeek)}
          class="rounded-xl border p-2 text-center transition cursor-pointer {day.slotType === 'rest'
            ? 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            : 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text)]'}"
        >
          <span class="block text-[10px] font-bold uppercase text-[var(--text-subtle)]">{DAY_NAMES[day.dayOfWeek - 1]}</span>
          <span class="mt-0.5 block text-[10px] font-semibold truncate">
            {day.slotType === 'rest' ? 'Rest' : day.label}
          </span>
        </button>
      {/each}
    </div>
  </section>

  {#if blockRoutines.length > 0}
    <a
      href={resolve('/training')}
      class="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-3 hover:bg-[var(--bg-hover)] transition"
    >
      <div class="min-w-0">
        <p class="text-xs font-bold">Specialization Blocks ({blockRoutines.length} sessions)</p>
        <p class="text-[11px] text-[var(--text-muted)]">Managed in the dedicated Blocks tab so routines stay uncluttered.</p>
      </div>
      <span class="btn-secondary px-3 py-1.5 text-xs shrink-0">Open Blocks →</span>
    </a>
  {/if}

  <section class="space-y-2.5">
    {#each regularRoutines as r, idx (r.id)}
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <a href={resolve('/workout/routines/[id]', { id: r.id })} class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="text-sm font-bold truncate">{r.name}</p>
              <span class="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">{r.folder || 'General'}</span>
            </div>
            <p class="text-xs text-[var(--text-muted)] truncate">
              {r.items.length} exercises · {r.items.map((it) => liftingState.displayName(it.exercise_id)).slice(0, 3).join(', ')}
            </p>
          </a>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" disabled={idx === 0} onclick={() => moveRoutineOrder(idx, -1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move up">
              <Icon name="arrow-up" size={13} />
            </button>
            <button type="button" disabled={idx === regularRoutines.length - 1} onclick={() => moveRoutineOrder(idx, 1)} class="h-8 w-8 rounded-lg border border-[var(--border)] inline-flex items-center justify-center disabled:opacity-30 cursor-pointer" aria-label="Move down">
              <Icon name="arrow-down" size={13} />
            </button>
            <button type="button" onclick={() => (confirmDeleteTarget = r)} class="h-8 w-8 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/50 inline-flex items-center justify-center cursor-pointer" aria-label="Delete {r.name}">
              <Icon name="trash" size={13} />
            </button>
            <button type="button" onclick={() => (menuTarget = r)} class="h-8 px-2 rounded-lg border border-[var(--border)] text-xs font-bold cursor-pointer" aria-label="Routine actions">
              ···
            </button>
            <button type="button" onclick={() => startRoutine(r)} class="h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">
              Start
            </button>
          </div>
        </div>
      </div>
    {:else}
      <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center space-y-2">
        <p class="text-sm font-semibold">No routines yet</p>
        <p class="text-xs text-[var(--text-muted)]">
          Create a routine template with your favorite exercises, target sets, and rest times so you can start workouts in one tap.
        </p>
      </div>
    {/each}
  </section>

  {#if showArchived && liftingState.archivedRoutines.length > 0}
    <section class="space-y-2 pt-2">
      <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">Archived</h2>
      {#each liftingState.archivedRoutines as r (r.id)}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]/60 p-3 flex items-center justify-between text-xs">
          <span class="font-semibold truncate">{r.name}</span>
          <button type="button" onclick={() => liftingState.archiveRoutine(r.id, false)} class="px-3 py-1.5 rounded-lg border border-[var(--border)] font-semibold cursor-pointer">
            Unarchive
          </button>
        </div>
      {/each}
    </section>
  {/if}
</div>

{#if menuTarget}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (menuTarget = null)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe space-y-2">
      <p class="text-sm font-bold px-1">{menuTarget.name}</p>
      <a href={resolve('/workout/routines/[id]', { id: menuTarget.id })} class="block w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs font-semibold">Edit routine</a>
      <button type="button" onclick={async () => { const t = menuTarget!; menuTarget = null; await liftingState.duplicateRoutine(t.id); appState.toast('Routine duplicated', 'success'); }} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-left text-xs font-semibold cursor-pointer">Duplicate</button>
      <button type="button" onclick={() => { renameTarget = menuTarget; renameValue = menuTarget!.name; menuTarget = null; }} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-left text-xs font-semibold cursor-pointer">Rename</button>
      <button type="button" onclick={() => { moveTarget = menuTarget; moveValue = menuTarget!.folder || 'General'; menuTarget = null; }} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-left text-xs font-semibold cursor-pointer">Move to folder</button>
      <button type="button" onclick={async () => { const t = menuTarget!; menuTarget = null; await liftingState.archiveRoutine(t.id, true); appState.toast('Routine archived', 'info'); }} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-left text-xs font-semibold cursor-pointer">Archive</button>
      <button type="button" onclick={() => { confirmDeleteTarget = menuTarget; menuTarget = null; }} class="btn-danger w-full min-h-[42px] px-3.5 justify-start text-xs">Delete</button>
    </div>
  </div>
{/if}

{#if renameTarget}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (renameTarget = null)} aria-label="Close"></button>
    <form onsubmit={async (e) => { e.preventDefault(); await liftingState.renameRoutine(renameTarget!.id, renameValue); renameTarget = null; }} class="relative z-10 w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-3">
      <p class="text-sm font-bold">Rename routine</p>
      <input bind:value={renameValue} class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm" />
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick={() => (renameTarget = null)} class="min-h-[40px] rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Cancel</button>
        <button type="submit" class="min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">Save</button>
      </div>
    </form>
  </div>
{/if}

{#if moveTarget}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (moveTarget = null)} aria-label="Close"></button>
    <form onsubmit={async (e) => { e.preventDefault(); await liftingState.moveRoutineToFolder(moveTarget!.id, moveValue); moveTarget = null; }} class="relative z-10 w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 space-y-3">
      <p class="text-sm font-bold">Move to folder</p>
      <input bind:value={moveValue} placeholder="Folder name (e.g. Push/Pull/Legs)" class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm" />
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick={() => (moveTarget = null)} class="min-h-[40px] rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Cancel</button>
        <button type="submit" class="min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">Move</button>
      </div>
    </form>
  </div>
{/if}

{#if confirmDeleteTarget}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Confirm routine deletion">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (confirmDeleteTarget = null)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 space-y-3">
      <h2 class="text-base font-bold">Delete "{confirmDeleteTarget.name}"?</h2>
      <p class="text-xs text-[var(--text-muted)]">
        This removes the routine template only. Your completed workout history and personal records will be preserved.
      </p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick={() => (confirmDeleteTarget = null)} class="btn-secondary min-h-[44px] text-xs">Cancel</button>
        <button type="button" onclick={confirmDelete} class="min-h-[44px] rounded-xl bg-[var(--danger)] text-white text-xs font-bold cursor-pointer hover:opacity-90">Delete routine</button>
      </div>
    </div>
  </div>
{/if}

<PickerSheet
  open={assignDay !== null}
  title="Assign {assignDay ? DAY_NAMES[assignDay - 1] : ''}"
  searchable={true}
  value=""
  options={[
    { value: '__rest__', label: 'Rest day', description: 'Scheduled recovery day' },
    ...regularRoutines.map((r) => ({
      value: r.id,
      label: r.name,
      subtitle: `${r.items.length} exercises`,
    })),
  ]}
  onSelect={(v) => {
    if (!assignDay) return;
    if (v === '__rest__') {
      void weeklyPlanState.setDayAssignment(assignDay, 'rest', null, 'Rest');
      appState.toast(`${DAY_NAMES[assignDay - 1]} set to Rest`, 'info');
    } else {
      const r = regularRoutines.find((x) => x.id === v);
      if (r) {
        void weeklyPlanState.setDayAssignment(assignDay, 'routine', r.id, r.name);
        appState.toast(`Assigned ${r.name} to ${DAY_NAMES[assignDay - 1]}`, 'success');
      }
    }
  }}
  onClose={() => (assignDay = null)}
/>

{#if autoSplitOpen}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Automatic Split">
    <button type="button" class="fixed inset-0 bg-black/60" onclick={() => (autoSplitOpen = false)} aria-label="Close"></button>
    <div class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 pb-6 pb-safe space-y-4">
      <div>
        <h2 class="text-base font-bold">Automatic Split Recommendation</h2>
        <p class="text-xs text-[var(--text-muted)]">
          TrackFuel recommends the weekly split and muscle groups; you manually populate each day with matching exercises.
        </p>
      </div>
      <div>
        <p class="text-xs text-[var(--text-muted)] mb-1.5">Training days per week (2–6)</p>
        <NumberStepper min={2} max={6} step={1} value={autoDays} onchange={(v) => (autoDays = v)} ariaLabel="Training days per week" />
      </div>
      <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
        <p class="text-xs font-bold">{autoSplitPreview.splitName}</p>
        <div class="space-y-1.5">
          {#each autoSplitPreview.days as day (day.dayOfWeek)}
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-semibold">{DAY_NAMES[day.dayOfWeek - 1]} · {day.name}</span>
              <span class="text-[11px] text-[var(--text-muted)] capitalize truncate">{day.allowedMuscles.slice(0, 4).join(', ')}</span>
            </div>
          {/each}
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick={() => (autoSplitOpen = false)} class="btn-secondary min-h-[44px] text-xs">Cancel</button>
        <button type="button" onclick={() => void createAutoSplit()} class="btn-primary min-h-[44px] text-xs">Create Split &amp; Populate</button>
      </div>
    </div>
  </div>
{/if}
