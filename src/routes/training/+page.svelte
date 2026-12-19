<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { authState } from '#lib/auth/auth.svelte';
  import { MUSCLE_GROUPS, type MuscleSlug, type WorkoutRoutineRecord } from '#lib/exercises/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import {
    evaluateMuscleAutoregulation,
    type ExperienceLevel,
    generateSpecializationBlock,
    getDefaultLandmarks,
    type SpecializationPlan,
    type VolumeLandmarkMap,
  } from '#lib/training/index';
  import { uuid } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';
  import PickerSheet from '../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../components/ui/SelectTrigger.svelte';

  let tab = $state<'generator' | 'landmarks' | 'autoregulate'>('generator');
  let musclePickerOpen = $state(false);
  let regionPickerOpen = $state(false);
  let fbMusclePickerOpen = $state(false);
  let expLevel = $state<ExperienceLevel>('intermediate');
  let landmarks = $state<VolumeLandmarkMap>(getDefaultLandmarks('intermediate'));

  // Generator inputs
  let targetMuscle = $state<MuscleSlug>('chest');
  let regionEmphasis = $state('upper_chest');
  let blockWeeks = $state(5);
  let targetDaysPerWeek = $state(4);
  let exercisesPerSession = $state(2);
  let daysAvailable = $state(5);
  let otherMuscleFrequency = $state(2);
  let weakPointNotes = $state('');
  let plan = $state<SpecializationPlan | null>(null);
  let activeBlockWeek = $state(1);

  // Autoregulation feedback inputs
  let fbMuscle = $state<MuscleSlug>('chest');
  let fbSoreness = $state(2);
  let fbPump = $state(4);
  let fbPain = $state(1);
  let fbRepDelta = $state(1);
  let fbMissed = $state(0);

  onMount(() => {
    void liftingState.ensureLoaded();
  });

  const targetMuscleMeta = $derived(MUSCLE_GROUPS.find((m) => m.slug === targetMuscle));
  const autoregDecision = $derived(
    evaluateMuscleAutoregulation({
      muscle: fbMuscle,
      soreness: fbSoreness,
      pump: fbPump,
      jointPain: fbPain,
      repDelta: fbRepDelta,
      loadDeltaKg: 0,
      missedExercises: fbMissed,
      rirDrift: 0,
    }),
  );

  function generate() {
    plan = generateSpecializationBlock({
      targetMuscle,
      regionEmphasis: regionEmphasis || undefined,
      blockWeeks,
      targetDaysPerWeek,
      exercisesPerSession,
      sessionsPerDay: 1,
      availableEquipment: liftingState.myEquipment,
      currentWeeklyVolume: liftingState.weeklyHardSets,
      otherMuscleFrequency,
      daysAvailable,
      weakPointNotes,
      landmarks,
      catalog: liftingState.allExercises,
    });
    activeBlockWeek = 1;
    appState.toast('Specialization block generated', 'success');
  }

  async function startBlockInLogger() {
    if (!plan) return;
    const wk = plan.weeks[0];
    if (!wk) return;
    const uid = authState.user?.id ?? 'local-user';
    const now = new Date().toISOString();
    const newRoutines: WorkoutRoutineRecord[] = wk.sessions.map((s) => ({
      id: uuid(),
      user_id: uid,
      name: `${plan?.targetMuscle.toUpperCase()} Spec · ${s.label}`,
      items: s.exercises.map((e) => ({
        exercise_id: e.exerciseId,
        target_sets: e.sets,
        target_rep_range: e.repRange,
      })),
      updated_at: now,
      deleted_at: null,
    }));
    liftingState.routines = [...newRoutines, ...liftingState.routines];
    appState.toast(`Pushed ${newRoutines.length} block routines to Lift`, 'success');
  }
</script>

