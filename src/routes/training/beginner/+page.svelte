<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import PickerSheet from '../../../components/ui/PickerSheet.svelte';
  import WorkoutSubNav from '../../../components/WorkoutSubNav.svelte';
  import { BUILTIN_EXERCISES } from '#lib/exercises/catalog';
  import type { EquipmentSlug } from '#lib/exercises/types';
  import { getPlatform } from '#lib/platform';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import {
    type BeginnerEquipmentProfile,
    type BeginnerExperience,
    type BeginnerGoal,
    type BeginnerPlanResult,
    DAY_NAMES,
    findPatternCandidates,
    generateBeginnerPlan,
    type MovementPattern,
  } from '#lib/training/index';

  const catalog = BUILTIN_EXERCISES;

  let step = $state<1 | 2 | 3>(1);
  let experience = $state<BeginnerExperience>('never_trained');
  let goal = $state<BeginnerGoal>('build_muscle');
  let daysPerWeek = $state(3);
  let allowOverFourDays = $state(false);
  let sessionMinutes = $state<30 | 45 | 60 | 75>(45);
  let equipmentProfile = $state<BeginnerEquipmentProfile>('full_gym');
  let injuries = $state<string[]>([]);
  let stepTarget = $state(8000);
  let cardioMinutesTarget = $state(90);

  let plan = $state<BeginnerPlanResult | null>(null);
  let saving = $state(false);

  // Swap picker
  let swapOpen = $state(false);
  let swapDayIdx = $state(0);
  let swapSlotIdx = $state(0);
  let swapPattern = $state<MovementPattern>('squat');

  onMount(async () => {
    await Promise.all([liftingState.ensureLoaded(), weeklyPlanState.ensureLoaded()]);
  });

  function toggleInjury(slug: string) {
    void getPlatform().haptics.impact('light');
    if (injuries.includes(slug)) {
      injuries = injuries.filter((x) => x !== slug);
    } else {
      injuries = [...injuries, slug];
    }
  }

  function buildPreview() {
    void getPlatform().haptics.impact('medium');
    plan = generateBeginnerPlan(catalog, {
      experience,
      goal,
      daysPerWeek,
      allowOverFourDays,
      sessionMinutes,
      equipmentProfile,
      injuries,
    });
    step = 3;
  }

  const swapOptions = $derived.by(() => {
    if (!swapOpen) return [];
    const allowedMap: Record<BeginnerEquipmentProfile, EquipmentSlug[]> = {
      full_gym: [
        'barbell',
        'ez-bar',
        'trap-bar',
        'dumbbell',
        'kettlebell',
        'cable',
        'selectorized-machine',
        'plate-loaded-machine',
        'smith-machine',
        'resistance-band',
        'bodyweight',
        'bench',
        'pull-up-bar',
        'dip-station',
      ],
      dumbbells_only: ['dumbbell', 'bench', 'bodyweight'],
      bands_bodyweight: ['resistance-band', 'bodyweight', 'pull-up-bar'],
    };
    const candidates = findPatternCandidates(
      catalog,
      swapPattern,
      new Set(allowedMap[equipmentProfile]),
      injuries,
      new Set(),
    );
    return candidates.slice(0, 25).map((ex) => ({
      value: ex.id,
      label: liftingState.displayName(ex),
      subtitle: `${ex.primary_muscle} · ${ex.equipment.join(', ')}`,
    }));
  });

  function openSwap(dayIdx: number, slotIdx: number, pattern: MovementPattern) {
    swapDayIdx = dayIdx;
    swapSlotIdx = slotIdx;
    swapPattern = pattern;
    swapOpen = true;
  }

  function applySwap(exerciseId: string) {
    if (!plan) return;
    const replacement = catalog.find((e) => e.id === exerciseId);
    if (!replacement) return;
    const nextDays = plan.days.map((d, di) => {
      if (di !== swapDayIdx) return d;
      return {
        ...d,
        exercises: d.exercises.map((s, si) => (si === swapSlotIdx ? { ...s, exercise: replacement } : s)),
      };
    });
    plan = { ...plan, days: nextDays };
    void getPlatform().haptics.impact('light');
  }

  async function startPlan() {
    if (!plan || saving) return;
    saving = true;
    try {
      for (const day of [1, 2, 3, 4, 5, 6, 7] as const) {
        await weeklyPlanState.setDayAssignment(day, 'rest', null, 'Rest');
      }
      for (const day of plan.days) {
        const routine = await liftingState.saveRoutine({
          name: `${day.name} (Beginner)`,
          notes: `${plan.splitName} · ${day.exercises[0]?.firstSessionNote ?? ''}`,
          folder: 'Beginner Plan',
          items: day.exercises.map((slot) => ({
            exercise_id: slot.exercise.id,
            target_sets: slot.sets,
            target_rep_range: [slot.repMin, slot.repMax],
            rest_seconds: slot.restSeconds,
            notes: slot.firstSessionNote,
          })),
        });
        await weeklyPlanState.setDayAssignment(day.dayOfWeek, 'routine', routine.id, routine.name);
      }
      await weeklyPlanState.setTargets({
        workoutsPerWeek: plan.usedDaysPerWeek,
        cardioMinutesPerWeek: cardioMinutesTarget,
        dailyStepsTarget: stepTarget,
      });
      void getPlatform().haptics.impact('success');
      await goto(resolve('/workout/plan'));
    } finally {
      saving = false;
    }
  }
