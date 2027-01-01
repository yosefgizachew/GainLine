<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import Icon from '../../components/Icon.svelte';
  import ThemeToggle from '../../components/ThemeToggle.svelte';
  import RangeSlider from '../../components/ui/RangeSlider.svelte';
  import { ACTIVITY_LABELS, type ActivityLevel } from '#lib/adaptive/index';
  import { authState } from '#lib/auth/auth.svelte';
  import { idbGet, idbPut } from '#lib/db/idb';
  import { APP_NAME } from '#lib/brand';
  import { CUISINE_PACKS, type CuisinePackId } from '#lib/foodPresets/packs';
  import { type ExerciseNameStyle, MUSCLE_GROUPS, type MuscleSlug } from '#lib/exercises/types';
  import {
    computeOnboardingNutritionPreview,
    createDefaultOnboardingDraft,
    type NutritionStyle,
    type OnboardingDraft,
    type OnboardingMainGoal,
    type OnboardingSex,
    type ProteinPreference,
  } from '#lib/onboarding/plan';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
  import type { BeginnerEquipmentProfile, BeginnerExperience } from '#lib/training/index';
  import { cmToFtIn, displayToKg, ftInToCm, kgToDisplay, type UnitSystem } from '#lib/units/convert';

  import { attachPendingOnboardingDraft, ONBOARDING_DRAFT_KEY } from '#lib/onboarding/attach';
  const TOTAL_STEPS = 16;

  let draft = $state<OnboardingDraft>(createDefaultOnboardingDraft());
  let loaded = $state(false);
  let saving = $state(false);
  let error = $state<string | null>(null);

  // Editable overrides on step 16
  let customKcal = $state<number | null>(null);
  let customProtein = $state<number | null>(null);
  let customCarbs = $state<number | null>(null);
  let customFat = $state<number | null>(null);

  // UI helpers for ft/in & display weight
  let heightFt = $state('5');
  let heightIn = $state('9');
  let weightInput = $state('78');
  let goalWeightInput = $state('72');
  let bodyFatInput = $state('');

  const stepMeta: Record<number, { title: string; why: string; optional?: boolean }> = {
    1: { title: 'What is your main goal?', why: 'Sets your initial calorie direction and training emphasis.' },
    2: { title: 'Sex for energy calculation', why: 'Used only for the Mifflin-St Jeor BMR formula; Prefer not to say uses an average.' },
    3: { title: 'When is your birthday?', why: 'Resting energy expenditure shifts gradually with age and keeps teen targets safe.' },
    4: { title: 'How tall are you?', why: 'Height improves your baseline calorie estimate.' },
    5: { title: 'Current weight', why: 'Anchors your starting protein and energy targets.', optional: true },
    6: { title: 'Goal weight & weekly pace', why: 'Determines your daily calorie adjustment and estimated target date.' },
    7: { title: 'Daily activity outside workouts', why: 'Accounts for walking, standing, and job movement.' },
    8: { title: 'Training experience', why: 'Tunes starting volume, RIR targets, and progression pace.' },
    9: { title: 'Priority muscles', why: 'Highlights muscles you want extra focus on.', optional: true },
    10: { title: 'Weekly schedule', why: 'Fits your workouts into days and minutes you can actually keep.' },
    11: { title: 'Where will you train?', why: 'Filters exercises to equipment you actually have.' },
    12: { title: 'Any injuries or limitations?', why: 'Stored privately so your plan avoids aggravating movements.', optional: true },
    13: { title: 'Nutrition style & food staples', why: 'Shapes your macro split and surfaces familiar food presets.' },
    14: { title: 'App preferences', why: 'Choose your units, theme, and exercise naming style.' },
    15: { title: 'Connect health data', why: 'Sync steps and workouts automatically when using the mobile app.', optional: true },
    16: { title: 'Review your starting plan', why: 'Everything is adjustable now and adapts automatically as you log.' },
  };

  onMount(async () => {
    const saved = await idbGet<OnboardingDraft>('meta', ONBOARDING_DRAFT_KEY);
    if (saved) {
      draft = { ...createDefaultOnboardingDraft(), ...saved };
      if (saved.theme === 'light' || saved.theme === 'dark') {
        appState.applyTheme(saved.theme);
      }
      if (saved.pendingAttach && authState.user && !authState.user.isLocalOnly) {
        const attached = await attachPendingOnboardingDraft();
        if (attached) {
          await goto(resolve('/'), { replaceState: true });
          return;
        }
      }
    } else {
      draft.theme = appState.theme;
    }
    syncInputsFromDraft();
    loaded = true;
  });

  function syncInputsFromDraft() {
    const fi = cmToFtIn(draft.heightCm);
    heightFt = String(fi.feet);
    heightIn = String(fi.inches);
    weightInput = kgToDisplay(draft.weightKg, draft.units).toFixed(1);
    goalWeightInput = kgToDisplay(draft.goalWeightKg, draft.units).toFixed(1);
    bodyFatInput = draft.bodyFatPct !== null ? String(draft.bodyFatPct) : '';
  }

  $effect(() => {
    if (!loaded) return;
    void idbPut('meta', { key: ONBOARDING_DRAFT_KEY, ...$state.snapshot(draft) });
  });

  function setUnits(u: UnitSystem) {
    draft.units = u;
    syncInputsFromDraft();
  }

  function updateWeightFromInput(val: string) {
    weightInput = val;
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) draft.weightKg = displayToKg(n, draft.units);
  }

  function updateGoalWeightFromInput(val: string) {
    goalWeightInput = val;
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) draft.goalWeightKg = displayToKg(n, draft.units);
  }

  function updateHeightFtIn(ftStr: string, inStr: string) {
    heightFt = ftStr;
    heightIn = inStr;
    draft.heightCm = Math.round(ftInToCm(Number(ftStr) || 0, Number(inStr) || 0));
  }

  function toggleArrayItem<T extends string>(arr: T[], item: T): T[] {
    return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  }

  const preview = $derived(computeOnboardingNutritionPreview(draft));

  const effectiveKcal = $derived(customKcal ?? preview.targetKcal);
  const effectiveMacros = $derived({
    proteinG: customProtein ?? preview.macros.proteinG,
    carbsG: customCarbs ?? preview.macros.carbsG,
    fatG: customFat ?? preview.macros.fatG,
  });

  function nextStep() {
    error = null;
    if (draft.step === 3 && preview.safety.tooYoung) {
      error = `You must be at least 13 years old to use ${APP_NAME}.`;
      return;
    }
    void getPlatform().haptics.impact('light');
    if (draft.step === 14 && getPlatform().name === 'web') {
      draft.step = 16;
      return;
    }
    if (draft.step < TOTAL_STEPS) draft.step += 1;
  }

  function prevStep() {
    error = null;
    if (draft.step === 16 && getPlatform().name === 'web') {
      draft.step = 14;
      return;
    }
    if (draft.step > 0) draft.step -= 1;
  }

  async function finishOnboarding() {
    if (saving) return;
    error = null;
    if (preview.safety.tooYoung) {
      error = `You must be at least 13 years old to use ${APP_NAME}.`;
      return;
    }
    if (!authState.user) {
      await idbPut('meta', {
        key: ONBOARDING_DRAFT_KEY,
        ...$state.snapshot(draft),
        pendingAttach: true,
        customKcal,
        customProtein,
        customCarbs,
        customFat,
        applyTrainingPlan: false,
      });
      await goto(resolve('/auth?mode=signup' as '/auth'));
      return;
    }

    saving = true;
    try {
      await appState.completeOnboarding({
        sex: preview.profileSex,
        age: Math.max(13, preview.safety.age),
        height_cm: Number(draft.heightCm) || 175,
        weight_kg: Number(draft.weightKg) || 75,
        activity_level: draft.activityLevel,
        goal: preview.safety.effectiveGoal,
        rate_magnitude_kg_per_week: Math.abs(preview.safety.effectiveWeeklyRateKg),
        units: draft.units,
        target_kcal_override: effectiveKcal,
        estimated_tdee_override: preview.tdee,
        macros_override: effectiveMacros,
        birthday: draft.birthday,
        body_fat_pct: draft.bodyFatPct,
        goal_weight_kg: Number(draft.goalWeightKg) || Number(draft.weightKg) || 75,
        injuries: [...draft.injuries],
        nutrition_style: draft.nutritionStyle,
        protein_preference: draft.proteinPreference,
        experience_level: draft.experience,
        preferred_foods: [...draft.preferredFoods],
        theme: draft.theme,
      });

      await liftingState.ensureLoaded();
      await liftingState.setNameStyle(draft.nameStyle);
      await appState.setCuisinePacks(draft.enabledCuisinePacks ?? []);

      await weeklyPlanState.ensureLoaded();
      await weeklyPlanState.setTargets({
        workoutsPerWeek: draft.daysPerWeek,
        avgKcalTarget: effectiveKcal,
        weightRateKgPerWeek: preview.safety.effectiveWeeklyRateKg,
      });

      await idbPut('meta', { key: ONBOARDING_DRAFT_KEY, ...createDefaultOnboardingDraft() });
      await goto(resolve('/'), { replaceState: true });
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not save your plan.';
    } finally {
      saving = false;
    }
  }
