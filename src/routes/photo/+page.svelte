<script lang="ts">
import { authState } from '#lib/auth/auth.svelte';
import { getSupabase } from '#lib/db/supabase';
import type { MealSlot } from '#lib/db/types';
import { DEFAULT_ETHIOPIAN_PRESETS, mergePresetOverrides } from '#lib/foodPresets/index';
import { loadUsdaCompactIndex } from '#lib/foods/search';
import {
  attachCatalogMatches,
  buildPhotoPrompt,
  compressFoodDataUrl,
  compressFoodImage,
  type OilLevel,
  type ParsedPhotoItem,
  parsePhotoJson,
  resolveEstimatorResponse,
  sanitizeEstimatorError,
} from '#lib/photoPrompt/index';
import { getPlatform } from '#lib/platform/index';
import { appState } from '#lib/state/app.svelte';
import { goto } from '$app/navigation';
import { APP_NAME } from '#lib/brand';
import { resolve } from '$app/paths';
import FoodCameraSheet from '../../components/FoodCameraSheet.svelte';
import Icon from '../../components/Icon.svelte';
import Switch from '../../components/ui/Switch.svelte';

let mode = $state<'ai' | 'external'>('ai');
let dishNames = $state('');
let injeraCountInput = $state('');
let oilLevel = $state<OilLevel>('typical');
let roundUpUncertain = $state(true);
let showPromptPreview = $state(false);
let copied = $state(false);

let selectedImageDataUrl = $state<string | null>(null);
let selectedImageInfo = $state<string | null>(null);
let aiBusy = $state(false);
let aiError = $state<string | null>(null);
let aiUsage = $state<{ used: number; limit: number } | null>(null);
let cameraOpen = $state(false);
let capturingPhoto = $state(false);
let fileInputEl = $state<HTMLInputElement | null>(null);

let rawJson = $state('');
let parseError = $state<string | null>(null);
let previewItems = $state<ParsedPhotoItem[]>([]);
let assumptions = $state('');
let mealSlot = $state<MealSlot>('lunch');
let loggedItems = $state<ParsedPhotoItem[] | null>(null);
let savedQuickNames = $state<string[]>([]);
let logging = $state(false);

const generatedPrompt = $derived(
  buildPhotoPrompt({
    dishNames,
    injeraCount: injeraCountInput.trim() === '' ? null : Number(injeraCountInput),
    oilLevel,
    roundUpUncertain,
  }),
);

async function copyPrompt() {
  let ok = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    ok = await getPlatform().share.shareText(`${APP_NAME} Photo Prompt`, generatedPrompt);
  }
  if (ok) {
    copied = true;
    void getPlatform().haptics.impact('light');
    appState.toast('Prompt copied — paste it with your meal photo in any AI chat', 'success');
    setTimeout(() => (copied = false), 2200);
  } else {
    showPromptPreview = true;
    appState.toast('Clipboard unavailable — copy from the preview below', 'info');
  }
}

async function handleParse() {
  loggedItems = null;
  const res = parsePhotoJson(rawJson);
  if (!res.ok) {
    parseError = res.error;
    previewItems = [];
    assumptions = '';
    return;
  }
  parseError = null;
  const usdaRows = await loadUsdaCompactIndex();
  const ethPresets = mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, appState.presetOverrides);
  previewItems = attachCatalogMatches(
    res.data.items.map((item) => ({ ...item })),
    {
      ethiopianPresets: ethPresets,
      usdaRows,
      customFoods: appState.customFoods,
      oilLevel,
    },
  );
  assumptions = res.data.assumptions;
  void getPlatform().haptics.impact('light');
}

async function applyCompressedPhoto(
  compressFn: () => Promise<{ dataUrl: string; width: number; height: number; byteLength: number }>,
) {
  aiError = null;
  loggedItems = null;
  try {
    const compressed = await compressFn();
    selectedImageDataUrl = compressed.dataUrl;
    selectedImageInfo = `${compressed.width}×${compressed.height} · ${Math.round(compressed.byteLength / 1024)} KB`;
  } catch (err) {
    selectedImageDataUrl = null;
    selectedImageInfo = null;
    aiError = err instanceof Error ? err.message : 'Could not process image.';
  }
}

async function handleImageSelected(e: Event) {
  const input = e.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  await applyCompressedPhoto(() => compressFoodImage(file));
}

