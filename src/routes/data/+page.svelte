<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { authState } from '#lib/auth/auth.svelte';
  import type { WorkoutExerciseRecord, WorkoutRecord, WorkoutSetRecord } from '#lib/exercises/types';
  import {
    detectColumnMapping,
    exportCardioCsv,
    exportLiftingCsv,
    exportNutritionCsv,
    exportWeightCsv,
    type ImportDataset,
    parseCsv,
    type ParsedLiftingRow,
    type ParsedNutritionRow,
    type ParsedWeightRow,
    previewLiftingImport,
    previewNutritionImport,
    previewWeightImport,
  } from '#lib/importers/index';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { cardioState } from '#lib/state/cardio.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { todayIso, type UnitSystem, uuid } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';

  let dataset = $state<ImportDataset>('nutrition');
  let unit = $state<UnitSystem>('kg');
  let fileName = $state('');
  let csvText = $state('');
  let headers = $state<string[]>([]);
  let mapping = $state<Record<string, string>>({});
  let dryRunDone = $state(false);
  let lastImportUndo = $state<{
    dataset: ImportDataset;
    foodIds: string[];
    weightIds: string[];
    workoutIds: string[];
  } | null>(null);

  onMount(() => {
    void liftingState.ensureLoaded();
    void cardioState.ensureLoaded();
  });

  const mappingFields = $derived(
    dataset === 'weight'
      ? ['date', 'weight', 'note']
      : dataset === 'nutrition'
        ? ['date', 'meal', 'name', 'kcal', 'protein', 'carbs', 'fat']
        : ['date', 'workout', 'exercise', 'setNumber', 'setType', 'weight', 'reps', 'rir'],
  );

  const preview = $derived.by(() => {
    if (!csvText || headers.length === 0) return null;
    if (dataset === 'nutrition') {
      const existing = new Set(
        appState.foods
          .filter((f) => !f.deleted_at)
          .map((f) => `${f.date}|${f.meal_slot}|${f.name.toLowerCase()}|${Math.round(f.kcal)}`),
      );
      return previewNutritionImport(csvText, mapping, existing);
    }
    if (dataset === 'weight') {
      const existing = new Set(appState.activeWeights.map((w) => w.date));
      return previewWeightImport(csvText, mapping, unit, existing);
    }
    const existing = new Set<string>();
    return previewLiftingImport(csvText, mapping, unit, existing);
  });

  async function pickCsvFile() {
    const picked = await getPlatform().files.pickFile('.csv,text/csv');
    if (!picked) return;
    fileName = picked.name;
    csvText = picked.content;
    const parsed = parseCsv(picked.content);
    headers = parsed.headers;
    mapping = detectColumnMapping(parsed.headers, dataset);
    dryRunDone = false;
  }

  function switchDataset(next: ImportDataset) {
    dataset = next;
    if (headers.length > 0) {
      mapping = detectColumnMapping(headers, next);
    }
    dryRunDone = false;
  }

  async function commitImport() {
    if (!preview || preview.rows.length === 0) return;

    if (dataset === 'nutrition') {
      const rows = preview.rows as ParsedNutritionRow[];
      const before = new Set(appState.foods.map((f) => f.id));
      for (const r of rows) {
        await appState.addFoodLog({
          date: r.date,
          meal_slot: r.meal_slot,
          name: r.name,
          kcal: r.kcal,
          protein_g: r.protein_g,
          carbs_g: r.carbs_g,
          fat_g: r.fat_g,
        });
      }
      const added = appState.foods.filter((f) => !before.has(f.id)).map((f) => f.id);
      lastImportUndo = { dataset, foodIds: added, weightIds: [], workoutIds: [] };
    } else if (dataset === 'weight') {
      const rows = preview.rows as ParsedWeightRow[];
      const before = new Set(appState.weights.map((w) => w.id));
      for (const r of rows) {
        await appState.logWeight(r.date, r.weight_kg, r.note);
      }
      const added = appState.weights.filter((w) => !before.has(w.id)).map((w) => w.id);
      lastImportUndo = { dataset, foodIds: [], weightIds: added, workoutIds: [] };
    } else {
      const rows = preview.rows as ParsedLiftingRow[];
      const uid = authState.user?.id ?? 'local-user';
      const now = new Date().toISOString();
      const workoutsByKey = new Map<string, WorkoutRecord>();
      const weByKey = new Map<string, WorkoutExerciseRecord>();
      const newSets: WorkoutSetRecord[] = [];

      for (const r of rows) {
        const wKey = `${r.date}|${r.workoutName}`;
        let w = workoutsByKey.get(wKey);
        if (!w) {
          w = {
            id: uuid(),
            user_id: uid,
            name: r.workoutName,
            started_at: `${r.date}T12:00:00.000Z`,
            completed_at: `${r.date}T13:00:00.000Z`,
            notes: 'Imported CSV',
            routine_id: null,
            updated_at: now,
            deleted_at: null,
          };
          workoutsByKey.set(wKey, w);
        }
        const weKey = `${wKey}|${r.exerciseId}`;
        let we = weByKey.get(weKey);
        if (!we) {
          we = {
            id: uuid(),
            user_id: uid,
            workout_id: w.id,
            exercise_id: r.exerciseId,
            sort_order: weByKey.size,
            superset_id: null,
            notes: '',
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
          exercise_id: r.exerciseId,
          set_number: r.setNumber,
          weight_kg: r.weight_kg,
          reps: r.reps,
          rir: r.rir,
          rpe: null,
          set_type: r.setType,
          notes: '',
          superset_id: null,
          completed_at: `${r.date}T12:30:00.000Z`,
          updated_at: now,
          deleted_at: null,
        });
      }

      const workouts = [...workoutsByKey.values()];
      await liftingState.saveImportedWorkouts(workouts, [...weByKey.values()], newSets);
      lastImportUndo = {
        dataset,
        foodIds: [],
        weightIds: [],
        workoutIds: workouts.map((w) => w.id),
      };
    }

    appState.toast(`Imported ${preview.rows.length} rows`, 'success');
    csvText = '';
    headers = [];
    fileName = '';
  }

  async function undoLastImport() {
    if (!lastImportUndo) return;
    if (lastImportUndo.dataset === 'nutrition') {
      for (const id of lastImportUndo.foodIds) await appState.deleteFoodLog(id);
    } else if (lastImportUndo.dataset === 'weight') {
      for (const id of lastImportUndo.weightIds) await appState.deleteWeight(id);
    } else {
      const ids = new Set(lastImportUndo.workoutIds);
      const now = new Date().toISOString();
      liftingState.workouts = liftingState.workouts.map((w) =>
        ids.has(w.id) ? { ...w, deleted_at: now, updated_at: now } : w,
      );
      liftingState.sets = liftingState.sets.map((s) =>
        ids.has(s.workout_id) ? { ...s, deleted_at: now, updated_at: now } : s,
      );
    }
    lastImportUndo = null;
    appState.toast('Last import undone', 'info');
  }

  async function download(name: string, content: string, mime = 'text/csv') {
    await getPlatform().files.saveFile(name, content, mime);
    appState.toast(`Exported ${name}`, 'success');
  }
