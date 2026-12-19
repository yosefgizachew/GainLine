<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { authState } from '#lib/auth/auth.svelte';
  import type { WorkoutExerciseRecord, WorkoutRecord, WorkoutSetRecord } from '#lib/exercises/types';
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
    detectWeightColumns,
    exportWeightCsv,
    previewWeightImport,
    WEIGHT_TEMPLATE_CSV,
  } from '#lib/importers/weight/index';
  import {
    detectWorkoutColumns,
    exportWorkoutsCsv,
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

  export type CsvSection = 'food' | 'workouts' | 'cardio' | 'weight';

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
          : 'Weight CSV',
  );

  const mappingFields = $derived(
    section === 'food'
      ? ['date', 'meal', 'name', 'kcal', 'protein', 'carbs', 'fat', 'servings']
      : section === 'weight'
        ? ['date', 'weight', 'bodyFat', 'note']
        : section === 'cardio'
          ? ['date', 'activity', 'duration', 'distance', 'avgHr', 'calories', 'notes']
          : ['date', 'workout', 'exercise', 'setNumber', 'setType', 'weight', 'reps', 'rir', 'rpe', 'notes'],
  );

  function autoDetect(hdrs: string[]) {
    if (section === 'food') mapping = detectFoodColumns(hdrs);
    else if (section === 'weight') mapping = detectWeightColumns(hdrs);
    else if (section === 'cardio') mapping = detectCardioColumns(hdrs);
    else mapping = detectWorkoutColumns(hdrs, workoutFormat);
  }

  function loadCsvContent(name: string, content: string) {
    fileName = name;
    csvText = content;
    const parsed = parseCsv(content);
    headers = parsed.headers;
    autoDetect(parsed.headers);
    unmatchedChoices = {};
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
    const existing = new Set<string>();
    return {
      kind: 'workouts' as const,
      data: previewWorkoutsImport(csvText, mapping, weightUnit, existing, duplicateStrategy, liftingState.allExercises),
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
    } else {
      csv = exportWorkoutsCsv(liftingState.workouts, liftingState.sets, liftingState.exerciseById, {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        unit: weightUnit,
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
      } else {
        const uid = authState.user?.id ?? 'local-user';
        const now = new Date().toISOString();
        const workoutsByKey = new Map<string, WorkoutRecord>();
        const weByKey = new Map<string, WorkoutExerciseRecord>();
        const newSets: WorkoutSetRecord[] = [];

        for (const r of preview.data.rows) {
          const exId =
            r.resolvedExerciseId ??
            unmatchedChoices[r.rawExerciseName] ??
            r.rawExerciseName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          if (exId === '__skip__') continue;

          const wKey = `${r.date}|${r.workoutName}`;
          let w = workoutsByKey.get(wKey);
          if (!w) {
            w = {
              id: uuid(),
              user_id: uid,
              name: r.workoutName,
              started_at: `${r.date}T12:00:00.000Z`,
              completed_at: `${r.date}T13:00:00.000Z`,
              notes: `batch:${batchId}`,
              routine_id: null,
              updated_at: now,
              deleted_at: null,
            };
            workoutsByKey.set(wKey, w);
            ids.push(w.id);
          }

          const weKey = `${wKey}|${exId}`;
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
            rir: r.rir,
            rpe: r.rpe,
            set_type: r.setType,
            notes: r.notes,
            superset_id: r.supersetId,
            completed_at: `${r.date}T12:30:00.000Z`,
            updated_at: now,
            deleted_at: null,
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
        <button type="button" onclick={() => (tab = 'import')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'import' ? 'bg-[var(--accent)] text-zinc-950' : 'text-[var(--text-muted)]'}">Import CSV</button>
        <button type="button" onclick={() => (tab = 'export')} class="min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer {tab === 'export' ? 'bg-[var(--accent)] text-zinc-950' : 'text-[var(--text-muted)]'}">Export CSV</button>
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
            <button type="button" onclick={pickFile} class="h-10 px-4 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold cursor-pointer">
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
              <p class="font-semibold text-[var(--text-muted)]">Dry-run preview</p>
              <div class="flex justify-between font-semibold">
                <span class="text-[var(--accent)]">{preview.data.rows.length} OK</span>
                <span class="text-[var(--text-muted)]">{preview.data.skippedDuplicates} skipped</span>
                <span class="text-[var(--danger)]">{preview.data.issues.length} errors</span>
              </div>
              {#if preview.data.issues.length > 0}
                <ul class="max-h-20 overflow-y-auto text-[11px] text-[var(--danger)]">
                  {#each preview.data.issues.slice(0, 8) as iss (iss.rowNumber)}
                    <li>Row {iss.rowNumber}: {iss.reason}</li>
                  {/each}
                </ul>
              {/if}
              {#if preview.kind === 'workouts' && preview.data.unmatchedExercises.length > 0}
                <div class="pt-2 border-t border-[var(--border)] space-y-1.5">
                  <p class="text-[11px] font-semibold text-[var(--warn)]">Unmatched exercises ({preview.data.unmatchedExercises.length})</p>
                  {#each preview.data.unmatchedExercises as rawName (rawName)}
                    <div class="flex items-center justify-between gap-2 text-[11px]">
                      <span class="truncate">{rawName}</span>
                      <button
                        type="button"
                        onclick={() => (unmatchedChoices = { ...unmatchedChoices, [rawName]: unmatchedChoices[rawName] === '__skip__' ? '' : '__skip__' })}
                        class="px-2 py-1 rounded-lg border border-[var(--border)] cursor-pointer"
                      >
                        {unmatchedChoices[rawName] === '__skip__' ? 'Skipping' : 'Create custom'}
                      </button>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>

            <button
              type="button"
              onclick={commitImport}
              disabled={importing || preview.data.rows.length === 0}
              class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm disabled:opacity-40 cursor-pointer"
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
          <button type="button" onclick={runExport} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm cursor-pointer">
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
    { value: 'generic', label: 'Generic / TrackFuel', description: 'Standard column names or custom mapping' },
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

<DatePickerSheet
  open={Boolean(pickDateFor)}
  value={pickDateFor === 'from' ? (fromDate || todayIso()) : (toDate || todayIso())}
  onSelect={(d) => {
    if (pickDateFor === 'from') fromDate = d;
    else if (pickDateFor === 'to') toDate = d;
  }}
  onClose={() => (pickDateFor = null)}
/>
