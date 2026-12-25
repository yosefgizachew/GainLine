<script lang="ts">
import type { MealSlot } from '#lib/db/types';
import {
  buildPhotoPrompt,
  type OilLevel,
  type ParsedPhotoItem,
  parsePhotoJson,
} from '#lib/photoPrompt/index';
import { getPlatform } from '#lib/platform/index';
import { appState } from '#lib/state/app.svelte';
import { goto } from '$app/navigation';
import { APP_NAME } from '#lib/brand';
import { resolve } from '$app/paths';
import Icon from '../../components/Icon.svelte';
import Switch from '../../components/ui/Switch.svelte';

let dishNames = $state('');
let injeraCountInput = $state('');
let oilLevel = $state<OilLevel>('typical');
let roundUpUncertain = $state(true);
let showPromptPreview = $state(false);
let copied = $state(false);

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

function handleParse() {
  loggedItems = null;
  const res = parsePhotoJson(rawJson);
  if (!res.ok) {
    parseError = res.error;
    previewItems = [];
    assumptions = '';
    return;
  }
  parseError = null;
  previewItems = res.data.items.map((item) => ({ ...item }));
  assumptions = res.data.assumptions;
  void getPlatform().haptics.impact('light');
}

function handleInput() {
  if (!rawJson.trim()) {
    parseError = null;
    previewItems = [];
    assumptions = '';
    return;
  }
  if (rawJson.includes('{') && rawJson.includes('}')) {
    handleParse();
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
    <div class="flex items-center gap-2.5">
      <a
        href={resolve('/')}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
        aria-label="Back to Today"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <div>
        <h1 class="text-xl font-bold tracking-tight">Log by photo</h1>
        <p class="text-xs text-[var(--text-muted)]">Zero API keys — use any AI chat you already have.</p>
      </div>
    </div>
  </header>

  <!-- Step 1: Build & Copy Prompt -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3.5">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">1. Optional context & prompt</h2>
      <button
        type="button"
        onclick={() => (showPromptPreview = !showPromptPreview)}
        class="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
      >
        {showPromptPreview ? 'Hide prompt' : 'Preview'}
      </button>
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
  </section>

  <!-- Step 2: Paste JSON -->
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

  <!-- Step 3: Editable Preview -->
  {#if previewItems.length > 0}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold">3. Review & edit ({previewItems.length})</h2>
        <span class="text-xs font-bold tabular-nums text-[var(--accent)]">
          {totalPreview.kcal} kcal · P {totalPreview.protein}g · C {totalPreview.carbs}g · F {totalPreview.fat}g
        </span>
      </div>

      {#if assumptions}
        <p class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
          <span class="font-semibold text-[var(--text)]">Assumptions:</span> {assumptions}
        </p>
      {/if}

      <div class="grid grid-cols-4 gap-1.5">
        {#each slotOptions as s (s.value)}
          <button
            type="button"
            onclick={() => (mealSlot = s.value)}
            class="min-h-[38px] rounded-xl text-xs font-medium border transition cursor-pointer {mealSlot === s.value
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {s.label}
          </button>
        {/each}
      </div>

      <div class="space-y-3">
        {#each previewItems as item, idx (idx)}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <input
                bind:value={item.name}
                aria-label="Item name"
                class="flex-1 min-w-0 bg-transparent text-sm font-semibold outline-none border-b border-transparent focus:border-[var(--accent)]"
              />
              <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase {item.confidence === 'high'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : item.confidence === 'medium'
                  ? 'bg-[var(--info)]/15 text-[var(--info)]'
                  : 'bg-[var(--warn)]/15 text-[var(--warn)]'}">
                {item.confidence}
              </span>
              <button
                type="button"
                onclick={() => removeItem(idx)}
                class="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
                aria-label="Remove item"
              >
                <Icon name="trash" size={14} />
              </button>
            </div>

            <input
              bind:value={item.portion_description}
              aria-label="Portion description"
              class="w-full bg-transparent text-xs text-[var(--text-muted)] outline-none border-b border-[var(--border)]/60 pb-1 focus:border-[var(--accent)]"
            />

            <div class="grid grid-cols-4 gap-2">
              <div>
                <span class="block text-[10px] text-[var(--text-subtle)]">kcal</span>
                <input type="number" min="0" bind:value={item.calories} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums" />
              </div>
              <div>
                <span class="block text-[10px] text-[var(--protein)]">P (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.protein_g} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums" />
              </div>
              <div>
                <span class="block text-[10px] text-[var(--carbs)]">C (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.carbs_g} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums" />
              </div>
              <div>
                <span class="block text-[10px] text-[var(--fat)]">F (g)</span>
                <input type="number" min="0" step="0.1" bind:value={item.fat_g} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums" />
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
      <div class="flex items-center justify-between">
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
          <div class="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2.5">
            <div class="min-w-0">
              <p class="text-xs font-semibold truncate">{item.name}</p>
              <p class="text-[11px] text-[var(--text-muted)] tabular-nums">{item.calories} kcal · {item.portion_description}</p>
            </div>
            <button
              type="button"
              onclick={() => saveAsQuickLog(item)}
              disabled={alreadySaved}
              class="shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer {alreadySaved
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