</script>

<div class="min-h-screen max-w-md mx-auto px-4 pt-4 pb-24 flex flex-col justify-between gap-4">
  {#if draft.step === 0}
    <div class="my-auto rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-6 space-y-5">
      <div class="flex items-center justify-between">
        <div class="h-12 w-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
          <Icon name="flame" size={24} />
        </div>
        <ThemeToggle />
      </div>
      <div class="space-y-2">
        <h1 class="text-2xl font-bold tracking-tight">Welcome to {APP_NAME}</h1>
        <p class="text-sm text-[var(--text-muted)]">
          Let's build your starting calorie target, macro split, and weekly training plan in about 90 seconds. Everything adapts automatically from your real data.
        </p>
      </div>
      <div class="space-y-2.5">
        <button
          type="button"
          onclick={() => (draft.step = 1)}
          class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm"
        >
          Get Started
        </button>
        {#if !authState.user}
          <a
            href={resolve('/auth')}
            class="w-full h-11 rounded-2xl border border-[var(--border)] text-xs font-semibold flex items-center justify-center"
          >
            I already have an account
          </a>
        {/if}
      </div>
    </div>
  {:else}
    {@const meta = stepMeta[draft.step]}
    <div class="space-y-4">
      <!-- Top bar + progress -->
      <div class="flex items-center justify-between gap-3">
        <button
          type="button"
          onclick={prevStep}
          class="h-10 px-3 rounded-xl border border-[var(--border)] text-xs font-semibold"
        >
          Back
        </button>
        <div class="flex-1 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <div
            class="h-full bg-[var(--accent)] transition-all duration-300"
            style:width={`${(draft.step / TOTAL_STEPS) * 100}%`}
          ></div>
        </div>
        <span class="text-xs text-[var(--text-muted)] tabular-nums">{draft.step}/{TOTAL_STEPS}</span>
        <ThemeToggle />
      </div>

      <div class="space-y-1">
        <h1 class="text-xl font-bold tracking-tight">{meta.title}</h1>
        <p class="text-xs text-[var(--text-muted)]">{meta.why}</p>
      </div>

      {#if error}
        <div class="rounded-2xl bg-[var(--danger)]/15 border border-[var(--danger)]/40 px-3.5 py-2.5 text-xs text-[var(--danger)]">
          {error}
        </div>
      {/if}

      <div class="rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3">
        {#if draft.step === 1}
          {#each [
            { v: 'lose_fat', l: 'Lose fat', d: 'Gradual calorie deficit while keeping protein & strength high' },
            { v: 'maintain', l: 'Maintain', d: 'Hold weight steady and fuel performance' },
            { v: 'gain_muscle', l: 'Gain muscle', d: 'Controlled surplus for lean hypertrophy' },
            { v: 'get_stronger', l: 'Get stronger', d: 'Lower-rep strength emphasis with steady fueling' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (draft.mainGoal = opt.v as OnboardingMainGoal)}
              class="w-full p-3.5 rounded-2xl border text-left transition {draft.mainGoal === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              <div class="text-sm font-semibold">{opt.l}</div>
              <div class="text-xs text-[var(--text-muted)]">{opt.d}</div>
            </button>
          {/each}
        {:else if draft.step === 2}
          {#each [
            { v: 'male', l: 'Male' },
            { v: 'female', l: 'Female' },
            { v: 'prefer_not_to_say', l: 'Prefer not to say (uses average)' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (draft.bmrSex = opt.v as OnboardingSex)}
              class="w-full h-12 px-4 rounded-2xl border text-left text-sm font-semibold {draft.bmrSex === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              {opt.l}
            </button>
          {/each}
        {:else if draft.step === 3}
          <label class="block space-y-1.5">
            <span class="text-xs text-[var(--text-muted)]">Date of birth</span>
            <input
              type="date"
              bind:value={draft.birthday}
              class="w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-sm font-semibold"
            />
          </label>
          {#if preview.safety.minorSafetyNote}
            <p class="text-xs text-[var(--warn)]">{preview.safety.minorSafetyNote}</p>
          {/if}
        {:else if draft.step === 4}
          <div class="flex gap-2">
            <button type="button" onclick={() => setUnits('kg')} class="flex-1 h-10 rounded-xl border text-xs font-semibold {draft.units === 'kg' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)]'}">cm / kg</button>
            <button type="button" onclick={() => setUnits('lb')} class="flex-1 h-10 rounded-xl border text-xs font-semibold {draft.units === 'lb' ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-[var(--border)]'}">ft-in / lb</button>
          </div>
          {#if draft.units === 'kg'}
            <label class="block">
              <span class="text-xs text-[var(--text-muted)]">Height (cm)</span>
              <input
                type="text"
                inputmode="numeric"
                value={draft.heightCm}
                oninput={(e) => {
                  const n = Number(e.currentTarget.value);
                  if (Number.isFinite(n) && n > 0) draft.heightCm = n;
                }}
                class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-base font-bold"
              />
            </label>
          {:else}
            <div class="grid grid-cols-2 gap-3">
              <label class="block">
                <span class="text-xs text-[var(--text-muted)]">Feet</span>
                <input type="text" inputmode="numeric" value={heightFt} oninput={(e) => updateHeightFtIn(e.currentTarget.value, heightIn)} class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-base font-bold" />
              </label>
              <label class="block">
                <span class="text-xs text-[var(--text-muted)]">Inches</span>
                <input type="text" inputmode="numeric" value={heightIn} oninput={(e) => updateHeightFtIn(heightFt, e.currentTarget.value)} class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-base font-bold" />
              </label>
            </div>
          {/if}
        {:else if draft.step === 5}
          <label class="block">
            <span class="text-xs text-[var(--text-muted)]">Current weight ({draft.units})</span>
            <input type="text" inputmode="decimal" value={weightInput} oninput={(e) => updateWeightFromInput(e.currentTarget.value)} class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-base font-bold" />
          </label>
          <label class="block">
            <span class="text-xs text-[var(--text-muted)]">Body fat % (optional)</span>
            <input
              type="text"
              inputmode="decimal"
              placeholder="e.g. 18"
              value={bodyFatInput}
              oninput={(e) => {
                bodyFatInput = e.currentTarget.value;
                const n = Number(bodyFatInput);
                draft.bodyFatPct = bodyFatInput.trim() && Number.isFinite(n) ? n : null;
              }}
              class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-sm font-semibold"
            />
          </label>
        {:else if draft.step === 6}
          <label class="block">
            <span class="text-xs text-[var(--text-muted)]">Goal weight ({draft.units})</span>
            <input type="text" inputmode="decimal" value={goalWeightInput} oninput={(e) => updateGoalWeightFromInput(e.currentTarget.value)} class="mt-1 w-full h-12 px-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] text-base font-bold" />
          </label>
          {#if preview.safety.effectiveGoal !== 'maintain'}
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[var(--text-muted)]">Weekly pace (kg/week)</span>
                <span class="font-semibold">{draft.weeklyRateKg.toFixed(2)} kg/wk</span>
              </div>
              <RangeSlider
                min={0.1}
                max={1.0}
                step={0.05}
                value={draft.weeklyRateKg}
                onchange={(v) => (draft.weeklyRateKg = v)}
              />
            </div>
            {#if preview.goalDate}
              <p class="text-xs text-[var(--text-muted)]">Estimated goal date: <strong class="text-[var(--text)]">{preview.goalDate}</strong></p>
            {/if}
            {#if preview.safety.aggressiveLossWarning}
              <p class="text-xs text-[var(--warn)]">{preview.safety.aggressiveLossWarning}</p>
            {/if}
          {:else}
            <p class="text-xs text-[var(--text-muted)]">Pace is 0 kg/week (maintenance).</p>
          {/if}
        {:else if draft.step === 7}
          {#each Object.entries(ACTIVITY_LABELS) as [k, info] (k)}
            <button
              type="button"
              onclick={() => (draft.activityLevel = k as ActivityLevel)}
              class="w-full p-3 rounded-2xl border text-left {draft.activityLevel === k
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              <div class="text-sm font-semibold">{info.label}</div>
              <div class="text-xs text-[var(--text-muted)]">{info.detail}</div>
            </button>
          {/each}
        {:else if draft.step === 8}
          {#each [
            { v: 'never_trained', l: 'Never trained', d: 'New to lifting weights' },
            { v: 'under_1_year', l: 'Under 1 year', d: 'Still learning patterns & adding weight fast' },
            { v: '1_to_3_years', l: '1–3 years', d: 'Consistent lifting background' },
            { v: '3_plus_years', l: '3+ years', d: 'Experienced lifter' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (draft.experience = opt.v as BeginnerExperience)}
              class="w-full p-3 rounded-2xl border text-left {draft.experience === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              <div class="text-sm font-semibold">{opt.l}</div>
              <div class="text-xs text-[var(--text-muted)]">{opt.d}</div>
            </button>
          {/each}
        {:else if draft.step === 9}
          <div class="flex flex-wrap gap-2">
            {#each MUSCLE_GROUPS as m (m.slug)}
              <button
                type="button"
                onclick={() => (draft.focusMuscles = toggleArrayItem(draft.focusMuscles, m.slug as MuscleSlug))}
                class="h-9 px-3 rounded-full text-xs font-semibold border {draft.focusMuscles.includes(m.slug)
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
              >
                {m.name}
              </button>
            {/each}
          </div>
        {:else if draft.step === 10}
          <div>
            <div class="text-xs text-[var(--text-muted)] mb-2">Days per week</div>
            <div class="grid grid-cols-5 gap-2">
              {#each [2, 3, 4, 5, 6] as d (d)}
                <button
                  type="button"
                  onclick={() => (draft.daysPerWeek = d)}
                  class="h-11 rounded-2xl text-sm font-bold border {draft.daysPerWeek === d
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
                >
                  {d}d
                </button>
              {/each}
            </div>
          </div>
          <div>
            <div class="text-xs text-[var(--text-muted)] mb-2">Session length</div>
            <div class="grid grid-cols-4 gap-2">
              {#each [30, 45, 60, 75] as m (m)}
                <button
                  type="button"
                  onclick={() => (draft.sessionMinutes = m as 30 | 45 | 60 | 75)}
                  class="h-11 rounded-2xl text-xs font-semibold border {draft.sessionMinutes === m
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
                >
                  {m}m
                </button>
              {/each}
            </div>
          </div>
        {:else if draft.step === 11}
          {#each [
            { v: 'full_gym', l: 'Full gym', d: 'Barbells, cables, machines, dumbbells' },
            { v: 'dumbbells_only', l: 'Home dumbbells', d: 'Dumbbells, bench & bodyweight' },
            { v: 'bands_bodyweight', l: 'Bands & bodyweight', d: 'Minimal equipment anywhere' },
          ] as opt (opt.v)}
            <button
              type="button"
              onclick={() => (draft.equipmentProfile = opt.v as BeginnerEquipmentProfile)}
              class="w-full p-3 rounded-2xl border text-left {draft.equipmentProfile === opt.v
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              <div class="text-sm font-semibold">{opt.l}</div>
              <div class="text-xs text-[var(--text-muted)]">{opt.d}</div>
            </button>
          {/each}
        {:else if draft.step === 12}
          <div class="flex flex-wrap gap-2">
            {#each [
              { v: 'lower_back', l: 'Lower back' },
              { v: 'knee', l: 'Knees' },
              { v: 'shoulder', l: 'Shoulders' },
              { v: 'elbow', l: 'Elbows' },
              { v: 'wrist', l: 'Wrists' },
            ] as inj (inj.v)}
              <button
                type="button"
                onclick={() => (draft.injuries = toggleArrayItem(draft.injuries, inj.v))}
                class="h-10 px-3.5 rounded-full text-xs font-semibold border {draft.injuries.includes(inj.v)
                  ? 'bg-[var(--danger)]/15 border-[var(--danger)]/40 text-[var(--danger)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
              >
                {inj.l}
              </button>
            {/each}
          </div>
        {:else if draft.step === 13}
          <div class="grid grid-cols-2 gap-2">
            {#each [
              { v: 'balanced', l: 'Balanced' },
              { v: 'high_protein', l: 'High protein' },
              { v: 'low_carb', l: 'Low carb' },
              { v: 'low_fat', l: 'Low fat' },
              { v: 'vegetarian', l: 'Vegetarian' },
              { v: 'vegan', l: 'Vegan' },
            ] as st (st.v)}
              <button
                type="button"
                onclick={() => (draft.nutritionStyle = st.v as NutritionStyle)}
                class="h-10 px-3 rounded-xl text-xs font-semibold border {draft.nutritionStyle === st.v
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
              >
                {st.l}
              </button>
            {/each}
          </div>
          <div>
            <div class="text-xs text-[var(--text-muted)] mb-1.5">Protein preference</div>
            <div class="grid grid-cols-4 gap-1.5">
              {#each ['low', 'moderate', 'high', 'extra_high'] as p (p)}
                <button
                  type="button"
                  onclick={() => (draft.proteinPreference = p as ProteinPreference)}
                  class="h-9 rounded-xl text-[11px] font-semibold border capitalize {draft.proteinPreference === p
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
                >
                  {p.replace('_', ' ')}
                </button>
              {/each}
            </div>
          </div>
          <div>
            <div class="text-xs text-[var(--text-muted)] mb-1.5">Cuisines you eat often (optional)</div>
            <div class="flex flex-wrap gap-1.5">
              {#each CUISINE_PACKS.filter((p) => p.presets.length > 0) as pack (pack.id)}
                <button
                  type="button"
                  onclick={() => (draft.enabledCuisinePacks = toggleArrayItem(draft.enabledCuisinePacks ?? [], pack.id as CuisinePackId))}
                  class="h-8 px-2.5 rounded-full text-[11px] font-semibold border {(draft.enabledCuisinePacks ?? []).includes(pack.id)
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
                >
                  {pack.name}
                </button>
              {/each}
            </div>
          </div>
        {:else if draft.step === 14}
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              onclick={() => {
                draft.theme = 'dark';
                appState.applyTheme('dark');
              }}
              class="h-11 rounded-2xl border text-xs font-semibold cursor-pointer {draft.theme === 'dark' ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              Dark theme
            </button>
            <button
              type="button"
              onclick={() => {
                draft.theme = 'light';
                appState.applyTheme('light');
              }}
              class="h-11 rounded-2xl border text-xs font-semibold cursor-pointer {draft.theme === 'light' ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
            >
              Light theme
            </button>
          </div>
          <div class="space-y-1.5">
            <div class="text-xs text-[var(--text-muted)]">Exercise name style</div>
            {#each [
              { v: 'movement_paren', l: 'Lateral Raise (Cable)' },
              { v: 'equipment_first', l: 'Cable Lateral Raise' },
              { v: 'movement_dash', l: 'Lateral Raise - Cable' },
            ] as ns (ns.v)}
              <button
                type="button"
                onclick={() => (draft.nameStyle = ns.v as ExerciseNameStyle)}
                class="w-full h-10 px-3 rounded-xl text-left text-xs font-semibold border {draft.nameStyle === ns.v
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border)]'}"
              >
                {ns.l}
              </button>
            {/each}
          </div>
        {:else if draft.step === 15}
          <p class="text-xs text-[var(--text-muted)]">
            Health Connect (Android) and Apple Health (iOS) sync are available in the mobile app. You can continue on the web and connect anytime later.
          </p>
        {:else if draft.step === 16}
          <div class="space-y-3">
            <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] px-3 py-2 flex items-center justify-between text-[11px]">
              <span class="font-semibold text-[var(--text)]">{preview.ranges.confidenceLabel}</span>
              <span class="text-[var(--text-muted)]">Narrows as you log</span>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <label class="block rounded-2xl bg-[var(--bg-elevated)] p-3">
                <span class="text-[11px] text-[var(--text-muted)]">Recommended Intake</span>
                <div class="text-xs font-semibold text-[var(--accent)] tabular-nums mt-0.5">
                  {preview.ranges.calories.min.toLocaleString()}–{preview.ranges.calories.max.toLocaleString()} kcal
                </div>
                <input
                  type="text"
                  inputmode="numeric"
                  value={effectiveKcal}
                  oninput={(e) => (customKcal = Number(e.currentTarget.value) || preview.targetKcal)}
                  class="w-full bg-transparent text-base font-bold outline-none mt-0.5"
                />
                <span class="text-[10px] text-[var(--text-subtle)]">Preferred target (editable)</span>
              </label>
              <div class="rounded-2xl bg-[var(--bg-elevated)] p-3">
                <div class="text-[11px] text-[var(--text-muted)]">Est. Expenditure (TDEE)</div>
                <div class="text-sm font-bold tabular-nums mt-0.5">
                  {preview.ranges.tdee.min.toLocaleString()}–{preview.ranges.tdee.max.toLocaleString()} kcal
                </div>
                <div class="text-[11px] text-[var(--text-muted)] tabular-nums mt-1">Central: {preview.tdee} kcal</div>
              </div>
            </div>

            <div class="grid grid-cols-3 gap-2">
              <label class="block rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                <span class="text-[11px] text-[var(--text-muted)]">Protein ({preview.ranges.protein.min}–{preview.ranges.protein.max}g)</span>
                <input type="text" inputmode="numeric" value={effectiveMacros.proteinG} oninput={(e) => (customProtein = Number(e.currentTarget.value) || preview.macros.proteinG)} class="w-full bg-transparent text-sm font-bold outline-none" />
              </label>
              <label class="block rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                <span class="text-[11px] text-[var(--text-muted)]">Carbs ({preview.ranges.carbs.min}–{preview.ranges.carbs.max}g)</span>
                <input type="text" inputmode="numeric" value={effectiveMacros.carbsG} oninput={(e) => (customCarbs = Number(e.currentTarget.value) || preview.macros.carbsG)} class="w-full bg-transparent text-sm font-bold outline-none" />
              </label>
              <label class="block rounded-2xl bg-[var(--bg-elevated)] p-2.5">
                <span class="text-[11px] text-[var(--text-muted)]">Fat ({preview.ranges.fat.min}–{preview.ranges.fat.max}g)</span>
                <input type="text" inputmode="numeric" value={effectiveMacros.fatG} oninput={(e) => (customFat = Number(e.currentTarget.value) || preview.macros.fatG)} class="w-full bg-transparent text-sm font-bold outline-none" />
              </label>
            </div>

            <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3 space-y-1">
              <p class="text-xs font-semibold">Next: Build your training routine</p>
              <p class="text-[11px] text-[var(--text-muted)]">
                Target: {draft.daysPerWeek} workouts/week. After setup, open the <strong>Workout → Routines</strong> tab to create a manual routine or use Automatic Split.
              </p>
            </div>
          </div>
        {/if}
      </div>
    </div>

    <div class="space-y-2">
      {#if draft.step < TOTAL_STEPS}
        <button
          type="button"
          onclick={nextStep}
          class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm"
        >
          Continue
        </button>
        {#if meta.optional}
          <button
            type="button"
            onclick={nextStep}
            class="w-full h-10 rounded-2xl text-xs font-semibold text-[var(--text-muted)]"
          >
            Skip this step
          </button>
        {/if}
      {:else}
        <button
          type="button"
          disabled={saving}
          onclick={finishOnboarding}
          class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-50"
        >
          {authState.user
            ? saving
              ? 'Saving your plan...'
              : `Confirm & Start ${APP_NAME}`
            : 'Create account to save your plan'}
        </button>
        {#if !authState.user}
          <a
            href={resolve('/auth')}
            class="w-full h-10 rounded-2xl border border-[var(--border)] text-xs font-semibold flex items-center justify-center"
          >
            I already have an account
          </a>
        {/if}
      {/if}
    </div>
  {/if}
</div>
