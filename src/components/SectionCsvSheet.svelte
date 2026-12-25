<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { APP_NAME } from '#lib/brand';
  import { authState } from '#lib/auth/auth.svelte';
  import { assertAuthenticatedUserId } from '#lib/auth/security';
  import { idbGet, idbPut } from '#lib/db/idb';
  import {
    MUSCLE_GROUPS,
    type MuscleSlug,
    type WorkoutExerciseRecord,
    type WorkoutRecord,
    type WorkoutSetRecord,
  } from '#lib/exercises/index';
  import {
    CARDIO_TEMPLATE_CSV,
    detectCardioColumns,
    type DistanceUnit,
    exportCardioCsv,
    previewCardioImport,
  } from '#lib/importers/cardio/index';
  import {
    detectFoodColumns,
    exportFoodCsv,
    FOOD_TEMPLATE_CSV,
    previewFoodImport,
  } from '#lib/importers/food/index';
  import { type DuplicateStrategy, parseCsv } from '#lib/importers/shared/csv';
  import {
    detectStepsColumns,
    exportStepsCsv,
    previewStepsImport,
    STEPS_TEMPLATE_CSV,
  } from '#lib/importers/steps/index';
  import {
    detectWeightColumns,
    exportWeightCsv,
    previewWeightImport,
    WEIGHT_TEMPLATE_CSV,
  } from '#lib/importers/weight/index';
  import {
    detectWorkoutColumns,
    exportSkippedRowsCsv,
    exportWorkoutsCsv,
    type FuzzballLike,
    normalizeExerciseText,
    previewWorkoutsImport,
    WORKOUTS_TEMPLATE_CSV,
    type WorkoutImportFormat,
  } from '#lib/importers/workouts/index';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { cardioState } from '#lib/state/cardio.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { todayIso, type UnitSystem, uuid } from '#lib/units/convert';
  import Icon from './Icon.svelte';
  import DatePickerSheet from './ui/DatePickerSheet.svelte';
  import PickerSheet from './ui/PickerSheet.svelte';
  import SelectTrigger from './ui/SelectTrigger.svelte';

  export type CsvSection = 'food' | 'workouts' | 'cardio' | 'weight' | 'steps';

  interface Props {
    open: boolean;
    section: CsvSection;
    onClose: () => void;
  }

  let { open, section, onClose }: Props = $props();

  let tab = $state<'import' | 'export'>('import');
  let fileName = $state('');
  let csvText = $state('');
  let headers = $state<string[]>([]);
  let mapping = $state<Record<string, string>>({});
  let workoutFormat = $state<WorkoutImportFormat>('generic');
  let weightUnit = $state<UnitSystem>('kg');
  let distanceUnit = $state<DistanceUnit>('km');
  let duplicateStrategy = $state<DuplicateStrategy>('skip');
  let importing = $state(false);
  let lastBatchId = $state<string | null>(null);
  let unmatchedChoices = $state<Record<string, string>>({});
  let customMuscleEdits = $state<Record<string, MuscleSlug>>({});
  let applyFutureAliases = $state(true);
  let savedAliases = $state<Map<string, string>>(new Map());
  let fuzzballMod = $state<FuzzballLike | null>(null);
  let resolveTargetName = $state<string | null>(null);
  let customMuscleTargetName = $state<string | null>(null);
  let importTimeZone = $state(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  let exportWorkoutFormat = $state<'trackfuel' | 'hevy'>('trackfuel');
  let exportFormatPickerOpen = $state(false);

  $effect(() => {
    if (open && section === 'workouts') {
      if (!fuzzballMod) {
        void import('fuzzball').then((m) => {
          fuzzballMod = m;
        });
      }
      void idbGet<{ key: string; value: Record<string, string> }>('meta', 'import_aliases_v1').then(
        (row) => {
          if (row?.value) savedAliases = new Map(Object.entries(row.value));
        },
      );
    }
  });

  let fromDate = $state('');
  let toDate = $state('');
  let pickDateFor = $state<'from' | 'to' | null>(null);

  let formatPickerOpen = $state(false);
  let dupPickerOpen = $state(false);
  let unitPickerOpen = $state(false);
  let mappingFieldOpen = $state<string | null>(null);

  const sectionTitle = $derived(
    section === 'food'
      ? 'Food CSV'
      : section === 'workouts'
        ? 'Workouts CSV'
        : section === 'cardio'
          ? 'Cardio CSV'
          : section === 'steps'
            ? 'Steps CSV'
            : 'Weight CSV',
  );

  const mappingFields = $derived(
    section === 'food'
      ? ['date', 'meal', 'name', 'kcal', 'protein', 'carbs', 'fat', 'servings']
      : section === 'weight'
        ? ['date', 'weight', 'bodyFat', 'note']
        : section === 'cardio'
          ? ['date', 'activity', 'duration', 'distance', 'avgHr', 'calories', 'notes']
          : section === 'steps'
            ? ['date', 'steps', 'source']
            : ['date', 'workout', 'exercise', 'setNumber', 'setType', 'weight', 'reps', 'rir', 'rpe', 'notes'],
  );

  function autoDetect(hdrs: string[]) {
    if (section === 'food') mapping = detectFoodColumns(hdrs);
    else if (section === 'weight') mapping = detectWeightColumns(hdrs);
    else if (section === 'cardio') mapping = detectCardioColumns(hdrs);
    else if (section === 'steps') {
      const m = detectStepsColumns(hdrs);
      mapping = { date: String(m.date), steps: String(m.steps), source: String(m.source) };
    }
    else mapping = detectWorkoutColumns(hdrs, workoutFormat);
  }

  function loadCsvContent(name: string, content: string) {
    fileName = name;
    csvText = content;
    const parsed = parseCsv(content);
    headers = parsed.headers;
    if (section === 'workouts') {
      const lowH = new Set(parsed.headers.map((h) => h.toLowerCase().trim()));
      if (lowH.has('exercise_title') && lowH.has('start_time')) workoutFormat = 'hevy';
      else if (lowH.has('workout name') && lowH.has('set order')) workoutFormat = 'strong';
    }
    autoDetect(parsed.headers);
    unmatchedChoices = {};
    customMuscleEdits = {};
  }

  async function pickFile() {
    const f = await getPlatform().files.pickFile('.csv,text/csv');
    if (f) loadCsvContent(f.name, f.content);
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (!file || !file.name.toLowerCase().endsWith('.csv')) {
      appState.toast('Please drop a .csv file', 'error');
      return;
    }
    loadCsvContent(file.name, await file.text());
  }

  const preview = $derived.by(() => {
    if (!csvText || headers.length === 0) return null;
    if (section === 'food') {
      const existing = new Set(
        appState.foods
          .filter((f) => !f.deleted_at)
          .map((f) => `${f.date}|${f.meal_slot}|${f.name.toLowerCase()}|${Math.round(f.kcal)}`),
      );
      return { kind: 'food' as const, data: previewFoodImport(csvText, mapping, existing, duplicateStrategy) };
    }
    if (section === 'weight') {
      const existing = new Set(appState.activeWeights.map((w) => w.date));
      return { kind: 'weight' as const, data: previewWeightImport(csvText, mapping, weightUnit, existing, duplicateStrategy) };
    }
    if (section === 'cardio') {
      const existing = new Set(
        cardioState.activeCardio.map((c) => `${c.date}|${c.activity_type}|${c.duration_min}`),
      );
      return { kind: 'cardio' as const, data: previewCardioImport(csvText, mapping, distanceUnit, existing, duplicateStrategy) };
    }
    if (section === 'steps') {
      const colMap = {
        date: Number(mapping.date ?? 0),
        steps: Number(mapping.steps ?? 1),
        source: Number(mapping.source ?? -1),
      };
      const data = previewStepsImport(csvText, colMap, cardioState.steps, duplicateStrategy);
      return {
        kind: 'steps' as const,
        data: {
          rows: data.rows.filter((r) => !r.error && (!r.isDuplicate || duplicateStrategy !== 'skip')),
          skippedDuplicates: duplicateStrategy === 'skip' ? data.duplicateCount : 0,
          overwrittenDuplicates: duplicateStrategy === 'overwrite' ? data.duplicateCount : 0,
          issues: data.rows
            .filter((r) => Boolean(r.error))
            .map((r) => ({ rowNumber: r.rowNumber, severity: 'error' as const, reason: r.error ?? 'Invalid row' })),
        },
      };
    }
    const existing = new Set<string>(
      liftingState.sets
        .filter((s) => !s.deleted_at)
        .map((s) => {
          const w = liftingState.workouts.find((wk) => wk.id === s.workout_id);
          const ex = liftingState.exerciseById.get(s.exercise_id);
          const ts = w?.started_at ?? s.completed_at ?? '';
          return `${ts}|${(ex?.name ?? s.exercise_id).toLowerCase()}|${s.set_number - 1}|${s.weight_kg}|${s.reps}`;
        }),
    );
    return {
      kind: 'workouts' as const,
      data: previewWorkoutsImport(csvText, mapping, weightUnit, existing, duplicateStrategy, liftingState.allExercises, {
        source: workoutFormat,
        savedAliases,
        fuzzball: fuzzballMod,
        timeZone: importTimeZone,
      }),
    };
  });

  async function downloadTemplate() {
    const tpl =
      section === 'food'
        ? FOOD_TEMPLATE_CSV
        : section === 'weight'
          ? WEIGHT_TEMPLATE_CSV
          : section === 'cardio'
            ? CARDIO_TEMPLATE_CSV
            : section === 'steps'
              ? STEPS_TEMPLATE_CSV
              : WORKOUTS_TEMPLATE_CSV;
    await getPlatform().files.saveFile(`trackfuel-${section}-template.csv`, tpl, 'text/csv');
  }

  async function runExport() {
    let csv = '';
    if (section === 'food') {
      csv = exportFoodCsv(appState.foods, { fromDate: fromDate || undefined, toDate: toDate || undefined });
    } else if (section === 'weight') {
      csv = exportWeightCsv(appState.weights, { fromDate: fromDate || undefined, toDate: toDate || undefined, unit: weightUnit });
    } else if (section === 'cardio') {
      csv = exportCardioCsv(cardioState.cardio, { fromDate: fromDate || undefined, toDate: toDate || undefined, distanceUnit });
    } else if (section === 'steps') {
      csv = exportStepsCsv(cardioState.steps, fromDate || undefined, toDate || undefined);
    } else {
      csv = exportWorkoutsCsv(liftingState.workouts, liftingState.sets, liftingState.exerciseById, {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        unit: weightUnit,
        format: exportWorkoutFormat,
        nameStyle: liftingState.nameStyle,
        userNames: liftingState.userExerciseNames,
      });
    }
    await getPlatform().files.saveFile(`trackfuel-${section}-${todayIso()}.csv`, csv, 'text/csv');
    appState.toast(`${sectionTitle} exported`, 'success');
  }

  // Track batch IDs for undo
  let undoRecordIds = $state<string[]>([]);

  async function commitImport() {
    if (!preview || preview.data.rows.length === 0 || importing) return;
    importing = true;
    const batchId = uuid();
    const ids: string[] = [];

    try {
      if (preview.kind === 'food') {
        const before = new Set(appState.foods.map((f) => f.id));
        for (const r of preview.data.rows) {
          await appState.addFoodLog({
            date: r.date,
            meal_slot: r.meal_slot,
            name: r.name,
            kcal: r.kcal,
            protein_g: r.protein_g,
            carbs_g: r.carbs_g,
            fat_g: r.fat_g,
            servings: r.servings,
          });
        }
        for (const f of appState.foods) if (!before.has(f.id)) ids.push(f.id);
      } else if (preview.kind === 'weight') {
        const before = new Set(appState.weights.map((w) => w.id));
        for (const r of preview.data.rows) {
          await appState.logWeight(r.date, r.weight_kg, r.note);
        }
        for (const w of appState.weights) if (!before.has(w.id)) ids.push(w.id);
      } else if (preview.kind === 'cardio') {
        const before = new Set(cardioState.cardio.map((c) => c.id));
        for (const r of preview.data.rows) {
          await cardioState.addCardio({
            date: r.date,
            activity_type: r.activity_type,
            duration_min: r.duration_min,
            distance_km: r.distance_km,
            avg_hr: r.avg_hr,
            max_hr: null,
            calories: r.calories,
            rpe: null,
            zone_minutes: {},
            notes: r.notes,
          });
        }
        for (const c of cardioState.cardio) if (!before.has(c.id)) ids.push(c.id);
      } else if (preview.kind === 'steps') {
        await cardioState.importStepsRows(preview.data.rows.map((r) => ({ date: r.date, steps: r.steps, source: r.source })));
      } else {
        const uid = assertAuthenticatedUserId(authState.user?.id);
        const now = new Date().toISOString();
        const workoutsByKey = new Map<string, WorkoutRecord>();
        const weByKey = new Map<string, WorkoutExerciseRecord>();
        const newSets: WorkoutSetRecord[] = [];
        const createdCustomIds = new Map<string, string>();
        const nextAliases = new Map(savedAliases);

        for (const r of preview.data.rows) {
          const choice = unmatchedChoices[r.rawExerciseName];
          if (choice === '__skip__') continue;

          let exId = r.resolvedExerciseId;
          if (choice && choice !== '__custom__') {
            exId = choice;
            if (applyFutureAliases) {
              nextAliases.set(`${workoutFormat}:${normalizeExerciseText(r.rawExerciseName)}`, exId);
            }
          }

          if (!exId) {
            let customId = createdCustomIds.get(r.rawExerciseName);
            if (!customId) {
              const existingCustom = liftingState.allExercises.find(
                (e) => e.name.toLowerCase() === r.rawExerciseName.toLowerCase(),
              );
              if (existingCustom) {
                customId = existingCustom.id;
              } else {
                const res = preview.data.resolutions[r.rawExerciseName];
                const created = await liftingState.saveCustomExercise({
                  name: r.rawExerciseName,
                  primary_muscle: customMuscleEdits[r.rawExerciseName] ?? res?.guessedMuscle ?? 'chest',
                  secondary_muscles: [],
                  region_emphasis: '',
                  equipment: res?.guessedEquipment ?? ['other'],
                  mechanic: 'compound',
                  force: 'push',
                  level: 'intermediate',
                  instructions: [`Imported custom exercise: ${r.rawExerciseName}`],
                  cues: [],
                  common_mistakes: [],
                  aliases: [r.rawExerciseName],
                  media: [],
                });
                customId = created.id;
              }
              createdCustomIds.set(r.rawExerciseName, customId);
            }
            exId = customId;
          }

          const wKey = `${r.startTimestampIso}|${r.workoutName}`;
          let w = workoutsByKey.get(wKey);
          if (!w) {
            w = {
              id: uuid(),
              user_id: uid,
              name: r.workoutName,
              started_at: r.startTimestampIso,
              completed_at: r.endTimestampIso ?? r.startTimestampIso,
              notes: r.workoutDescription ? `${r.workoutDescription} (batch:${batchId})` : `batch:${batchId}`,
              routine_id: null,
              updated_at: now,
              deleted_at: null,
            };
            workoutsByKey.set(wKey, w);
            ids.push(w.id);
          }

          const weKey = `${wKey}|${exId}|${r.rawExerciseName}`;
          let we = weByKey.get(weKey);
          if (!we) {
            we = {
              id: uuid(),
              user_id: uid,
              workout_id: w.id,
              exercise_id: exId,
              sort_order: weByKey.size,
              superset_id: r.supersetId,
              notes: r.notes,
              updated_at: now,
              deleted_at: null,
            };
            weByKey.set(weKey, we);
          }

          newSets.push({
            id: uuid(),
            user_id: uid,
            workout_id: w.id,
            workout_exercise_id: we.id,
            exercise_id: exId,
            set_number: r.setNumber,
            weight_kg: r.weight_kg,
            reps: r.reps,
            partial_reps: r.partial_reps ?? null,
            rir: r.rir,
            rpe: r.rpe,
            set_type: r.setType,
            notes: r.notes,
            superset_id: r.supersetId,
            completed_at: r.startTimestampIso,
            updated_at: now,
            deleted_at: null,
          });
        }

        if (applyFutureAliases && nextAliases.size !== savedAliases.size) {
          savedAliases = nextAliases;
          await idbPut('meta', {
            key: 'import_aliases_v1',
            value: Object.fromEntries(nextAliases),
          });
        }

        await liftingState.saveImportedWorkouts([...workoutsByKey.values()], [...weByKey.values()], newSets);
      }

      undoRecordIds = ids;
      lastBatchId = batchId;
      appState.toast(`Imported ${preview.data.rows.length} rows`, 'success');
      csvText = '';
      headers = [];
      fileName = '';
    } finally {
      importing = false;
    }
  }

  async function undoLast() {
    if (!lastBatchId || undoRecordIds.length === 0) return;
    if (section === 'food') {
      for (const id of undoRecordIds) await appState.deleteFoodLog(id);
    } else if (section === 'weight') {
      for (const id of undoRecordIds) await appState.deleteWeight(id);
    } else if (section === 'cardio') {
      for (const id of undoRecordIds) await cardioState.deleteCardio(id);
    } else {
      const idSet = new Set(undoRecordIds);
      const now = new Date().toISOString();
      liftingState.workouts = liftingState.workouts.map((w) =>
        idSet.has(w.id) ? { ...w, deleted_at: now, updated_at: now } : w,
      );
      liftingState.sets = liftingState.sets.map((s) =>
        idSet.has(s.workout_id) ? { ...s, deleted_at: now, updated_at: now } : s,
      );
    }
    lastBatchId = null;
    undoRecordIds = [];
    appState.toast('Last import undone', 'info');
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={sectionTitle}>
    <button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" transition:fade={{ duration: 150 }} onclick={onClose} aria-label="Close"></button>
    <div transition:fly={{ y: 260, duration: 220 }} class="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 pb-6 pb-safe max-h-[88vh] overflow-y-auto space-y-4 shadow-2xl">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-bold">{sectionTitle}</h2>
        <button type="button" onclick={onClose} class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={17} />
        </button>
      </div>

      <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
        <button type="button" onclick={() => (tab = 'import')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'import' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}">Import CSV</button>
        <button type="button" onclick={() => (tab = 'export')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'export' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}">Export CSV</button>
      </div>

      {#if tab === 'import'}
        <div
          ondragover={(e) => e.preventDefault()}
          ondrop={handleDrop}
          role="region"
          aria-label="CSV file dropzone"
          class="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] p-4 text-center space-y-2.5"
        >
          <p class="text-xs text-[var(--text-muted)]">{fileName || 'Drop a .csv file here or choose from device'}</p>
          <div class="flex gap-2 justify-center">
            <button type="button" onclick={pickFile} class="h-10 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">
              Choose CSV
            </button>
            <button type="button" onclick={downloadTemplate} class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer">
              Template CSV
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          {#if section === 'workouts'}
            <SelectTrigger label="Format" valueLabel={workoutFormat.toUpperCase()} onclick={() => (formatPickerOpen = true)} />
          {/if}
          {#if section !== 'food'}
            <SelectTrigger
              label="Unit"
              valueLabel={section === 'cardio' ? distanceUnit : weightUnit}
              onclick={() => (unitPickerOpen = true)}
            />
          {/if}
          <SelectTrigger label="Duplicates" valueLabel={duplicateStrategy} onclick={() => (dupPickerOpen = true)} />
        </div>

        {#if section === 'workouts'}
          <p class="text-[11px] text-[var(--text-muted)] px-1">
            {#if workoutFormat === 'hevy'}
              Hevy export: Settings → Export &amp; Import Data → Export Workouts (.csv).
            {:else if workoutFormat === 'strong'}
              Strong export: Profile → Settings → Export Workout Data (.csv).
            {:else}
              Upload any workout CSV and map columns below.
            {/if}
          </p>
        {/if}

        {#if lastBatchId}
          <button type="button" onclick={undoLast} class="w-full min-h-[40px] rounded-xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[var(--warn)] text-xs font-semibold cursor-pointer">
            Undo last import
          </button>
        {/if}

        {#if headers.length > 0}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2">
            <p class="text-xs font-semibold">Column mapping</p>
            <div class="grid grid-cols-2 gap-2">
              {#each mappingFields as field (field)}
                <SelectTrigger
                  label={field}
                  valueLabel={mapping[field] || '(skip)'}
                  onclick={() => (mappingFieldOpen = field)}
                />
              {/each}
            </div>
          </div>

          {#if preview}
            <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2 text-xs">
              <p class="font-semibold text-[var(--text-muted)]">Import report (dry run)</p>
              {#if preview.kind === 'workouts'}
                <div class="grid grid-cols-3 gap-1.5 text-[11px]">
                  <div class="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1.5">
                    <span class="text-[var(--text-subtle)] block">Rows / Sets</span>
                    <span class="font-bold text-[var(--accent)]">{preview.data.rowsRead} / {preview.data.rows.length}</span>
                  </div>
                  <div class="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1.5">
                    <span class="text-[var(--text-subtle)] block">Workouts</span>
                    <span class="font-bold">{preview.data.workoutsCount}</span>
                  </div>
                  <div class="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-1.5">
                    <span class="text-[var(--text-subtle)] block">Skipped</span>
                    <span class="font-bold {preview.data.skippedRows.length > 0 ? 'text-[var(--danger)]' : ''}">{preview.data.skippedRows.length}</span>
                  </div>
                </div>
                <div class="flex flex-wrap gap-2 text-[11px] text-[var(--text-muted)]">
                  <span>Auto-matched: <strong class="text-[var(--accent)]">{preview.data.autoMatchedCount}</strong></span>
                  <span>Needs review: <strong class="text-[var(--warn)]">{preview.data.needsReviewCount}</strong></span>
                  <span>Custom: <strong>{preview.data.customCount}</strong></span>
                  <span>Dupes skipped: <strong>{preview.data.skippedDuplicates}</strong></span>
                </div>
                {#if preview.data.skippedRows.length > 0}
                  <button
                    type="button"
                    onclick={() =>
                      getPlatform().files.saveFile(
                        'trackfuel-skipped-rows.csv',
                        exportSkippedRowsCsv(preview.data.skippedRows),
                        'text/csv',
                      )}
                    class="px-3 py-1.5 rounded-xl border border-[var(--danger)]/40 text-[var(--danger)] text-[11px] font-semibold cursor-pointer"
                  >
                    Download skipped rows CSV ({preview.data.skippedRows.length})
                  </button>
                {/if}
              {:else}
                <div class="flex justify-between font-semibold">
                  <span class="text-[var(--accent)]">{preview.data.rows.length} OK</span>
                  <span class="text-[var(--text-muted)]">{preview.data.skippedDuplicates} skipped</span>
                  <span class="text-[var(--danger)]">{preview.data.issues.length} errors</span>
                </div>
              {/if}

              {#if preview.data.issues.length > 0}
                <ul class="max-h-20 overflow-y-auto text-[11px] text-[var(--danger)]">
                  {#each preview.data.issues.slice(0, 8) as iss, issIdx (`${iss.rowNumber}-${issIdx}-${iss.reason}`)}
                    <li>Row {iss.rowNumber}: {iss.reason}</li>
                  {/each}
                </ul>
              {/if}

              {#if preview.kind === 'workouts' && preview.data.unmatchedExercises.length > 0}
                <div class="pt-2 border-t border-[var(--border)] space-y-2">
                  <div class="flex items-center justify-between">
                    <p class="text-[11px] font-semibold text-[var(--warn)]">Resolve exercises ({preview.data.unmatchedExercises.length})</p>
                    <button
                      type="button"
                      onclick={() => (applyFutureAliases = !applyFutureAliases)}
                      class="text-[10px] font-semibold px-2 py-0.5 rounded-lg border cursor-pointer {applyFutureAliases ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-muted)]'}"
                    >
                      {applyFutureAliases ? '✓ Save mappings' : 'One-time only'}
                    </button>
                  </div>
                  <div class="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                    {#each [...new Set(preview.data.unmatchedExercises)] as rawName (rawName)}
                      {@const res = preview.data.resolutions[rawName]}
                      {@const choice = unmatchedChoices[rawName]}
                      {@const chosenEx = choice && choice !== '__skip__' && choice !== '__custom__' ? liftingState.exerciseById.get(choice) : null}
                      <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-2 space-y-1">
                        <div class="flex items-center justify-between gap-2 text-[11px]">
                          <span class="font-semibold truncate">{rawName}</span>
                          <button
                            type="button"
                            onclick={() => (resolveTargetName = rawName)}
                            class="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--accent)] font-semibold shrink-0 cursor-pointer"
                          >
                            {choice === '__skip__'
                              ? 'Skip'
                              : chosenEx
                                ? chosenEx.name
                                : res?.status === 'needs_review' && res.suggestions[0]
                                  ? `Review (${res.suggestions[0].exercise.name})`
                                  : 'Keep as custom'}
                          </button>
                        </div>
                        {#if !chosenEx && choice !== '__skip__'}
                          <div class="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                            <span>Guessed muscle: {customMuscleEdits[rawName] ?? res?.guessedMuscle ?? 'chest'}</span>
                            <button type="button" onclick={() => (customMuscleTargetName = rawName)} class="underline cursor-pointer">
                              Edit muscle
                            </button>
                          </div>
                        {/if}
                      </div>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>

            <button
              type="button"
              onclick={commitImport}
              disabled={importing || preview.data.rows.length === 0}
              class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm disabled:opacity-40 cursor-pointer"
            >
              {importing ? 'Importing...' : `Confirm import (${preview.data.rows.length} rows)`}
            </button>
          {/if}
        {/if}
      {:else}
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-2">
            <SelectTrigger label="From date" valueLabel={fromDate || 'All time'} onclick={() => (pickDateFor = 'from')} />
            <SelectTrigger label="To date" valueLabel={toDate || 'Today'} onclick={() => (pickDateFor = 'to')} />
          </div>
          {#if section !== 'food'}
            <SelectTrigger
              label="Export unit"
              valueLabel={section === 'cardio' ? distanceUnit : weightUnit}
              onclick={() => (unitPickerOpen = true)}
            />
          {/if}
          {#if section === 'workouts'}
            <SelectTrigger
              label="Export format / names"
              valueLabel={exportWorkoutFormat === 'hevy' ? 'Hevy-compatible' : APP_NAME}
              onclick={() => (exportFormatPickerOpen = true)}
            />
          {/if}
          <button type="button" onclick={runExport} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">
            Download {sectionTitle}
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}

<PickerSheet
  open={formatPickerOpen}
  title="Workout CSV Format"
  value={workoutFormat}
  options={[
    { value: 'generic', label: `Generic / ${APP_NAME}`, description: 'Standard column names or custom mapping' },
    { value: 'hevy', label: 'Hevy Export', description: 'title, start_time, exercise_title, set_index' },
    { value: 'strong', label: 'Strong Export', description: 'Date, Workout Name, Exercise Name, Set Order' },
  ]}
  onSelect={(v) => {
    workoutFormat = v as WorkoutImportFormat;
    if (headers.length) autoDetect(headers);
  }}
  onClose={() => (formatPickerOpen = false)}
/>

<PickerSheet
  open={dupPickerOpen}
  title="Duplicate Handling"
  value={duplicateStrategy}
  options={[
    { value: 'skip', label: 'Skip duplicates', description: 'Keep existing entries untouched' },
    { value: 'overwrite', label: 'Overwrite', description: 'Replace matching entries' },
    { value: 'import', label: 'Import anyway', description: 'Allow duplicate rows' },
  ]}
  onSelect={(v) => (duplicateStrategy = v as DuplicateStrategy)}
  onClose={() => (dupPickerOpen = false)}
/>

<PickerSheet
  open={unitPickerOpen}
  title="Unit"
  value={section === 'cardio' ? distanceUnit : weightUnit}
  options={section === 'cardio'
    ? [{ value: 'km', label: 'Kilometers (km)' }, { value: 'mi', label: 'Miles (mi)' }]
    : [{ value: 'kg', label: 'Kilograms (kg)' }, { value: 'lb', label: 'Pounds (lb)' }]}
  onSelect={(v) => {
    if (section === 'cardio') distanceUnit = v as DistanceUnit;
    else weightUnit = v as UnitSystem;
  }}
  onClose={() => (unitPickerOpen = false)}
/>

<PickerSheet
  open={Boolean(mappingFieldOpen)}
  title="Map column: {mappingFieldOpen ?? ''}"
  value={mappingFieldOpen ? (mapping[mappingFieldOpen] ?? '') : ''}
  options={[{ value: '', label: '(skip)' }, ...headers.map((h) => ({ value: h, label: h }))]}
  onSelect={(v) => {
    if (mappingFieldOpen) mapping = { ...mapping, [mappingFieldOpen]: v };
  }}
  onClose={() => (mappingFieldOpen = null)}
/>

<PickerSheet
  open={exportFormatPickerOpen}
  title="Export Format & Names"
  value={exportWorkoutFormat}
  options={[
    { value: 'trackfuel', label: APP_NAME, description: 'Uses your active Exercise Name Style' },
    { value: 'hevy', label: 'Hevy-compatible', description: 'Hevy column layout + Movement (Equipment) names' },
  ]}
  onSelect={(v) => (exportWorkoutFormat = v as 'trackfuel' | 'hevy')}
  onClose={() => (exportFormatPickerOpen = false)}
/>

<DatePickerSheet
  open={Boolean(pickDateFor)}
  value={pickDateFor === 'from' ? (fromDate || todayIso()) : (toDate || todayIso())}
  onSelect={(d) => {
    if (pickDateFor === 'from') fromDate = d;
    else if (pickDateFor === 'to') toDate = d;
  }}
  onClose={() => (pickDateFor = null)}
/>

<PickerSheet
  open={Boolean(resolveTargetName)}
  title="Resolve: {resolveTargetName ?? ''}"
  searchable={true}
  value={resolveTargetName ? (unmatchedChoices[resolveTargetName] ?? '__custom__') : '__custom__'}
  options={[
    { value: '__custom__', label: 'Keep as custom exercise', description: `Creates "${resolveTargetName ?? ''}" with exact name` },
    { value: '__skip__', label: 'Skip all sets for this exercise' },
    ...(resolveTargetName && preview?.kind === 'workouts'
      ? (preview.data.resolutions[resolveTargetName]?.suggestions ?? []).map((s) => ({
          value: s.exercise.id,
          label: `Suggested: ${s.exercise.name}`,
          subtitle: `${Math.round(s.score * 100)}%`,
        }))
      : []),
    ...liftingState.allExercises.slice(0, 120).map((ex) => ({
      value: ex.id,
      label: ex.name,
      subtitle: ex.primary_muscle,
    })),
  ]}
  onSelect={(v) => {
    if (resolveTargetName) {
      unmatchedChoices = { ...unmatchedChoices, [resolveTargetName]: v };
    }
  }}
  onClose={() => (resolveTargetName = null)}
/>

<PickerSheet
  open={Boolean(customMuscleTargetName)}
  title="Muscle group for custom exercise"
  value={customMuscleTargetName ? (customMuscleEdits[customMuscleTargetName] ?? 'chest') : 'chest'}
  options={MUSCLE_GROUPS.map((m) => ({ value: m.slug, label: m.name }))}
  onSelect={(v) => {
    if (customMuscleTargetName) {
      customMuscleEdits = { ...customMuscleEdits, [customMuscleTargetName]: v as MuscleSlug };
    }
  }}
  onClose={() => (customMuscleTargetName = null)}
/>
