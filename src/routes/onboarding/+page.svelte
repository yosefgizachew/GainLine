<script lang="ts">
import * as v from 'valibot';
import {
  ACTIVITY_LABELS,
  type ActivityLevel,
  calculateFormulaTdee,
  calculateTargetFromTdee,
  type Goal,
  normalizeGoalRate,
  type Sex,
} from '#lib/adaptive/index';
import { appState } from '#lib/state/app.svelte';
import { cmToFtIn, displayToKg, ftInToCm, kgToDisplay, type UnitSystem } from '#lib/units/convert';
import { ProfileInputSchema } from '#lib/validation/schemas';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';
import RangeSlider from '../../components/ui/RangeSlider.svelte';

let units = $state<UnitSystem>('kg');
let sex = $state<Sex>('male');
let age = $state('28');
let heightCmInput = $state('178');
let heightFt = $state('5');
let heightIn = $state('10');
let weightInput = $state('78');
let activityLevel = $state<ActivityLevel>('moderate');
let goal = $state<Goal>('lose');
let rateMag = $state(0.5);
let error = $state<string | null>(null);
let saving = $state(false);

function switchUnits(next: UnitSystem) {
  if (next === units) return;
  const currentW = Number(weightInput);
  if (Number.isFinite(currentW) && currentW > 0) {
    const kg = displayToKg(currentW, units);
    weightInput = kgToDisplay(kg, next).toFixed(1);
  }
  if (next === 'lb') {
    const cm = Number(heightCmInput) || 178;
    const fi = cmToFtIn(cm);
    heightFt = String(fi.feet);
    heightIn = String(fi.inches);
  } else {
    const cm = ftInToCm(Number(heightFt) || 5, Number(heightIn) || 10);
    heightCmInput = String(Math.round(cm));
  }
  units = next;
}

const heightCm = $derived(
  units === 'kg'
    ? Number(heightCmInput) || 0
    : ftInToCm(Number(heightFt) || 0, Number(heightIn) || 0),
);
const weightKg = $derived(displayToKg(Number(weightInput) || 0, units));
const previewTdee = $derived(
  weightKg > 25 && heightCm > 80 && Number(age) >= 13
    ? calculateFormulaTdee(sex, weightKg, heightCm, Number(age), activityLevel)
    : 0,
);
const previewTarget = $derived(
  previewTdee > 0 ? calculateTargetFromTdee(previewTdee, normalizeGoalRate(goal, rateMag)) : 0,
);

async function submit(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  const signedRate = normalizeGoalRate(goal, rateMag);
  const parsed = v.safeParse(ProfileInputSchema, {
    sex,
    age: Number(age),
    height_cm: heightCm,
    weight_kg: weightKg,
    activity_level: activityLevel,
    goal,
    target_rate_kg_per_week: signedRate,
    units,
  });
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Please review your inputs.';
    return;
  }

  saving = true;
  try {
    await appState.completeOnboarding({
      sex: parsed.output.sex,
      age: parsed.output.age,
      height_cm: parsed.output.height_cm,
      weight_kg: parsed.output.weight_kg,
      activity_level: parsed.output.activity_level,
      goal: parsed.output.goal,
      rate_magnitude_kg_per_week: rateMag,
      units: parsed.output.units,
    });
    await goto(resolve('/'), { replaceState: true });
  } finally {
    saving = false;
  }
}
</script>

