<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { authState } from '#lib/auth/auth.svelte';
  import { assertAuthenticatedUserId } from '#lib/auth/security';
  import { idbGet, idbPut } from '#lib/db/idb';
  import { can } from '#lib/entitlements/index';
  import {
    EQUIPMENT_LABELS,
    type EquipmentSlug,
    MUSCLE_GROUPS,
    type MuscleSlug,
    type WorkoutRoutineRecord,
  } from '#lib/exercises/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import {
    buildBlockEndSummary,
    evaluateMuscleAutoregulation,
    type ExperienceLevel,
    generateSpecializationBlock,
    getDefaultLandmarks,
    type SpecializationPlan,
    type VolumeLandmarkMap,
  } from '#lib/training/index';
  import { todayIso, uuid } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';
  import DatePickerSheet from '../../components/ui/DatePickerSheet.svelte';
  import NumberStepper from '../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../components/ui/SelectTrigger.svelte';
  import Switch from '../../components/ui/Switch.svelte';

  const META_KEY = 'training_engine_v1';
  const engineUnlocked = can('adaptive_training_engine');
  const blocksUnlocked = can('specialization_blocks');

  let tab = $state<'blocks' | 'landmarks' | 'autoregulate'>('blocks');
  let wizardStep = $state<1 | 2 | 3 | 4 | 5 | 6>(1);
  let musclePickerOpen = $state(false);
  let secondaryMusclePickerOpen = $state(false);
  let regionPickerOpen = $state(false);
  let secondaryRegionPickerOpen = $state(false);
  let datePickerOpen = $state(false);
  let equipPickerOpen = $state(false);
  let fbMusclePickerOpen = $state(false);

  let expLevel = $state<ExperienceLevel>('intermediate');
  let landmarks = $state<VolumeLandmarkMap>(getDefaultLandmarks('intermediate'));

  // Wizard inputs (max 2 priority muscles: primary + optional secondary)
  let targetMuscle = $state<MuscleSlug>('chest');
  let secondaryMuscle = $state<MuscleSlug | null>(null);
  let priorityMuscles = $derived<MuscleSlug[]>(
    secondaryMuscle && secondaryMuscle !== targetMuscle
      ? [targetMuscle, secondaryMuscle]
      : [targetMuscle],
  );
  let regionEmphasis = $state('upper_chest');
  let secondaryRegionEmphasis = $state('');
  let blockWeeks = $state(4);
  let deloadEnabled = $state(true);
  let startDate = $state(todayIso());
  let targetDaysPerWeek = $state(5);
  let sessionsPerDay = $state<1 | 2>(2);
  let exercisesPerSession = $state(2);
  let startingSetsPerExercise = $state(2);
  let progressionSetsPerExercise = $state(3);
  let otherMuscleFrequency = $state(2);
  let dropMuscles = $state<MuscleSlug[]>([]);
  let daysAvailable = $state(6);
  let minutesPerSession = $state(60);
  let allowOverMrvOverride = $state(false);
  let selectedEquipment = $state<EquipmentSlug[]>([
    'barbell',
    'dumbbell',
    'cable',
    'selectorized-machine',
    'smith-machine',
    'bench',
  ]);
  let weakPointNotes = $state('');

  interface SavedBlockEntry {
    id: string;
    name: string;
    status: 'active' | 'completed' | 'cancelled';
    startedAt: string;
    endedAt?: string | null;
    plan: SpecializationPlan;
    routineIds: string[];
  }

  let plan = $state<SpecializationPlan | null>(null);
  let activePlan = $state<SpecializationPlan | null>(null);
  let activeBlockEntry = $state<SavedBlockEntry | null>(null);
  let blockHistory = $state<SavedBlockEntry[]>([]);
  let showWizard = $state(false);
  let confirmEndBlock = $state(false);
  let transitionContext = $state<{
    previousBlockName: string;
    previousMuscles: MuscleSlug[];
    completionPct: number;
    recommendation: 'extend' | 'deload' | 'rotate';
    recommendationText: string;
  } | null>(null);
  let activeBlockWeek = $state(1);
  let showEndSummary = $state(false);

  // Autoregulation inputs
  let fbMuscle = $state<MuscleSlug>('chest');
  let fbSoreness = $state(2);
  let fbPump = $state(4);
  let fbPain = $state(1);
  let fbRepDelta = $state(1);
  let fbMissed = $state(0);

  onMount(() => {
    void liftingState.ensureLoaded();
    void (async () => {
      const saved = await idbGet<{
        key: string;
        value: {
          landmarks?: VolumeLandmarkMap;
          activePlan?: SpecializationPlan | null;
          activeBlockEntry?: SavedBlockEntry | null;
          blockHistory?: SavedBlockEntry[];
        };
      }>('meta', META_KEY);
      if (saved?.value?.landmarks) landmarks = saved.value.landmarks;
      if (saved?.value?.blockHistory) blockHistory = saved.value.blockHistory;
      if (saved?.value?.activeBlockEntry) {
        activeBlockEntry = saved.value.activeBlockEntry;
        activePlan = saved.value.activeBlockEntry.plan;
        plan = saved.value.activeBlockEntry.plan;
        wizardStep = 6;
      } else if (saved?.value?.activePlan) {
        activePlan = saved.value.activePlan;
        plan = saved.value.activePlan;
        activeBlockEntry = {
          id: uuid(),
          name: `${saved.value.activePlan.blockWeeks}-Week ${saved.value.activePlan.targetMuscle.charAt(0).toUpperCase() + saved.value.activePlan.targetMuscle.slice(1)} Specialization`,
          status: 'active',
          startedAt: saved.value.activePlan.startDate ?? todayIso(),
          plan: saved.value.activePlan,
          routineIds: [],
        };
        wizardStep = 6;
      }
      if (Array.isArray(liftingState.myEquipment) && liftingState.myEquipment.length > 0) {
        selectedEquipment = liftingState.myEquipment.filter((eq): eq is EquipmentSlug => eq in EQUIPMENT_LABELS);
      }
    })();
  });

  async function saveEngineState() {
    await idbPut('meta', {
      key: META_KEY,
      value: {
        landmarks: $state.snapshot(landmarks),
        activePlan: $state.snapshot(activePlan),
        activeBlockEntry: $state.snapshot(activeBlockEntry),
        blockHistory: $state.snapshot(blockHistory),
      },
    });
  }

  function computeBlockProgress(entry: SavedBlockEntry) {
    const totalSessions = entry.plan.weeks.reduce((s, w) => s + w.sessions.length, 0);
    const matchingWorkouts = liftingState.completedWorkouts.filter(
      (w) =>
        w.started_at.slice(0, 10) >= entry.startedAt.slice(0, 10) &&
        (w.name.toLowerCase().includes(`${entry.plan.targetMuscle.toLowerCase()} spec`) ||
          (entry.routineIds.length > 0 && w.routine_id && entry.routineIds.includes(w.routine_id))),
    );
    const doneSessions = Math.min(totalSessions, matchingWorkouts.length);
    const allSessions = entry.plan.weeks.flatMap((w) =>
      w.sessions.map((s) => ({ weekNumber: w.weekNumber, label: s.label, exercises: s.exercises })),
    );
    const nextSession = allSessions[doneSessions] ?? null;
    return {
      totalSessions,
      doneSessions,
      pct: totalSessions > 0 ? Math.round((doneSessions / totalSessions) * 100) : 0,
      nextSession,
    };
  }

  async function resumeActiveBlockSession() {
    if (!activeBlockEntry) return;
    const prog = computeBlockProgress(activeBlockEntry);
    const next = prog.nextSession;
    if (!next) {
      appState.toast('All sessions in this block are complete!', 'success');
      return;
    }
    const matchingRoutine = liftingState.activeRoutines.find(
      (r) =>
        (activeBlockEntry!.routineIds.includes(r.id) || r.source_block_id === activeBlockEntry!.id) &&
        r.name.toLowerCase().includes(next.label.toLowerCase()),
    );
    await liftingState.startWorkout(
      `${activeBlockEntry.plan.targetMuscle.toUpperCase()} Spec · W${next.weekNumber} ${next.label}`,
      matchingRoutine?.id ?? null,
    );
    await goto(resolve('/lift'));
  }

  async function archiveActiveBlock(status: 'completed' | 'cancelled') {
    if (!activeBlockEntry) return;
    const prog = computeBlockProgress(activeBlockEntry);
    const summary = buildBlockEndSummary(activeBlockEntry.plan);
    const finished: SavedBlockEntry = {
      ...activeBlockEntry,
      status,
      endedAt: new Date().toISOString(),
    };
    blockHistory = [finished, ...blockHistory];
    const prevMuscles = activeBlockEntry.plan.priorityMuscles?.length
      ? activeBlockEntry.plan.priorityMuscles
      : [activeBlockEntry.plan.targetMuscle];
    transitionContext = {
      previousBlockName: activeBlockEntry.name,
      previousMuscles: prevMuscles,
      completionPct: prog.pct,
      recommendation: summary.recommendation,
      recommendationText: summary.recommendationText,
    };
    activeBlockEntry = null;
    activePlan = null;
    showWizard = true;
    wizardStep = 1;
    await saveEngineState();
    appState.toast(
      status === 'completed'
        ? 'Mesocycle completed. Choose your next phase below.'
        : 'Mesocycle ended. Choose your next phase below.',
      'info',
    );
  }

  function startTransitionPhase(mode: 'rotate' | 'deload' | 'extend') {
    if (!transitionContext) return;
    if (mode === 'rotate') {
      const nextPrimary =
        MUSCLE_GROUPS.find((m) => !transitionContext!.previousMuscles.includes(m.slug))?.slug ?? 'back';
      targetMuscle = nextPrimary;
      secondaryMuscle = null;
      regionEmphasis = '';
      secondaryRegionEmphasis = '';
      deloadEnabled = true;
      blockWeeks = 4;
      dropMuscles = [];
    } else if (mode === 'deload') {
      deloadEnabled = true;
      startingSetsPerExercise = 1;
      progressionSetsPerExercise = 2;
      blockWeeks = 4;
    } else {
      blockWeeks = 4;
      deloadEnabled = true;
    }
    transitionContext = null;
    wizardStep = 1;
  }

  const targetMuscleMeta = $derived(MUSCLE_GROUPS.find((m) => m.slug === targetMuscle));
  const secondaryMuscleMeta = $derived(
    secondaryMuscle ? MUSCLE_GROUPS.find((m) => m.slug === secondaryMuscle) ?? null : null,
  );
  const preferredExerciseIds = $derived(
    [...new Set(liftingState.sets.filter((s) => !s.deleted_at).map((s) => s.exercise_id))],
  );

  const autoregDecision = $derived(
    evaluateMuscleAutoregulation(
      {
        muscle: fbMuscle,
        soreness: fbSoreness,
        pump: fbPump,
        jointPain: fbPain,
        repDelta: fbRepDelta,
        loadDeltaKg: 0,
        missedExercises: fbMissed,
        rirDrift: 0,
      },
      {
        isSpecializationTarget: activePlan?.targetMuscle === fbMuscle,
        currentWeeklySets: liftingState.weeklyHardSets[fbMuscle] ?? 0,
        mrv: landmarks[fbMuscle]?.mrv,
      },
    ),
  );

  const endSummary = $derived(plan ? buildBlockEndSummary(plan) : null);

  function generate(overrideMrv = allowOverMrvOverride) {
    allowOverMrvOverride = overrideMrv;
    plan = generateSpecializationBlock({
      targetMuscle,
      secondaryMuscle,
      priorityMuscles: [...priorityMuscles],
      regionEmphasis: regionEmphasis || undefined,
      secondaryRegionEmphasis: secondaryMuscle && secondaryRegionEmphasis ? secondaryRegionEmphasis : undefined,
      blockWeeks,
      deloadEnabled,
      startDate,
      targetDaysPerWeek,
      exercisesPerSession,
      sessionsPerDay,
      startingSetsPerExercise,
      progressionSetsPerExercise,
      allowOverMrvOverride: overrideMrv,
      availableEquipment: selectedEquipment,
      currentWeeklyVolume: liftingState.weeklyHardSets,
      otherMuscleFrequency,
      dropMuscles,
      daysAvailable,
      minutesPerSession,
      preferredExerciseIds,
      weakPointNotes,
      experienceLevel: expLevel,
      landmarks,
      catalog: liftingState.allExercises,
    });
    activeBlockWeek = 1;
    wizardStep = 6;
    appState.toast('Specialization block generated', 'success');
  }

  function applyQuickFix() {
    targetDaysPerWeek = Math.max(3, targetDaysPerWeek - 1);
    generate(false);
  }

  function editSlotSets(weekIdx: number, sessIdx: number, exIdx: number, nextSets: number) {
    if (!plan) return;
    const copy = structuredClone($state.snapshot(plan)) as SpecializationPlan;
    const slot = copy.weeks[weekIdx]?.sessions[sessIdx]?.exercises[exIdx];
    if (!slot) return;
    slot.sets = Math.max(1, Math.min(8, nextSets));
    // Recompute weeklySetsByMuscle for that week
    const totals: Partial<Record<MuscleSlug, number>> = {};
    for (const s of copy.weeks[weekIdx].sessions) {
      for (const e of s.exercises) {
        totals[e.muscle] = (totals[e.muscle] ?? 0) + e.sets;
      }
    }
    copy.weeks[weekIdx].weeklySetsByMuscle = totals;
    plan = copy;
  }

  function toggleDropMuscle(slug: MuscleSlug) {
    if (priorityMuscles.includes(slug)) return;
    dropMuscles = dropMuscles.includes(slug)
      ? dropMuscles.filter((m) => m !== slug)
      : [...dropMuscles, slug];
  }

  async function startBlockInLogger() {
    if (!plan) return;
    const wk = plan.weeks[0];
    if (!wk) return;
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();
    const blockId = uuid();
    const priorityLabel = (plan.priorityMuscles?.length ? plan.priorityMuscles : [plan.targetMuscle])
      .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
      .join(' + ');
    const newRoutines: WorkoutRoutineRecord[] = wk.sessions.map((s) => ({
      id: uuid(),
      user_id: uid,
      source_block_id: blockId,
      name: `${plan!.targetMuscle.toUpperCase()} Spec · ${s.label}`,
      items: s.exercises.map((e) => ({
        exercise_id: e.exerciseId,
        target_sets: e.sets,
        target_rep_range: e.repRange,
      })),
      updated_at: now,
      deleted_at: null,
    }));
    // Append block sessions without deleting, freezing, or deactivating ordinary routines
    liftingState.routines = [...newRoutines, ...liftingState.routines];
    await liftingState.saveImportedWorkouts([], [], []);
    activePlan = plan;
    activeBlockEntry = {
      id: blockId,
      name: `${plan.blockWeeks}-Week ${priorityLabel} Specialization`,
      status: 'active',
      startedAt: now,
      plan: $state.snapshot(plan) as SpecializationPlan,
      routineIds: newRoutines.map((r) => r.id),
    };
    showWizard = false;
    await saveEngineState();
    await weeklyPlanState.applySpecializationBlock(plan, newRoutines);
    appState.toast(`Started ${priorityLabel} block (${newRoutines.length} sessions scheduled; routines preserved)`, 'success');
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <a
        href={resolve('/lift')}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
        aria-label="Back to Workout"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <div>
        <h1 class="text-xl font-bold tracking-tight">Specialization Blocks</h1>
        <p class="text-xs text-[var(--text-muted)]">Adaptive training engine &amp; block wizard</p>
      </div>
    </div>
    <a href={resolve('/lift')} class="h-10 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold inline-flex items-center">
      Logger →
    </a>
  </header>

  <div class="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    {#each ([
      { k: 'blocks', l: 'Block Wizard' },
      { k: 'landmarks', l: 'Landmarks' },
      { k: 'autoregulate', l: 'Weekly Review' },
    ] as const) as t (t.k)}
      <button
        type="button"
        onclick={() => (tab = t.k)}
        class="min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer {tab === t.k ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
      >
        {t.l}
      </button>
    {/each}
  </div>

  {#if tab === 'blocks'}
    {#if !blocksUnlocked}
      <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-6 text-center text-sm text-[var(--text-muted)]">
        Specialization block builder is not included in your current plan.
      </div>
    {:else}
      <!-- Active Specialization Block Folder Card -->
      {#if activeBlockEntry}
        {@const prog = computeBlockProgress(activeBlockEntry)}
        <section class="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <span class="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                Active Block
              </span>
              <h2 class="text-base font-bold mt-1 truncate">{activeBlockEntry.name}</h2>
              <p class="text-xs text-[var(--text-muted)] capitalize">
                {activeBlockEntry.plan.targetMuscle} · {activeBlockEntry.plan.blockWeeks} weeks · {prog.doneSessions}/{prog.totalSessions} sessions
              </p>
            </div>
            <span class="text-sm font-bold tabular-nums">{prog.pct}%</span>
          </div>

          <div class="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div class="h-full bg-[var(--accent)] rounded-full transition-all" style:width={`${prog.pct}%`}></div>
          </div>

          {#if prog.nextSession}
            <p class="text-xs text-[var(--text-muted)]">
              Next up: <strong class="text-[var(--text)]">Week {prog.nextSession.weekNumber} · {prog.nextSession.label}</strong>
              ({prog.nextSession.exercises.length} exercises)
            </p>
          {:else}
            <p class="text-xs text-[var(--text)] font-semibold">All sessions completed!</p>
          {/if}

          <div class="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onclick={() => void resumeActiveBlockSession()}
              class="btn-primary flex-1 min-h-[42px] px-4 text-xs"
            >
              {prog.doneSessions > 0 ? 'Resume Block' : 'Start First Session'}
            </button>
            <button
              type="button"
              onclick={() => {
                plan = activeBlockEntry!.plan;
                wizardStep = 6;
                showWizard = !showWizard;
              }}
              class="btn-secondary min-h-[42px] px-3 text-xs"
            >
              {showWizard ? 'Hide Schedule' : 'View Schedule'}
            </button>
            <button
              type="button"
              onclick={() => {
                if (prog.doneSessions >= prog.totalSessions) {
                  void archiveActiveBlock('completed');
                } else {
                  confirmEndBlock = !confirmEndBlock;
                }
              }}
              class="btn-outline min-h-[42px] px-3 text-xs"
            >
              {prog.doneSessions >= prog.totalSessions ? 'Complete' : 'End Block'}
            </button>
          </div>
          {#if confirmEndBlock}
            <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="text-[var(--text)]">End this specialization block early?</span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onclick={() => (confirmEndBlock = false)}
                  class="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onclick={() => {
                    confirmEndBlock = false;
                    void archiveActiveBlock('cancelled');
                  }}
                  class="px-3 py-1.5 rounded-xl bg-[var(--danger)] text-white font-semibold cursor-pointer"
                >
                  Confirm End
                </button>
              </div>
            </div>
          {/if}
        </section>
      {/if}

      {#if transitionContext}
        <section class="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 space-y-3">
          <div>
            <span class="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
              Mesocycle Evaluation · {transitionContext.completionPct}% Completed
            </span>
            <h2 class="text-base font-bold mt-1">{transitionContext.previousBlockName}</h2>
            <p class="text-xs text-[var(--text-muted)] mt-0.5">{transitionContext.recommendationText}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button type="button" onclick={() => startTransitionPhase('rotate')} class="btn-primary min-h-[42px] px-3 text-xs">
              Rotate Priority Muscle
            </button>
            <button type="button" onclick={() => startTransitionPhase('deload')} class="btn-secondary min-h-[42px] px-3 text-xs">
              Recovery / Conservative
            </button>
            <button type="button" onclick={() => startTransitionPhase('extend')} class="btn-outline min-h-[42px] px-3 text-xs">
              Extend Block
            </button>
          </div>
        </section>
      {/if}

      {#if !activeBlockEntry || showWizard}
      <!-- Stepper pills -->
      <div class="flex gap-1 overflow-x-auto pb-1">
        {#each ([
          { s: 1, l: '1. Target' },
          { s: 2, l: '2. Dates' },
          { s: 3, l: '3. Volume' },
          { s: 4, l: '4. Others' },
          { s: 5, l: '5. Gear' },
          { s: 6, l: '6. Review' },
        ] as const) as item (item.s)}
          <button
            type="button"
            onclick={() => {
              if (item.s === 6 && !plan) generate();
              else wizardStep = item.s;
            }}
            class="shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold cursor-pointer {wizardStep === item.s
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
          >
            {item.l}
          </button>
        {/each}
      </div>

      {#if wizardStep === 1}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <div>
            <h2 class="text-sm font-bold">1. Priority Muscle Groups (Max 2) &amp; Regional Emphasis</h2>
            <p class="text-[11px] text-[var(--text-muted)]">Select up to 2 priority muscles per mesocycle (1 primary, 1 optional secondary). All remaining muscles stay scheduled at maintenance volume.</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Primary priority</p>
              <SelectTrigger valueLabel={targetMuscleMeta?.name ?? targetMuscle} onclick={() => (musclePickerOpen = true)} />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Primary region</p>
              <SelectTrigger valueLabel={regionEmphasis ? regionEmphasis.replaceAll('_', ' ') : 'Balanced'} onclick={() => (regionPickerOpen = true)} />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Secondary priority (opt.)</p>
              <SelectTrigger valueLabel={secondaryMuscleMeta?.name ?? 'None'} onclick={() => (secondaryMusclePickerOpen = true)} />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Secondary region</p>
              <SelectTrigger
                valueLabel={secondaryMuscle ? (secondaryRegionEmphasis ? secondaryRegionEmphasis.replaceAll('_', ' ') : 'Balanced') : 'Select secondary first'}
                onclick={() => {
                  if (secondaryMuscle) secondaryRegionPickerOpen = true;
                }}
              />
            </div>
          </div>
          <input
            bind:value={weakPointNotes}
            placeholder="Biomechanical or weak-point notes (e.g. lengthened-partial emphasis)"
            class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
          />
          <button type="button" onclick={() => (wizardStep = 2)} class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">
            Next: Mesocycle &amp; Deload →
          </button>
        </section>

      {:else if wizardStep === 2}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <h2 class="text-sm font-bold">2. Mesocycle Length, Deload Microcycle &amp; Start Date</h2>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Mesocycle weeks (4–8)</p>
              <NumberStepper min={4} max={8} step={1} value={blockWeeks} onchange={(v) => (blockWeeks = v)} ariaLabel="Block weeks" />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Start date</p>
              <SelectTrigger valueLabel={startDate} onclick={() => (datePickerOpen = true)} />
            </div>
          </div>
          <Switch checked={deloadEnabled} label="Include terminal deload microcycle (~50% volume, RIR 4)" onchange={(v) => (deloadEnabled = v)} />
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick={() => (wizardStep = 1)} class="min-h-[44px] rounded-2xl border border-[var(--border)] text-xs font-semibold cursor-pointer">← Back</button>
            <button type="button" onclick={() => (wizardStep = 3)} class="min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer">Next: Volume →</button>
          </div>
        </section>

      {:else if wizardStep === 3}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <h2 class="text-sm font-bold">3. Priority Frequency &amp; Set Progression</h2>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Target days/wk (3–6)</p>
              <NumberStepper min={3} max={6} step={1} value={targetDaysPerWeek} onchange={(v) => (targetDaysPerWeek = v)} ariaLabel="Target days per week" />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Exercises/session (1–4)</p>
              <NumberStepper min={1} max={4} step={1} value={exercisesPerSession} onchange={(v) => (exercisesPerSession = v)} ariaLabel="Exercises per session" />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Week 1 sets/ex</p>
              <NumberStepper min={1} max={5} step={1} value={startingSetsPerExercise} onchange={(v) => (startingSetsPerExercise = v)} ariaLabel="Starting sets" />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Week 2+ sets/ex</p>
              <NumberStepper min={1} max={6} step={1} value={progressionSetsPerExercise} onchange={(v) => (progressionSetsPerExercise = v)} ariaLabel="Progression sets" />
            </div>
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Sessions per day</p>
            <div class="grid grid-cols-2 gap-2">
              {#each ([1, 2] as const) as spd (spd)}
                <button
                  type="button"
                  onclick={() => (sessionsPerDay = spd)}
                  class="min-h-[40px] rounded-xl border text-xs font-semibold cursor-pointer {sessionsPerDay === spd
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                >
                  {spd === 1 ? '1 session / day' : '2 sessions / day (AM + PM)'}
                </button>
              {/each}
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick={() => (wizardStep = 2)} class="min-h-[44px] rounded-2xl border border-[var(--border)] text-xs font-semibold cursor-pointer">← Back</button>
            <button type="button" onclick={() => (wizardStep = 4)} class="min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer">Next: Other Muscles →</button>
          </div>
        </section>

      {:else if wizardStep === 4}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <h2 class="text-sm font-bold">4. Other Muscles (Maintain vs Drop)</h2>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Other muscles frequency (x/week)</p>
            <NumberStepper min={1} max={3} step={1} value={otherMuscleFrequency} onchange={(v) => (otherMuscleFrequency = v)} ariaLabel="Other muscle frequency" />
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1.5">Tap muscles allowed to drop (unselected = maintain at MV–MEV)</p>
            <div class="flex flex-wrap gap-1.5">
              {#each MUSCLE_GROUPS.filter((m) => !priorityMuscles.includes(m.slug)) as m (m.slug)}
                {@const dropped = dropMuscles.includes(m.slug)}
                <button
                  type="button"
                  onclick={() => toggleDropMuscle(m.slug)}
                  class="rounded-full border px-3 py-1 text-xs font-medium cursor-pointer {dropped
                    ? 'border-[var(--warn)]/60 bg-[var(--warn)]/15 text-[var(--warn)]'
                    : 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'}"
                >
                  {m.name} {dropped ? '(Drop)' : '(Maintain)'}
                </button>
              {/each}
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick={() => (wizardStep = 3)} class="min-h-[44px] rounded-2xl border border-[var(--border)] text-xs font-semibold cursor-pointer">← Back</button>
            <button type="button" onclick={() => (wizardStep = 5)} class="min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer">Next: Gear &amp; Time →</button>
          </div>
        </section>

      {:else if wizardStep === 5}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
          <h2 class="text-sm font-bold">5. Available Days, Time &amp; Equipment</h2>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Days/week (3–7)</p>
              <NumberStepper min={3} max={7} step={1} value={daysAvailable} onchange={(v) => (daysAvailable = v)} ariaLabel="Days available" />
            </div>
            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Minutes/session</p>
              <NumberStepper min={20} max={120} step={5} value={minutesPerSession} onchange={(v) => (minutesPerSession = v)} ariaLabel="Minutes per session" />
            </div>
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Equipment ({selectedEquipment.length} selected)</p>
            <SelectTrigger
              valueLabel={selectedEquipment.length > 0 ? selectedEquipment.map((e) => EQUIPMENT_LABELS[e]).slice(0, 3).join(', ') + (selectedEquipment.length > 3 ? ` +${selectedEquipment.length - 3}` : '') : 'All equipment'}
              onclick={() => (equipPickerOpen = true)}
            />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick={() => (wizardStep = 4)} class="min-h-[44px] rounded-2xl border border-[var(--border)] text-xs font-semibold cursor-pointer">← Back</button>
            <button type="button" onclick={() => generate(false)} class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer">Generate Block →</button>
          </div>
        </section>

      {:else if wizardStep === 6 && plan}
        <section class="space-y-3">
          {#if plan.warnings.length > 0}
            <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-3.5 text-xs text-[var(--warn)] space-y-2">
              {#each plan.warnings as w, i (i)}
                <p class="font-semibold">⚠ {w}</p>
              {/each}
              {#each plan.alternatives as alt, i (i)}
                <p class="text-[var(--text-muted)]">Tip: {alt}</p>
              {/each}
              <div class="flex gap-2 pt-1">
                <button type="button" onclick={applyQuickFix} class="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text)] font-semibold cursor-pointer">
                  Auto-fix volume
                </button>
                {#if !plan.overMrvOverrideActive}
                  <button type="button" onclick={() => generate(true)} class="px-3 py-1.5 rounded-xl bg-[var(--warn)] text-[var(--accent-fg)] font-bold cursor-pointer">
                    Override MRV warning
                  </button>
                {/if}
              </div>
            </div>
          {/if}

          <div class="flex items-center justify-between gap-2">
            <div class="flex gap-1 overflow-x-auto">
              {#each plan.weeks as wk (wk.weekNumber)}
                <button
                  type="button"
                  onclick={() => (activeBlockWeek = wk.weekNumber)}
                  class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer {activeBlockWeek === wk.weekNumber
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
                >
                  W{wk.weekNumber}{wk.isDeload ? ' (Deload)' : ''}
                </button>
              {/each}
            </div>
            <button type="button" onclick={() => (showEndSummary = !showEndSummary)} class="shrink-0 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer">
              {showEndSummary ? 'Hide summary' : 'End summary'}
            </button>
          </div>

          {#if showEndSummary && endSummary}
            <div class="rounded-3xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 space-y-1.5 text-xs">
              <p class="font-bold text-[var(--accent)]">Block Summary &amp; Next-Step Recommendation</p>
              <p>Total planned sets: <span class="font-bold">{endSummary.totalPlannedSets}</span> ({endSummary.targetMuscleTotalSets} for {plan.targetMuscle})</p>
              <p class="text-[var(--text)]">{endSummary.recommendationText}</p>
            </div>
          {/if}

          {#each plan.weeks.filter((w) => w.weekNumber === activeBlockWeek) as wk (wk.weekNumber)}
            <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
              <p class="text-xs font-semibold text-[var(--text-muted)]">
                Week {wk.weekNumber} · Target RIR {wk.targetRir} · Volume vs Landmarks:
              </p>
              <div class="flex flex-wrap gap-1.5">
                {#each Object.entries(wk.weeklySetsByMuscle) as [m, sets] (m)}
                  {@const lm = landmarks[m as MuscleSlug]}
                  <span class="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] px-2 py-0.5 text-[11px] tabular-nums">
                    {m}: <strong>{sets}</strong> <span class="text-[var(--text-subtle)]">({lm?.mev ?? 0}–{lm?.mrv ?? 20})</span>
                  </span>
                {/each}
              </div>
            </div>

            {#each wk.sessions as sess, sIdx (sess.dayIndex + '-' + sess.sessionIndex)}
              <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <p class="text-xs font-bold text-[var(--accent)]">{sess.label}</p>
                {#each sess.exercises as ex, eIdx (ex.exerciseId + eIdx)}
                  <div class="flex items-center justify-between gap-2 text-xs py-1 border-t border-[var(--border)]/40">
                    <span class="font-medium truncate">{ex.exerciseName}</span>
                    <div class="flex items-center gap-1.5 shrink-0 tabular-nums text-[var(--text-muted)]">
                      <span>{ex.repRange[0]}–{ex.repRange[1]} @ RIR {ex.targetRir}</span>
                      <button type="button" onclick={() => editSlotSets(wk.weekNumber - 1, sIdx, eIdx, ex.sets - 1)} class="h-6 w-6 rounded border border-[var(--border)] cursor-pointer">-</button>
                      <span class="font-bold text-[var(--text)] w-8 text-center">{ex.sets}s</span>
                      <button type="button" onclick={() => editSlotSets(wk.weekNumber - 1, sIdx, eIdx, ex.sets + 1)} class="h-6 w-6 rounded border border-[var(--border)] cursor-pointer">+</button>
                    </div>
                  </div>
                {/each}
              </div>
            {/each}
          {/each}

          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick={() => generate(allowOverMrvOverride)} class="min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer">
              Regenerate
            </button>
            <button type="button" onclick={startBlockInLogger} class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs cursor-pointer">
              Start block
            </button>
          </div>
        </section>
      {/if}
      {/if}

      {#if blockHistory.length > 0}
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Past Specialization Blocks</h2>
          {#each blockHistory as hb (hb.id)}
            {@const hbProg = computeBlockProgress(hb)}
            <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-xs font-bold truncate">{hb.name}</p>
                <p class="text-[11px] text-[var(--text-muted)] capitalize">
                  {hb.status} · {hbProg.doneSessions}/{hbProg.totalSessions} sessions
                </p>
              </div>
              <button
                type="button"
                onclick={() => {
                  plan = hb.plan;
                  wizardStep = 6;
                  showWizard = true;
                }}
                class="btn-secondary px-2.5 py-1.5 text-[11px] shrink-0"
              >
                Inspect
              </button>
            </div>
          {/each}
        </section>
      {/if}
    {/if}

  {:else if tab === 'landmarks'}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-bold">Volume Landmarks (sets/wk)</h2>
          <p class="text-[11px] text-[var(--text-muted)]">Starting points only (not medical advice).</p>
        </div>
        <div class="flex gap-1">
          {#each (['beginner', 'intermediate', 'advanced'] as const) as lvl (lvl)}
            <button
              type="button"
              onclick={async () => {
                expLevel = lvl;
                landmarks = getDefaultLandmarks(lvl);
                await saveEngineState();
              }}
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer {expLevel === lvl
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'border border-[var(--border)] text-[var(--text-muted)]'}"
            >
              {lvl.slice(0, 3)}
            </button>
          {/each}
        </div>
      </div>
      <div class="space-y-2">
        {#each MUSCLE_GROUPS as m (m.slug)}
          {@const lm = landmarks[m.slug]}
          <div class="grid grid-cols-5 gap-1.5 items-center text-xs">
            <span class="font-medium truncate">{m.name}</span>
            <input type="text" inputmode="numeric" value={lm.mv} onchange={(e) => { lm.mv = Number(e.currentTarget.value) || lm.mv; void saveEngineState(); }} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-center tabular-nums" aria-label="{m.name} MV" />
            <input type="text" inputmode="numeric" value={lm.mev} onchange={(e) => { lm.mev = Number(e.currentTarget.value) || lm.mev; void saveEngineState(); }} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-center tabular-nums" aria-label="{m.name} MEV" />
            <input type="text" inputmode="numeric" value={lm.mav} onchange={(e) => { lm.mav = Number(e.currentTarget.value) || lm.mav; void saveEngineState(); }} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-center tabular-nums" aria-label="{m.name} MAV" />
            <input type="text" inputmode="numeric" value={lm.mrv} onchange={(e) => { lm.mrv = Number(e.currentTarget.value) || lm.mrv; void saveEngineState(); }} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-center tabular-nums" aria-label="{m.name} MRV" />
          </div>
        {/each}
      </div>
    </section>

  {:else}
    {#if !engineUnlocked}
      <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-6 text-center text-sm text-[var(--text-muted)]">
        Adaptive training engine is not unlocked on your plan.
      </div>
    {:else}
      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <h2 class="text-sm font-bold">Weekly Muscle Autoregulation</h2>
        <SelectTrigger valueLabel={MUSCLE_GROUPS.find((m) => m.slug === fbMuscle)?.name ?? fbMuscle} onclick={() => (fbMusclePickerOpen = true)} />
        <div class="grid grid-cols-2 gap-3">
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Soreness (1–5)</p>
            <NumberStepper min={1} max={5} step={1} value={fbSoreness} onchange={(v) => (fbSoreness = v)} ariaLabel="Soreness" />
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Pump (1–5)</p>
            <NumberStepper min={1} max={5} step={1} value={fbPump} onchange={(v) => (fbPump = v)} ariaLabel="Pump" />
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Joint pain (1–5)</p>
            <NumberStepper min={1} max={5} step={1} value={fbPain} onchange={(v) => (fbPain = v)} ariaLabel="Joint pain" />
          </div>
          <div>
            <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Missed exercises</p>
            <NumberStepper min={0} max={5} step={1} value={fbMissed} onchange={(v) => (fbMissed = v)} ariaLabel="Missed exercises" />
          </div>
        </div>
        <div class="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5 space-y-1">
          <p class="text-xs font-bold uppercase text-[var(--accent)]">
            Decision: {autoregDecision.action.replaceAll('_', ' ')} ({autoregDecision.setDelta >= 0 ? `+${autoregDecision.setDelta}` : autoregDecision.setDelta} sets)
          </p>
          <p class="text-xs text-[var(--text)]">{autoregDecision.reason}</p>
          {#if autoregDecision.overMrvWarning}
            <p class="text-xs font-semibold text-[var(--warn)]">⚠ {autoregDecision.overMrvWarning}</p>
          {/if}
        </div>
      </section>
    {/if}
  {/if}

  <p class="px-2 text-[11px] text-center text-[var(--text-subtle)]">
    Adaptive training recommendations are educational guidance, not medical advice.
  </p>
</div>

<PickerSheet
  open={musclePickerOpen}
  title="Primary priority muscle"
  value={targetMuscle}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onSelect={(v) => {
    const slug = v as MuscleSlug;
    targetMuscle = slug;
    if (secondaryMuscle === slug) {
      secondaryMuscle = null;
      secondaryRegionEmphasis = '';
    }
    dropMuscles = dropMuscles.filter((m) => m !== slug);
    regionEmphasis = '';
  }}
  onClose={() => (musclePickerOpen = false)}
/>

<PickerSheet
  open={secondaryMusclePickerOpen}
  title="Secondary priority muscle"
  value={secondaryMuscle ?? ''}
  options={[
    { value: '', label: 'None (1 priority muscle)' },
    ...MUSCLE_GROUPS.filter((m) => m.slug !== targetMuscle).map((m) => ({ value: m.slug, label: m.name })),
  ]}
  onSelect={(v) => {
    secondaryMuscle = v ? (v as MuscleSlug) : null;
    if (secondaryMuscle) {
      dropMuscles = dropMuscles.filter((m) => m !== secondaryMuscle);
    }
    secondaryRegionEmphasis = '';
  }}
  onClose={() => (secondaryMusclePickerOpen = false)}
/>

<PickerSheet
  open={regionPickerOpen}
  title="Primary regional emphasis"
  value={regionEmphasis}
  options={[
    { value: '', label: 'Balanced (all regions)' },
    ...(targetMuscleMeta?.regions ?? []).map((r) => ({ value: r, label: r.replaceAll('_', ' ') })),
  ]}
  onSelect={(v) => (regionEmphasis = v)}
  onClose={() => (regionPickerOpen = false)}
/>

<PickerSheet
  open={secondaryRegionPickerOpen}
  title="Secondary regional emphasis"
  value={secondaryRegionEmphasis}
  options={[
    { value: '', label: 'Balanced (all regions)' },
    ...(secondaryMuscleMeta?.regions ?? []).map((r) => ({ value: r, label: r.replaceAll('_', ' ') })),
  ]}
  onSelect={(v) => (secondaryRegionEmphasis = v)}
  onClose={() => (secondaryRegionPickerOpen = false)}
/>

<PickerSheet
  open={equipPickerOpen}
  title="Available equipment"
  multiple={true}
  values={selectedEquipment}
  options={(Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]).map((eq) => ({
    value: eq,
    label: EQUIPMENT_LABELS[eq],
  }))}
  onApply={(vals) => {
    selectedEquipment = vals as EquipmentSlug[];
    void liftingState.setMyEquipment(selectedEquipment);
  }}
  onClose={() => (equipPickerOpen = false)}
/>

<DatePickerSheet
  open={datePickerOpen}
  value={startDate}
  onSelect={(d) => (startDate = d)}
  onClose={() => (datePickerOpen = false)}
/>

<PickerSheet
  open={fbMusclePickerOpen}
  title="Review muscle"
  value={fbMuscle}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onSelect={(v) => (fbMuscle = v as MuscleSlug)}
  onClose={() => (fbMusclePickerOpen = false)}
/>
