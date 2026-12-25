<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import { DAY_NAMES, type MissedWorkoutPolicy, type ScheduleMode } from '#lib/training/index';
  import WorkoutSubNav from '../../../components/WorkoutSubNav.svelte';
  import NumberStepper from '../../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../../components/ui/SelectTrigger.svelte';
  import Switch from '../../../components/ui/Switch.svelte';

  let tab = $state<'week' | 'targets'>('week');
  let assignDay = $state<(1 | 2 | 3 | 4 | 5 | 6 | 7) | null>(null);
  let modePickerOpen = $state(false);
  let missedPickerOpen = $state(false);

  onMount(() => {
    void liftingState.ensureLoaded();
    void weeklyPlanState.ensureLoaded();
  });

  async function startPlannedDay(routineId: string | null, label: string) {
    await liftingState.startWorkout(label, routineId);
    await goto(resolve('/lift'));
  }
</script>

<div class="space-y-4">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Weekly Plan</h1>
      <p class="text-xs text-[var(--text-muted)]">Schedule (Mon–Sun) &amp; weekly targets.</p>
    </div>
    <a href={resolve('/training/beginner')} class="h-10 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold inline-flex items-center">
      Build me a plan
    </a>
  </header>

  <WorkoutSubNav />

  <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    <button type="button" onclick={() => (tab = 'week')} class="min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'week' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}">
      Week View
    </button>
    <button type="button" onclick={() => (tab = 'targets')} class="min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'targets' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}">
      Weekly Targets
    </button>
  </div>

  {#if tab === 'week'}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="grid grid-cols-2 gap-2">
        <SelectTrigger
          label="Mode"
          valueLabel={weeklyPlanState.currentPlan.mode === 'fixed' ? 'Fixed Mon–Sun' : `Flexible (${weeklyPlanState.currentPlan.flexibleTargetWorkouts}/wk)`}
          onclick={() => (modePickerOpen = true)}
        />
        <SelectTrigger
          label="If missed"
          valueLabel={weeklyPlanState.currentPlan.missedPolicy}
          onclick={() => (missedPickerOpen = true)}
        />
      </div>

      <div class="flex items-center justify-between gap-2">
        <Switch
          checked={weeklyPlanState.currentPlan.repeatWeekly}
          label="Repeat weekly"
          onchange={(v) => void weeklyPlanState.setScheduleOptions({ repeatWeekly: v })}
        />
        <button
          type="button"
          onclick={async () => {
            const ok = await weeklyPlanState.copyLastWeek();
            appState.toast(ok ? 'Copied last week' : 'No previous week saved yet', ok ? 'success' : 'info');
          }}
          class="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold shrink-0 cursor-pointer"
        >
          Copy last week
        </button>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)]">
        <Switch
          checked={weeklyPlanState.currentPlan.reminderEnabled}
          label="Training-day reminders"
          onchange={(v) => void weeklyPlanState.setScheduleOptions({ reminderEnabled: v })}
        />
        {#if weeklyPlanState.currentPlan.reminderEnabled}
          <input
            type="time"
            value={weeklyPlanState.currentPlan.reminderTime}
            onchange={(e) => void weeklyPlanState.setScheduleOptions({ reminderTime: e.currentTarget.value })}
            class="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs"
          />
        {/if}
      </div>
    </section>

    <section class="space-y-2">
      {#each weeklyPlanState.currentPlan.days as day (day.dayOfWeek)}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 flex items-center justify-between gap-2">
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-bold uppercase text-[var(--text-subtle)]">{DAY_NAMES[day.dayOfWeek - 1]}</p>
            <p class="text-sm font-semibold truncate">{day.label}</p>
            {#if day.status !== 'planned'}
              <p class="text-[10px] uppercase font-bold text-[var(--warn)]">{day.status}</p>
            {/if}
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            {#if day.slotType !== 'rest'}
              <button
                type="button"
                onclick={() => weeklyPlanState.markDayMissed(day.dayOfWeek)}
                class="h-8 px-2.5 rounded-lg border border-[var(--border)] text-[11px] text-[var(--text-muted)] cursor-pointer"
              >
                Missed
              </button>
              <button
                type="button"
                onclick={() => startPlannedDay(day.routineId, day.label)}
                class="h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
              >
                Start
              </button>
            {/if}
            <button
              type="button"
              onclick={() => (assignDay = day.dayOfWeek)}
              class="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
            >
              Assign
            </button>
          </div>
        </div>
      {/each}
    </section>
  {:else}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <h2 class="text-sm font-bold">Weekly Targets</h2>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">Workouts / week</p>
          <NumberStepper min={1} max={14} step={1} value={weeklyPlanState.targets.workoutsPerWeek} onchange={(v) => void weeklyPlanState.setTargets({ workoutsPerWeek: v })} ariaLabel="Workouts per week" />
        </div>
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">Cardio min / week</p>
          <NumberStepper min={0} max={600} step={15} value={weeklyPlanState.targets.cardioMinutesPerWeek} onchange={(v) => void weeklyPlanState.setTargets({ cardioMinutesPerWeek: v })} ariaLabel="Cardio minutes per week" />
        </div>
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">Daily steps target</p>
          <NumberStepper min={1000} max={30000} step={500} value={weeklyPlanState.targets.dailyStepsTarget} onchange={(v) => void weeklyPlanState.setTargets({ dailyStepsTarget: v })} ariaLabel="Daily steps target" />
        </div>
        <div>
          <p class="text-[11px] text-[var(--text-muted)] mb-1">Protein days / week</p>
          <NumberStepper min={1} max={7} step={1} value={weeklyPlanState.targets.proteinDaysTarget} onchange={(v) => void weeklyPlanState.setTargets({ proteinDaysTarget: v })} ariaLabel="Protein days target" />
        </div>
      </div>
    </section>
  {/if}
</div>

<PickerSheet
  open={assignDay !== null}
  title="Assign {assignDay ? DAY_NAMES[assignDay - 1] : ''}"
  searchable={true}
  value=""
  options={[
    { value: '__rest__', label: 'Rest day', description: 'Recovery day' },
    ...liftingState.activeRoutines.map((r) => ({
      value: r.id,
      label: r.name,
      subtitle: `${r.items.length} ex`,
    })),
  ]}
  onSelect={(v) => {
    if (!assignDay) return;
    if (v === '__rest__') {
      void weeklyPlanState.setDayAssignment(assignDay, 'rest', null, 'Rest');
    } else {
      const r = liftingState.activeRoutines.find((x) => x.id === v);
      if (r) void weeklyPlanState.setDayAssignment(assignDay, 'routine', r.id, r.name);
    }
  }}
  onClose={() => (assignDay = null)}
/>

<PickerSheet
  open={modePickerOpen}
  title="Schedule Mode"
  value={weeklyPlanState.currentPlan.mode}
  options={[
    { value: 'fixed', label: 'Fixed schedule', description: 'Assign specific workouts to Mon–Sun' },
    { value: 'flexible', label: 'Flexible', description: 'Hit N workouts per week on any days' },
  ]}
  onSelect={(v) => void weeklyPlanState.setScheduleOptions({ mode: v as ScheduleMode })}
  onClose={() => (modePickerOpen = false)}
/>

<PickerSheet
  open={missedPickerOpen}
  title="Missed Workout Handling"
  value={weeklyPlanState.currentPlan.missedPolicy}
  options={[
    { value: 'skip', label: 'Skip', description: 'Leave the missed day behind and continue' },
    { value: 'shift', label: 'Shift to next day', description: 'Move the missed session to the next rest day' },
    { value: 'reschedule', label: 'Auto-reschedule', description: 'Rebalance remaining days this week' },
  ]}
  onSelect={(v) => void weeklyPlanState.setScheduleOptions({ missedPolicy: v as MissedWorkoutPolicy })}
  onClose={() => (missedPickerOpen = false)}
/>