<div class="space-y-6 py-4">
  <div class="space-y-1.5 text-center">
    <div class="mx-auto mb-2 h-12 w-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
      <Icon name="flame" size={24} />
    </div>
    <h1 class="text-2xl font-bold tracking-tight">Welcome to TrackFuel</h1>
    <p class="text-sm text-[var(--text-muted)]">
      Set your baseline. Your calorie target will adapt automatically from your real weight trend and intake.
    </p>
  </div>

  <!-- Units toggle -->
  <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    <button
      type="button"
      onclick={() => switchUnits('kg')}
      class="min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer {units === 'kg'
        ? 'bg-[var(--accent)] text-zinc-950'
        : 'text-[var(--text-muted)]'}"
    >
      Metric (kg / cm)
    </button>
    <button
      type="button"
      onclick={() => switchUnits('lb')}
      class="min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer {units === 'lb'
        ? 'bg-[var(--accent)] text-zinc-950'
        : 'text-[var(--text-muted)]'}"
    >
      Imperial (lb / ft)
    </button>
  </div>

  <form onsubmit={submit} class="space-y-4">
    <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
      <div class="grid grid-cols-2 gap-2">
        {#each (['male', 'female'] as const) as s (s)}
          <button
            type="button"
            onclick={() => (sex = s)}
            class="min-h-[46px] rounded-xl border text-sm font-semibold capitalize transition cursor-pointer {sex === s
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] text-[var(--text-muted)]'}"
          >
            {s}
          </button>
        {/each}
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="onb-age" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Age</label>
          <input
            id="onb-age"
            type="number"
            inputmode="numeric"
            bind:value={age}
            class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label for="onb-weight" class="block text-xs font-medium text-[var(--text-muted)] mb-1">
            Weight ({units})
          </label>
          <input
            id="onb-weight"
            type="number"
            inputmode="decimal"
            step="0.1"
            bind:value={weightInput}
            class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {#if units === 'kg'}
        <div>
          <label for="onb-height-cm" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Height (cm)</label>
          <input
            id="onb-height-cm"
            type="number"
            inputmode="numeric"
            bind:value={heightCmInput}
            class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
          />
        </div>
      {:else}
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="onb-ft" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Height (ft)</label>
            <input
              id="onb-ft"
              type="number"
              inputmode="numeric"
              bind:value={heightFt}
              class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label for="onb-in" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Inches</label>
            <input
              id="onb-in"
              type="number"
              inputmode="numeric"
              bind:value={heightIn}
              class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>
      {/if}
    </div>

    <!-- Activity -->
    <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-2">
      <p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-2">Activity level</p>
      {#each (Object.keys(ACTIVITY_LABELS) as ActivityLevel[]) as level (level)}
        <button
          type="button"
          onclick={() => (activityLevel = level)}
          class="w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition cursor-pointer {activityLevel === level
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'}"
        >
          <div>
            <p class="text-sm font-semibold">{ACTIVITY_LABELS[level].label}</p>
            <p class="text-xs text-[var(--text-muted)]">{ACTIVITY_LABELS[level].detail}</p>
          </div>
          {#if activityLevel === level}
            <Icon name="check" size={18} class="text-[var(--accent)] shrink-0" />
          {/if}
        </button>
      {/each}
    </div>

    <!-- Goal -->
    <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
      <p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Goal</p>
      <div class="grid grid-cols-3 gap-2">
        {#each ([['lose', 'Lose'], ['maintain', 'Maintain'], ['gain', 'Gain']] as const) as [g, label] (g)}
          <button
            type="button"
            onclick={() => {
              goal = g;
              rateMag = g === 'maintain' ? 0 : g === 'lose' ? 0.5 : 0.25;
            }}
            class="min-h-[46px] rounded-xl border text-sm font-semibold transition cursor-pointer {goal === g
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] text-[var(--text-muted)]'}"
          >
            {label}
          </button>
        {/each}
      </div>

      {#if goal !== 'maintain'}
        <div class="space-y-2">
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-[var(--text-muted)]">Target weekly rate</span>
            <span class="font-bold tabular-nums text-[var(--accent)]">
              {kgToDisplay(rateMag, units).toFixed(2)} {units}/week
            </span>
          </div>
          <RangeSlider
            min={0.1}
            max={1.0}
            step={0.05}
            value={rateMag}
            onchange={(v) => (rateMag = v)}
          />
          <p class="text-[11px] text-[var(--text-subtle)]">
            Stored in metric (kg). Estimates use Mifflin-St Jeor and 1 kg ≈ 7,700 kcal.
          </p>
        </div>
      {/if}
    </div>

    {#if previewTarget > 0}
      <div class="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-5 py-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium text-[var(--text-muted)]">Starting daily target</p>
          <p class="text-[11px] text-[var(--text-subtle)] tabular-nums">Formula TDEE: {previewTdee} kcal</p>
        </div>
        <p class="text-2xl font-bold tabular-nums text-[var(--accent)]">{previewTarget} kcal</p>
      </div>
    {/if}

    {#if error}
      <p class="text-xs text-[var(--danger)] px-1">{error}</p>
    {/if}

    <button
      type="submit"
      disabled={saving}
      class="w-full min-h-[52px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
    >
      {saving ? 'Setting up...' : 'Start tracking'}
    </button>
  </form>
</div>