async function takePhoto() {
  if (capturingPhoto || aiBusy) return;
  aiError = null;
  const platform = getPlatform();
  if (platform.name === 'web') {
    cameraOpen = true;
    return;
  }

  capturingPhoto = true;
  try {
    const res = await platform.camera.capturePhoto();
    if (res.status === 'captured') {
      await applyCompressedPhoto(() => compressFoodDataUrl(res.dataUrl));
    } else if (res.status !== 'cancelled') {
      aiError = res.message;
    }
  } catch (err) {
    aiError = err instanceof Error ? err.message : 'Could not open camera.';
  } finally {
    capturingPhoto = false;
  }
}

async function handleWebCameraConfirm(dataUrl: string) {
  await applyCompressedPhoto(() => compressFoodDataUrl(dataUrl));
}

async function analyzeWithAI() {
  if (!selectedImageDataUrl || aiBusy) return;
  if (!authState.user || authState.user.isLocalOnly) {
    aiError = 'Sign in to use AI Food Estimator.';
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    aiError = 'You are offline. Reconnect or switch to External AI Prompt.';
    return;
  }
  const supabase = getSupabase();
  if (!supabase) {
    aiError = 'Cloud service is not configured.';
    return;
  }

  aiBusy = true;
  aiError = null;
  loggedItems = null;
  try {
    const { data, error: fnErr } = await supabase.functions.invoke('estimate-food-photo', {
      body: {
        imageBase64: selectedImageDataUrl,
        dishNames: dishNames.trim() || undefined,
        injeraCount: injeraCountInput.trim() === '' ? null : Number(injeraCountInput),
        oilLevel,
        roundUpUncertain,
      },
    });
    const resolved = resolveEstimatorResponse(data, fnErr);
    if (resolved.usage) aiUsage = resolved.usage;
    if (!resolved.ok) {
      previewItems = [];
      assumptions = '';
      aiError = resolved.message;
      return;
    }
    const usdaRows = await loadUsdaCompactIndex();
    const ethPresets = mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, appState.presetOverrides);
    previewItems = attachCatalogMatches(resolved.items, {
      ethiopianPresets: ethPresets,
      usdaRows,
      customFoods: appState.customFoods,
      oilLevel,
    });
    assumptions = resolved.assumptions;
    void getPlatform().haptics.impact('success');
  } catch (err) {
    aiError = sanitizeEstimatorError(err instanceof Error ? err.message : null);
  } finally {
    aiBusy = false;
  }
}

function applyCatalogMatch(idx: number) {
  const item = previewItems[idx];
  const m = item?.catalogMatch;
  if (!item || !m) return;
  previewItems = previewItems.map((cur, i) =>
    i === idx
      ? {
          ...cur,
          name: m.name,
          portion_description: m.servingDesc,
          calories: m.calories,
          protein_g: m.protein_g,
          carbs_g: m.carbs_g,
          fat_g: m.fat_g,
          confidence: m.source === 'custom' || m.source === 'usda' ? 'high' : 'medium',
        }
      : cur,
  );
  appState.toast(`Applied ${m.source.toUpperCase()} match`, 'info');
}

function handleInput() {
  if (!rawJson.trim()) {
    parseError = null;
    previewItems = [];
    assumptions = '';
    return;
  }
  if (rawJson.includes('{') && rawJson.includes('}')) {
    void handleParse();
  }
}

function removeItem(index: number) {
  previewItems = previewItems.filter((_, i) => i !== index);
}

const totalPreview = $derived.by(() => {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const item of previewItems) {
    kcal += Number(item.calories) || 0;
    protein += Number(item.protein_g) || 0;
    carbs += Number(item.carbs_g) || 0;
    fat += Number(item.fat_g) || 0;
  }
  return {
    kcal: Math.round(kcal),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  };
});

async function confirmLog() {
  if (previewItems.length === 0 || logging) return;
  logging = true;
  try {
    for (const item of previewItems) {
      await appState.addFoodLog({
        meal_slot: mealSlot,
        name: item.name.trim() || 'Photo meal item',
        kcal: Math.max(0, Number(item.calories) || 0),
        protein_g: Math.max(0, Number(item.protein_g) || 0),
        carbs_g: Math.max(0, Number(item.carbs_g) || 0),
        fat_g: Math.max(0, Number(item.fat_g) || 0),
        servings: 1,
      });
    }
    loggedItems = previewItems.map((i) => ({ ...i }));
    previewItems = [];
    rawJson = '';
    void getPlatform().haptics.impact('success');
    appState.toast(`Logged ${loggedItems.length} item(s) to ${mealSlot}`, 'success');
  } finally {
    logging = false;
  }
}