<div class="space-y-5">
  <header class="flex items-center gap-2.5">
    <a
      href={resolve('/lift')}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
      aria-label="Back to Lift"
    >
      <Icon name="chevron-left" size={18} />
    </a>
    <div>
      <h1 class="text-xl font-bold tracking-tight">Training Engine</h1>
      <p class="text-xs text-[var(--text-muted)]">Volume landmarks, autoregulation, and specialization blocks.</p>
    </div>
  </header>

  <div class="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    <button type="button" onclick={() => (tab = 'generator')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'generator' ? 'bg-[var(--accent)] text-zinc-950' : 'text-[var(--text-muted)]'}">Specialize</button>
    <button type="button" onclick={() => (tab = 'landmarks')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'landmarks' ? 'bg-[var(--accent)] text-zinc-950' : 'text-[var(--text-muted)]'}">Landmarks</button>
    <button type="button" onclick={() => (tab = 'autoregulate')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'autoregulate' ? 'bg-[var(--accent)] text-zinc-950' : 'text-[var(--text-muted)]'}">Feedback</button>
  </div>

  {#if tab === 'generator'}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="grid grid-cols-2 gap-2.5">
        <SelectTrigger
          label="Target muscle"
          valueLabel={targetMuscleMeta?.name ?? targetMuscle}
          onclick={() => (musclePickerOpen = true)}
        />
        <SelectTrigger
          label="Region emphasis"
          valueLabel={regionEmphasis ? regionEmphasis.replace(/_/g, ' ') : 'Balanced'}
          onclick={() => (regionPickerOpen = true)}
        />
      </div>

      <div class="grid grid-cols-4 gap-2">
        <div>
          <label for="sp-wks" class="block text-[10px] text-[var(--text-subtle)] mb-1">Weeks (4–8)</label>
          <input id="sp-wks" type="number" min="4" max="8" bind:value={blockWeeks} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums" />
        </div>
        <div>
          <label for="sp-td" class="block text-[10px] text-[var(--text-subtle)] mb-1">Target d/wk</label>
          <input id="sp-td" type="number" min="3" max="6" bind:value={targetDaysPerWeek} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums" />
        </div>
        <div>
          <label for="sp-ex" class="block text-[10px] text-[var(--text-subtle)] mb-1">Ex / sess</label>
          <input id="sp-ex" type="number" min="1" max="4" bind:value={exercisesPerSession} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums" />
        </div>
        <div>
          <label for="sp-da" class="block text-[10px] text-[var(--text-subtle)] mb-1">Days avail</label>
          <input id="sp-da" type="number" min="3" max="7" bind:value={daysAvailable} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums" />
        </div>
      </div>

      <input bind:value={weakPointNotes} placeholder="Weak-point notes (optional)" class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />

      <button type="button" onclick={generate} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm cursor-pointer">
        Generate specialization block
      </button>
    </section>

    {#if plan}
      {#if plan.warnings.length > 0}
        <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-3.5 space-y-1 text-xs">
          {#each plan.warnings as w (w)}
            <p class="text-[var(--warn)] font-medium">⚠ {w}</p>
          {/each}
          {#each plan.alternatives as alt (alt)}
            <p class="text-[var(--text-muted)]">Suggestion: {alt}</p>
          {/each}
        </div>
      {/if}

      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex gap-1 overflow-x-auto">
            {#each plan.weeks as wk (wk.weekNumber)}
              <button
                type="button"
                onclick={() => (activeBlockWeek = wk.weekNumber)}
                class="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer {activeBlockWeek === wk.weekNumber
                  ? 'bg-[var(--accent)] text-zinc-950'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
              >
                W{wk.weekNumber}{wk.isDeload ? ' (Deload)' : ''}
              </button>
            {/each}
          </div>
          <button
            type="button"
            onclick={startBlockInLogger}
            class="shrink-0 h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold cursor-pointer"
          >
            Start block
          </button>
        </div>

        {#each plan.weeks.filter((w) => w.weekNumber === activeBlockWeek) as wk (wk.weekNumber)}
          <div class="text-xs text-[var(--text-muted)] flex items-center justify-between">
            <span>Target RIR: <strong class="text-[var(--text)]">{wk.targetRir}</strong></span>
            <span>{plan.targetMuscle} sets: <strong class="text-[var(--accent)]">{wk.weeklySetsByMuscle[plan.targetMuscle] ?? 0}</strong></span>
          </div>
          <div class="space-y-2.5">
            {#each wk.sessions as sess (sess.dayIndex)}
              <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
                <p class="text-xs font-bold">{sess.label}</p>
                {#each sess.exercises as slot, idx (idx)}
                  <div class="flex items-center justify-between text-xs gap-2">
                    <span class="truncate {slot.isTargetMuscle ? 'text-[var(--accent)] font-medium' : 'text-[var(--text-muted)]'}">
                      {slot.exerciseName}
                    </span>
                    <div class="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <input
                        type="number"
                        min="1"
                        max="8"
                        bind:value={slot.sets}
                        class="w-12 rounded border border-[var(--border)] bg-[var(--bg-card)] px-1.5 py-0.5 text-center text-xs"
                      />
                      <span class="text-[11px] text-[var(--text-subtle)]">× {slot.repRange[0]}–{slot.repRange[1]}</span>
                    </div>
                  </div>
                {/each}
              </div>
            {/each}
          </div>
        {/each}
      </section>
    {/if}
  {:else if tab === 'landmarks'}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="grid grid-cols-3 gap-1.5">
        {#each (['beginner', 'intermediate', 'advanced'] as const) as lvl (lvl)}
          <button
            type="button"
            onclick={() => {
              expLevel = lvl;
              landmarks = getDefaultLandmarks(lvl);
            }}
            class="min-h-[38px] rounded-xl border text-xs font-semibold capitalize cursor-pointer {expLevel === lvl
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {lvl}
          </button>
        {/each}
      </div>

      <div class="space-y-2">
        <div class="grid grid-cols-6 gap-1.5 text-[10px] font-semibold text-[var(--text-subtle)] px-1">
          <span class="col-span-2">Muscle</span>
          <span class="text-center">MV</span>
          <span class="text-center">MEV</span>
          <span class="text-center">MAV</span>
          <span class="text-center">MRV</span>
        </div>
        {#each MUSCLE_GROUPS as mg (mg.slug)}
          <div class="grid grid-cols-6 gap-1.5 items-center text-xs">
            <span class="col-span-2 font-medium truncate">{mg.name}</span>
            <input type="number" bind:value={landmarks[mg.slug].mv} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center tabular-nums" />
            <input type="number" bind:value={landmarks[mg.slug].mev} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center tabular-nums" />
            <input type="number" bind:value={landmarks[mg.slug].mav} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center tabular-nums" />
            <input type="number" bind:value={landmarks[mg.slug].mrv} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-1 text-center tabular-nums" />
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">Post-session recovery & autoregulation</h2>
      <SelectTrigger
        label="Muscle"
        valueLabel={MUSCLE_GROUPS.find((m) => m.slug === fbMuscle)?.name ?? fbMuscle}
        onclick={() => (fbMusclePickerOpen = true)}
      />
      <div class="grid grid-cols-2 gap-2.5 text-xs">
        <div>
          <label for="fb-s" class="block text-[var(--text-muted)] mb-1">Soreness (1–5)</label>
          <input id="fb-s" type="number" min="1" max="5" bind:value={fbSoreness} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 tabular-nums" />
        </div>
        <div>
          <label for="fb-p" class="block text-[var(--text-muted)] mb-1">Pump (1–5)</label>
          <input id="fb-p" type="number" min="1" max="5" bind:value={fbPump} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 tabular-nums" />
        </div>
        <div>
          <label for="fb-j" class="block text-[var(--text-muted)] mb-1">Joint pain (1–5)</label>
          <input id="fb-j" type="number" min="1" max="5" bind:value={fbPain} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 tabular-nums" />
        </div>
        <div>
          <label for="fb-m" class="block text-[var(--text-muted)] mb-1">Missed exercises</label>
          <input id="fb-m" type="number" min="0" max="5" bind:value={fbMissed} class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 tabular-nums" />
        </div>
      </div>

      <div class="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5 space-y-1">
        <p class="text-xs font-bold uppercase text-[var(--accent)]">{autoregDecision.action.replace('_', ' ')}</p>
        <p class="text-xs text-[var(--text)] leading-relaxed">{autoregDecision.reason}</p>
      </div>
    </section>
  {/if}
</div>

<PickerSheet
  open={musclePickerOpen}
  title="Target Muscle"
  value={targetMuscle}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onSelect={(v) => {
    targetMuscle = v as MuscleSlug;
    regionEmphasis = MUSCLE_GROUPS.find((m) => m.slug === v)?.regions[0] ?? '';
  }}
  onClose={() => (musclePickerOpen = false)}
/>

<PickerSheet
  open={regionPickerOpen}
  title="Region Emphasis"
  value={regionEmphasis}
  options={[
    { value: '', label: 'Balanced' },
    ...(targetMuscleMeta?.regions ?? []).map((r) => ({ value: r, label: r.replace(/_/g, ' ') })),
  ]}
  onSelect={(v) => (regionEmphasis = v)}
  onClose={() => (regionPickerOpen = false)}
/>

<PickerSheet
  open={fbMusclePickerOpen}
  title="Muscle Feedback"
  value={fbMuscle}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onSelect={(v) => (fbMuscle = v as MuscleSlug)}
  onClose={() => (fbMusclePickerOpen = false)}
/>