</script>

<div class="space-y-5">
  <header class="flex items-center gap-2.5">
    <a
      href={resolve('/settings')}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
      aria-label="Back to Settings"
    >
      <Icon name="chevron-left" size={18} />
    </a>
    <div>
      <h1 class="text-xl font-bold tracking-tight">CSV Import & Export</h1>
      <p class="text-xs text-[var(--text-muted)]">One-tap exports, column mapping, dry run, and undo.</p>
    </div>
  </header>

  <!-- One-tap Exports -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <h2 class="text-sm font-semibold">Export datasets</h2>
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        onclick={() => download(`trackfuel-nutrition-${todayIso()}.csv`, exportNutritionCsv(appState.foods))}
        class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
      >
        Nutrition CSV
      </button>
      <button
        type="button"
        onclick={() =>
          download(
            `trackfuel-lifting-${todayIso()}.csv`,
            exportLiftingCsv(
              liftingState.workouts,
              liftingState.sets,
              new Map(liftingState.allExercises.map((e) => [e.id, e.name])),
            ),
          )}
        class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
      >
        Lifting CSV
      </button>
      <button
        type="button"
        onclick={() => download(`trackfuel-cardio-${todayIso()}.csv`, exportCardioCsv(cardioState.cardio))}
        class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
      >
        Cardio CSV
      </button>
      <button
        type="button"
        onclick={() => download(`trackfuel-weight-${todayIso()}.csv`, exportWeightCsv(appState.weights))}
        class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
      >
        Weight CSV
      </button>
    </div>
    <button
      type="button"
      onclick={() => download(`trackfuel-backup-${todayIso()}.json`, appState.exportJson(), 'application/json')}
      class="w-full min-h-[42px] rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
    >
      Full JSON Backup
    </button>
  </section>

  <!-- Importer -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3.5">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">Import CSV</h2>
      {#if lastImportUndo}
        <button type="button" onclick={undoLastImport} class="text-xs font-semibold text-[var(--warn)] cursor-pointer">
          Undo last import
        </button>
      {/if}
    </div>

    <div class="grid grid-cols-3 gap-1.5">
      {#each (['nutrition', 'lifting', 'weight'] as const) as ds (ds)}
        <button
          type="button"
          onclick={() => switchDataset(ds)}
          class="min-h-[38px] rounded-xl border text-xs font-semibold capitalize cursor-pointer {dataset === ds
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
        >
          {ds}
        </button>
      {/each}
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        onclick={pickCsvFile}
        class="flex-1 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
      >
        {fileName ? fileName : 'Choose CSV file...'}
      </button>
      {#if dataset !== 'nutrition'}
        <select bind:value={unit} class="min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold">
          <option value="kg">kg</option>
          <option value="lb">lb</option>
        </select>
      {/if}
    </div>

    {#if dataset === 'lifting'}
      <p class="text-[11px] text-[var(--text-subtle)]">
        Auto-detects Strong/Hevy-style columns and matches aliases (e.g. "BB bench"). Map any mismatched column below before importing.
      </p>
    {/if}

    {#if headers.length > 0}
      <div class="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3">
        <p class="text-xs font-semibold">Column mapping</p>
        <div class="grid grid-cols-2 gap-2">
          {#each mappingFields as field (field)}
            <div>
              <label class="block text-[10px] text-[var(--text-subtle)] uppercase mb-0.5" for="map-{field}">{field}</label>
              <select
                id="map-{field}"
                value={mapping[field] ?? ''}
                onchange={(e) => (mapping = { ...mapping, [field]: e.currentTarget.value })}
                class="w-full min-h-[34px] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 text-xs"
              >
                <option value="">(skip)</option>
                {#each headers as h (h)}
                  <option value={h}>{h}</option>
                {/each}
              </select>
            </div>
          {/each}
        </div>
      </div>

      {#if preview}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-2 text-xs">
          <div class="flex items-center justify-between font-semibold">
            <span class="text-[var(--accent)]">{preview.rows.length} valid rows</span>
            <span class="text-[var(--text-muted)]">{preview.duplicatesSkipped} duplicates skipped</span>
            <span class="text-[var(--danger)]">{preview.issues.length} errors</span>
          </div>
          {#if preview.issues.length > 0}
            <ul class="max-h-24 overflow-y-auto text-[11px] text-[var(--danger)] space-y-0.5">
              {#each preview.issues.slice(0, 10) as iss (iss.rowNumber)}
                <li>Row {iss.rowNumber}: {iss.reason}</li>
              {/each}
            </ul>
          {/if}
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            onclick={() => {
              dryRunDone = true;
              appState.toast(`Dry run: ${preview.rows.length} ready, ${preview.issues.length} errors`, 'info');
            }}
            class="min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-semibold cursor-pointer"
          >
            {dryRunDone ? 'Dry run OK' : 'Dry run'}
          </button>
          <button
            type="button"
            onclick={commitImport}
            disabled={preview.rows.length === 0}
            class="min-h-[44px] rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Import {preview.rows.length} rows
          </button>
        </div>
      {/if}
    {/if}
  </section>
</div>