async function saveAsQuickLog(item: ParsedPhotoItem) {
  await appState.saveCustomFood({
    name: item.name,
    serving_desc: item.portion_description || '1 serving',
    kcal: Math.max(0, Number(item.calories) || 0),
    protein_g: Math.max(0, Number(item.protein_g) || 0),
    carbs_g: Math.max(0, Number(item.carbs_g) || 0),
    fat_g: Math.max(0, Number(item.fat_g) || 0),
    is_favorite: true,
  });
  if (!savedQuickNames.includes(item.name)) {
    savedQuickNames = [...savedQuickNames, item.name];
  }
  appState.toast(`Saved "${item.name}" to quick log`, 'success');
}

const slotOptions: Array<{ value: MealSlot; label: string }> = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between gap-3">
    <div class="flex items-center gap-2.5 min-w-0">
      <a
        href={resolve('/')}
        class="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
        aria-label="Back to Today"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <div class="min-w-0">
        <h1 class="text-xl font-bold tracking-tight break-words">Log by photo</h1>
        <p class="text-xs text-[var(--text-muted)] break-words">AI Food Estimator or external AI prompt.</p>
      </div>
    </div>
  </header>

  <!-- Mode switcher -->
  <div class="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1">
    <button
      type="button"
      onclick={() => (mode = 'ai')}
      class="min-h-[42px] px-2 rounded-xl text-xs font-semibold leading-tight transition cursor-pointer {mode === 'ai'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      AI Food Estimator
    </button>
    <button
      type="button"
      onclick={() => (mode = 'external')}
      class="min-h-[42px] px-2 rounded-xl text-xs font-semibold leading-tight transition cursor-pointer {mode === 'external'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      External AI Prompt
    </button>
  </div>

  <!-- Step 1: Optional Context -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-sm font-semibold">1. Optional context</h2>
      {#if mode === 'external'}
        <button
          type="button"
          onclick={() => (showPromptPreview = !showPromptPreview)}
          class="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
        >
          {showPromptPreview ? 'Hide prompt' : 'Preview'}
        </button>
      {/if}
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div>
        <label for="pp-dishes" class="block text-xs text-[var(--text-muted)] mb-1">Dish names (optional)</label>
        <input
          id="pp-dishes"
          bind:value={dishNames}
          placeholder="e.g. Shiro, Misir Wat, Gomen"
          class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>
      <div>
        <label for="pp-injera" class="block text-xs text-[var(--text-muted)] mb-1">Injera pieces (optional)</label>
        <input
          id="pp-injera"
          type="number"
          inputmode="decimal"
          min="0"
          step="0.5"
          bind:value={injeraCountInput}
          placeholder="e.g. 2"
          class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
        />
      </div>
    </div>

    <div>
      <p class="text-xs text-[var(--text-muted)] mb-1.5">Cooking oil / niter kibbeh level</p>
      <div class="grid grid-cols-3 gap-1.5">
        {#each (['low', 'typical', 'high'] as const) as lvl (lvl)}
          <button
            type="button"
            onclick={() => (oilLevel = lvl)}
            class="min-h-[40px] rounded-xl border text-xs font-semibold capitalize transition cursor-pointer {oilLevel === lvl
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {lvl}
          </button>
        {/each}
      </div>
    </div>

    <Switch
      checked={roundUpUncertain}
      label='Include "round uncertain amounts UP"'
      onchange={(v) => (roundUpUncertain = v)}
    />

    {#if mode === 'external'}
      {#if showPromptPreview}
        <pre class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-[11px] leading-relaxed text-[var(--text-muted)] whitespace-pre-wrap overflow-x-auto">{generatedPrompt}</pre>
      {/if}

      <button
        type="button"
        onclick={copyPrompt}
        class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
      >
        <Icon name={copied ? 'check' : 'copy'} size={16} />
        {copied ? 'Prompt copied!' : 'Copy Prompt'}
      </button>
    {/if}
  </section>

  {#if mode === 'ai'}
    <!-- Step 2 (AI): Photo Capture / Upload & Analyze -->
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">2. Capture or upload meal photo</h2>
        {#if aiUsage}
          <span class="text-[11px] font-medium text-[var(--text-muted)] tabular-nums shrink-0">
            {aiUsage.used}/{aiUsage.limit} today
          </span>
        {/if}
      </div>

      <p class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-muted)] break-words">
        Photos are compressed on-device and analyzed by <strong>AI Food Estimator</strong>. Estimates are never logged until you review and confirm below.
      </p>

      <input
        bind:this={fileInputEl}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onchange={handleImageSelected}
        class="sr-only"
      />

      {#if selectedImageDataUrl}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3 text-center">
          <img src={selectedImageDataUrl} alt="Selected meal" class="mx-auto max-h-52 rounded-xl object-contain" />
          <p class="text-[11px] text-[var(--text-muted)]">
            Ready to estimate · Compressed ({selectedImageInfo})
          </p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              onclick={takePhoto}
              disabled={capturingPhoto || aiBusy}
              class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--bg-hover)] disabled:opacity-45 cursor-pointer"
            >
              <Icon name="camera" size={15} />
              {capturingPhoto ? 'Opening camera…' : 'Retake Photo'}
            </button>
            <button
              type="button"
              onclick={() => fileInputEl?.click()}
              disabled={capturingPhoto || aiBusy}
              class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--bg-hover)] disabled:opacity-45 cursor-pointer"
            >
              <Icon name="plus" size={15} />
              Upload Photo
            </button>
          </div>
        </div>
      {:else}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={takePhoto}
            disabled={capturingPhoto || aiBusy}
            class="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-center hover:border-[var(--accent)]/60 transition flex flex-col items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Icon name="camera" size={22} class="text-[var(--accent)]" />
            <span class="text-xs font-semibold text-[var(--text)]">
              {capturingPhoto ? 'Opening camera…' : 'Take Photo'}
            </span>
            <span class="text-[11px] text-[var(--text-muted)]">Use device camera</span>
          </button>

          <button
            type="button"
            onclick={() => fileInputEl?.click()}
            disabled={capturingPhoto || aiBusy}
            class="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-center hover:border-[var(--accent)]/60 transition flex flex-col items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Icon name="plus" size={22} class="text-[var(--accent)]" />
            <span class="text-xs font-semibold text-[var(--text)]">Upload Photo</span>
            <span class="text-[11px] text-[var(--text-muted)]">JPEG, PNG, or WebP</span>
          </button>
        </div>
      {/if}

      {#if aiError}
        <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)] flex items-start gap-2">
          <Icon name="alert" size={15} class="shrink-0 mt-0.5" />
          <span>{aiError}</span>
        </div>
      {/if}

      <button
        type="button"
        onclick={analyzeWithAI}
        disabled={!selectedImageDataUrl || aiBusy || capturingPhoto}
        class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-45 cursor-pointer"
      >
        {aiBusy ? 'Analyzing photo…' : 'Estimate Nutrition'}
      </button>
    </section>
  {:else}
    <!-- Step 2 (External): Paste JSON -->
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold">2. Paste AI JSON response</h2>
        {#if rawJson.trim()}
          <button
            type="button"
            onclick={() => {
              rawJson = '';
              parseError = null;
              previewItems = [];
              assumptions = '';
            }}
            class="text-xs text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            Clear
          </button>
        {/if}
      </div>

      <textarea
        bind:value={rawJson}
        oninput={handleInput}
        rows={5}
        placeholder={'Paste JSON here (```json code fences are handled automatically)...'}
        class="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs font-mono outline-none focus:border-[var(--accent)]"
      ></textarea>

      {#if parseError}
        <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)] flex items-start gap-2">
          <Icon name="alert" size={15} class="shrink-0 mt-0.5" />
          <span>{parseError}</span>
        </div>
      {/if}

      <button
        type="button"
        onclick={handleParse}
        class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        Validate & Preview
      </button>
    </section>
  {/if}

  <!-- Step 3: Editable Preview -->
  {#if previewItems.length > 0}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 class="text-sm font-semibold shrink-0">3. Review & edit ({previewItems.length})</h2>
        <span class="text-xs font-bold tabular-nums text-[var(--accent)] break-words">
          {totalPreview.kcal} kcal · P {totalPreview.protein}g · C {totalPreview.carbs}g · F {totalPreview.fat}g
        </span>
      </div>

      {#if assumptions}
        <p class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-muted)] break-words">
          <span class="font-semibold text-[var(--text)]">Assumptions:</span> {assumptions}
        </p>
      {/if}

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {#each slotOptions as s (s.value)}
          <button
            type="button"
            onclick={() => (mealSlot = s.value)}
            class="min-h-[40px] px-2 rounded-xl text-xs font-medium border transition cursor-pointer {mealSlot === s.value
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {s.label}
          </button>
        {/each}
      </div>

      <div class="space-y-3">
        {#each previewItems as item, idx (idx)}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3 min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <input
                bind:value={item.name}
                aria-label="Item name"
                class="min-w-[150px] flex-1 bg-transparent text-sm font-semibold outline-none border-b border-transparent focus:border-[var(--accent)]"
              />
              <div class="flex items-center gap-1.5 shrink-0 ml-auto">
                <span class="whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase {item.confidence === 'high'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : item.confidence === 'medium'
                    ? 'bg-[var(--info)]/15 text-[var(--info)]'
                    : 'bg-[var(--warn)]/15 text-[var(--warn)]'}">
                  {item.confidence === 'low' ? 'Uncertain · low' : item.confidence === 'medium' ? 'Uncertain · med' : 'High conf.'}
                </span>
                <button
                  type="button"
                  onclick={() => removeItem(idx)}
                  class="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
                  aria-label="Remove item"
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </div>

            <input
              bind:value={item.portion_description}
              aria-label="Portion description"
              class="w-full min-w-0 bg-transparent text-xs text-[var(--text-muted)] outline-none border-b border-[var(--border)]/60 pb-1.5 focus:border-[var(--accent)]"
            />

            {#if item.ingredients && item.ingredients.length > 0}
              <p class="text-[11px] leading-relaxed text-[var(--text-subtle)] break-words">
                Ingredients: {item.ingredients.join(', ')}
              </p>
            {/if}

            {#if item.catalogMatch}
              <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div class="min-w-0 flex-1 space-y-0.5">
                  <span class="inline-block text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                    {item.catalogMatch.source} match
                  </span>
                  <p class="text-[11px] leading-snug text-[var(--text)] break-words">
                    {item.catalogMatch.name}
                    <span class="text-[var(--text-muted)]">
                      ({item.catalogMatch.calories} kcal / {item.catalogMatch.servingDesc})
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onclick={() => applyCatalogMatch(idx)}
                  class="w-full sm:w-auto min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold shrink-0 cursor-pointer hover:opacity-90"
                >
                  Use match
                </button>
              </div>
            {/if}

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div class="min-w-0">
                <span class="block text-[11px] text-[var(--text-subtle)] mb-0.5">kcal</span>
                <input type="number" min="0" bind:value={item.calories} class="w-full min-w-0 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs tabular-nums" />
              </div>
              <div class="min-w-0">
                <span class="block text-[11px] text-[var(--protein)] mb-0.5">P (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.protein_g} class="w-full min-w-0 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs tabular-nums" />
              </div>
              <div class="min-w-0">
                <span class="block text-[11px] text-[var(--carbs)] mb-0.5">C (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.carbs_g} class="w-full min-w-0 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs tabular-nums" />
              </div>
              <div class="min-w-0">
                <span class="block text-[11px] text-[var(--fat)] mb-0.5">F (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.fat_g} class="w-full min-w-0 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs tabular-nums" />
              </div>
            </div>
          </div>
        {/each}
      </div>

      <button
        type="button"
        onclick={confirmLog}
        disabled={logging}
        class="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
      >
        {logging ? 'Logging...' : `Confirm & Log ${totalPreview.kcal} kcal`}
      </button>
    </section>
  {/if}

  <!-- Post-log: Save as quick-log food -->
  {#if loggedItems && loggedItems.length > 0}
    <section class="rounded-3xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm font-semibold text-[var(--accent)] flex items-center gap-1.5">
          <Icon name="check" size={16} /> Logged to {mealSlot}!
        </p>
        <button
          type="button"
          onclick={() => goto(resolve('/'))}
          class="text-xs font-semibold underline cursor-pointer"
        >
          Back to Today →
        </button>
      </div>
      <div class="space-y-2">
        {#each loggedItems as item, idx (`${idx}-${item.name}-${item.portion_description}`)}
          {@const alreadySaved = savedQuickNames.includes(item.name)}
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] p-3">
            <div class="min-w-0 flex-1 space-y-0.5">
              <p class="text-xs font-semibold break-words">{item.name}</p>
              <p class="text-[11px] text-[var(--text-muted)] tabular-nums break-words">{item.calories} kcal · {item.portion_description}</p>
            </div>
            <button
              type="button"
              onclick={() => saveAsQuickLog(item)}
              disabled={alreadySaved}
              class="w-full sm:w-auto min-h-[38px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer {alreadySaved
                ? 'bg-[var(--bg-elevated)] text-[var(--text-subtle)]'
                : 'bg-[var(--accent)] text-[var(--accent-fg)]'}"
            >
              {alreadySaved ? 'Saved' : 'Save as quick-log food'}
            </button>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>

<FoodCameraSheet
  open={cameraOpen}
  onClose={() => (cameraOpen = false)}
  onConfirm={handleWebCameraConfirm}
/>