</script>

<div class="max-w-md mx-auto px-4 pt-3 pb-28 space-y-4">
  <WorkoutSubNav />

  <header class="flex items-center justify-between">
    <div>
      <p class="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Step {step} of 3</p>
      <h1 class="text-xl font-bold tracking-tight">Beginner Plan Builder</h1>
    </div>
    {#if step > 1}
      <button
        type="button"
        onclick={() => (step = (step - 1) as 1 | 2)}
        class="h-9 px-3 rounded-xl border border-[var(--border)] text-xs font-semibold"
      >
        Back
      </button>
    {/if}
  </header>

  {#if step === 1}
    <section class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-4">
      <div>
        <h2 class="text-sm font-semibold">Your experience</h2>
        <div class="grid grid-cols-2 gap-2 mt-2">
          {#each [
            { v: 'never_trained', l: 'Never trained' },
            { v: 'under_1_year', l: 'Under 1 year' },
            { v: '1_to_3_years', l: '1–3 years' },
            { v: '3_plus_years', l: '3+ years' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (experience = opt.v as BeginnerExperience)}
              class="h-11 px-3 rounded-2xl text-xs font-semibold border transition {experience === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {opt.l}
            </button>
          {/each}
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold">Main training goal</h2>
        <div class="grid grid-cols-2 gap-2 mt-2">
          {#each [
            { v: 'build_muscle', l: 'Build muscle' },
            { v: 'get_stronger', l: 'Get stronger' },
            { v: 'lose_fat', l: 'Lose fat' },
            { v: 'general_fitness', l: 'General fitness' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (goal = opt.v as BeginnerGoal)}
              class="h-11 px-3 rounded-2xl text-xs font-semibold border transition {goal === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {opt.l}
            </button>
          {/each}
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold">Equipment available</h2>
        <div class="grid grid-cols-1 gap-2 mt-2">
          {#each [
            { v: 'full_gym', l: 'Full gym (barbells, machines, cables, dumbbells)' },
            { v: 'dumbbells_only', l: 'Home dumbbells + bench' },
            { v: 'bands_bodyweight', l: 'Resistance bands + bodyweight' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (equipmentProfile = opt.v as BeginnerEquipmentProfile)}
              class="min-h-11 px-3 py-2 rounded-2xl text-xs font-semibold text-left border transition {equipmentProfile === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {opt.l}
            </button>
          {/each}
        </div>
      </div>

      <button
        type="button"
        onclick={() => (step = 2)}
        class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm"
      >
        Next: Schedule & Safety
      </button>
    </section>
  {:else if step === 2}
    <section class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-4">
      <div>
        <h2 class="text-sm font-semibold">Training days per week</h2>
        <div class="grid grid-cols-5 gap-2 mt-2">
          {#each [2, 3, 4, 5, 6] as d (d)}
            <button
              type="button"
              onclick={() => (daysPerWeek = d)}
              class="h-11 rounded-2xl text-sm font-bold border {daysPerWeek === d
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {d}d
            </button>
          {/each}
        </div>
        {#if daysPerWeek >= 5}
          <div class="mt-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs space-y-2">
            <p class="text-amber-300">We recommend 3–4 days/week for beginners so your joints and recovery keep up.</p>
            <label class="flex items-center gap-2 text-[var(--text-muted)]">
              <input type="checkbox" bind:checked={allowOverFourDays} />
              Keep {daysPerWeek} days anyway
            </label>
          </div>
        {/if}
      </div>

      <div>
        <h2 class="text-sm font-semibold">Session length</h2>
        <div class="grid grid-cols-4 gap-2 mt-2">
          {#each [30, 45, 60, 75] as mins (mins)}
            <button
              type="button"
              onclick={() => (sessionMinutes = mins as 30 | 45 | 60 | 75)}
              class="h-11 rounded-2xl text-xs font-semibold border {sessionMinutes === mins
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {mins}m
            </button>
          {/each}
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold">Anything to work around? (optional)</h2>
        <div class="flex flex-wrap gap-2 mt-2">
          {#each [
            { v: 'lower_back', l: 'Lower back' },
            { v: 'knee', l: 'Knees' },
            { v: 'shoulder', l: 'Shoulders' },
            { v: 'elbow', l: 'Elbows' },
            { v: 'wrist', l: 'Wrists' },
          ] as inj (inj.v)}
            <button
              type="button"
              onclick={() => toggleInjury(inj.v)}
              class="h-9 px-3 rounded-full text-xs font-semibold border {injuries.includes(inj.v)
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {inj.l}
            </button>
          {/each}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="text-xs text-[var(--text-muted)]">Daily step goal</span>
          <input
            type="text"
            inputmode="numeric"
            bind:value={stepTarget}
            class="mt-1 w-full h-11 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] text-sm font-semibold"
          />
        </label>
        <label class="block">
          <span class="text-xs text-[var(--text-muted)]">Weekly cardio (min)</span>
          <input
            type="text"
            inputmode="numeric"
            bind:value={cardioMinutesTarget}
            class="mt-1 w-full h-11 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] text-sm font-semibold"
          />
        </label>
      </div>

      <button
        type="button"
        onclick={buildPreview}
        class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm"
      >
        Preview My Plan
      </button>
    </section>
  {:else if plan}
    <section class="space-y-3">
      <div class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-2">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-bold">{plan.splitName}</h2>
          <span class="text-xs px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">
            Deload every {plan.deloadFrequencyWeeks}w
          </span>
        </div>
        {#if plan.overFourDaysWarning}
          <p class="text-xs text-amber-300">{plan.overFourDaysWarning}</p>
        {/if}
        <p class="text-xs text-[var(--text-muted)]">{plan.safetyNote}</p>
      </div>

      <div class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-1.5">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">First Workout Guide</h3>
        <p class="text-xs text-[var(--text-muted)]">
          Start with an empty bar or light dumbbells, add small weight until 3–4 reps feel left in the tank (RIR 3–4), and focus on smooth form.
        </p>
      </div>

      {#each plan.days as day, di (day.dayIndex)}
        <div class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-2.5">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-bold">{day.name}</h3>
              <p class="text-[11px] text-[var(--text-muted)]">{DAY_NAMES[day.dayOfWeek - 1]} · ~{day.estimatedMinutes} min</p>
            </div>
            <span class="text-xs text-[var(--text-muted)]">{day.exercises.length} exercises</span>
          </div>

          <div class="space-y-2">
            {#each day.exercises as slot, si (slot.exercise.id + si)}
              <div class="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] px-3 py-2.5">
                <div class="min-w-0">
                  <div class="text-xs font-semibold truncate">{liftingState.displayName(slot.exercise)}</div>
                  <div class="text-[11px] text-[var(--text-muted)]">
                    {slot.sets} × {slot.repMin}–{slot.repMax} reps · RIR {slot.targetRir} · {slot.restSeconds}s rest
                  </div>
                </div>
                <button
                  type="button"
                  onclick={() => openSwap(di, si, slot.pattern)}
                  class="shrink-0 h-8 px-2.5 rounded-xl border border-[var(--border)] text-[11px] font-semibold"
                >
                  Swap
                </button>
              </div>
            {/each}
          </div>
        </div>
      {/each}

      <button
        type="button"
        disabled={saving}
        onclick={startPlan}
        class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-50"
      >
        {saving ? 'Saving routines & weekly schedule...' : 'Start This Plan'}
      </button>
    </section>
  {/if}
</div>

<PickerSheet
  open={swapOpen}
  title="Swap exercise"
  options={swapOptions}
  value={plan?.days[swapDayIdx]?.exercises[swapSlotIdx]?.exercise.id ?? ''}
  onSelect={applySwap}
  onClose={() => (swapOpen = false)}
/>
