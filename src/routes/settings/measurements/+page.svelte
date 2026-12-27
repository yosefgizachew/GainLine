<script lang="ts">
import { untrack } from 'svelte';
import { authState } from '#lib/auth/auth.svelte';
import {
  computeMeasurementComparison,
  countCompletedFields,
  findEntryForMonth,
  findPreviousMonthEntry,
  formatMonthLabel,
  getUserMeasurements,
  MEASUREMENT_FIELDS,
  MEASUREMENT_GROUPS,
  type MeasurementKey,
  type MeasurementValues,
  shiftMonthKey,
  toMonthKey,
} from '#lib/measurements/measurements';
import { appState } from '#lib/state/app.svelte';
import {
  circumferenceUnit,
  cmToDisplay,
  displayToCm,
  formatShortDate,
  todayIso,
} from '#lib/units/convert';
import { resolve } from '$app/paths';
import Icon from '../../../components/Icon.svelte';

const currentMonthKey = todayIso().slice(0, 7);
let selectedMonth = $state(currentMonthKey);
let recordedDate = $state(todayIso());
let saving = $state(false);
let formError = $state<string | null>(null);

let inputs = $state<Record<MeasurementKey, string>>({
  chest_cm: '',
  waist_cm: '',
  shoulders_cm: '',
  left_arm_cm: '',
  right_arm_cm: '',
  left_thigh_cm: '',
  right_thigh_cm: '',
  left_calf_cm: '',
  right_calf_cm: '',
});

const userId = $derived(authState.user?.id ?? '');
const unit = $derived(circumferenceUnit(appState.units));

const userEntries = $derived(getUserMeasurements(appState.measurements, userId));
const activeEntry = $derived(findEntryForMonth(appState.measurements, userId, selectedMonth));
const previousEntry = $derived(findPreviousMonthEntry(appState.measurements, userId, selectedMonth));
const comparison = $derived(computeMeasurementComparison(activeEntry, previousEntry));

function formatMeasure(cm: number | null): string {
  if (cm === null) return '—';
  return `${cmToDisplay(cm, appState.units).toFixed(1)} ${unit}`;
}

function formatDelta(deltaCm: number | null): string {
  if (deltaCm === null) return '—';
  const val = cmToDisplay(deltaCm, appState.units);
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)} ${unit}`;
}

function formatPct(pct: number | null): string {
  if (pct === null) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function hydrateFormForMonth(monthKey: string) {
  const entry = findEntryForMonth(appState.measurements, userId, monthKey);
  formError = null;
  if (entry) {
    recordedDate = entry.recorded_date;
    for (const f of MEASUREMENT_FIELDS) {
      const val = entry[f.key];
      inputs[f.key] = val != null ? cmToDisplay(val, appState.units).toFixed(1) : '';
    }
  } else {
    recordedDate = monthKey === currentMonthKey ? todayIso() : `${monthKey}-01`;
    for (const f of MEASUREMENT_FIELDS) {
      inputs[f.key] = '';
    }
  }
}

$effect(() => {
  const m = selectedMonth;
  const _u = userId;
  const _len = appState.measurements.length;
  untrack(() => {
    hydrateFormForMonth(m);
  });
});

function selectMonth(monthKey: string) {
  if (monthKey > currentMonthKey) return;
  selectedMonth = monthKey;
}

function handleDateChange(nextDate: string) {
  recordedDate = nextDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
    const nextMonth = toMonthKey(nextDate);
    if (nextMonth !== selectedMonth && nextMonth <= currentMonthKey) {
      selectedMonth = nextMonth;
    }
  }
}

async function handleSave(e: SubmitEvent) {
  e.preventDefault();
  formError = null;

  const values: MeasurementValues = {};
  for (const f of MEASUREMENT_FIELDS) {
    const raw = inputs[f.key].trim();
    if (!raw) {
      values[f.key] = null;
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0) {
      formError = `${f.label} must be a positive number.`;
      return;
    }
    const cm = displayToCm(num, appState.units);
    if (cm > 400) {
      formError = `${f.label} looks too large (max 400 cm).`;
      return;
    }
    values[f.key] = cm;
  }

  const hasAny = MEASUREMENT_FIELDS.some((f) => values[f.key] != null);
  if (!hasAny) {
    formError = 'Enter at least one measurement before saving.';
    return;
  }

  saving = true;
  try {
    const saved = await appState.saveBodyMeasurement(recordedDate, values);
    selectedMonth = saved.month_key;
    appState.toast(
      activeEntry
        ? `Updated ${formatMonthLabel(saved.month_key)} measurements`
        : `Saved ${formatMonthLabel(saved.month_key)} measurements`,
      'success',
    );
  } catch (err) {
    formError = err instanceof Error ? err.message : 'Failed to save measurements.';
  } finally {
    saving = false;
  }
}
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between gap-3">
    <div class="space-y-1">
      <a
        href={resolve('/settings')}
        class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <Icon name="chevron-left" size={14} />
        Profile
      </a>
      <h1 class="text-xl font-bold tracking-tight">Body Measurements</h1>
      <p class="text-xs text-[var(--text-muted)]">
        Once per month · Partial entries supported · Stored in {unit}
      </p>
    </div>
    <span class="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)]">
      {unit}
    </span>
  </header>

  <!-- Month selector -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
    <button
      type="button"
      onclick={() => selectMonth(shiftMonthKey(selectedMonth, -1))}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] cursor-pointer"
      aria-label="Previous month"
    >
      <Icon name="chevron-left" size={16} />
    </button>

    <div class="text-center">
      <p class="text-sm font-bold">{formatMonthLabel(selectedMonth)}</p>
      {#if activeEntry}
        <p class="text-[11px] text-[var(--accent)] font-medium mt-0.5">
          Recorded {formatShortDate(activeEntry.recorded_date)} · {countCompletedFields(activeEntry)}/9 sites
        </p>
      {:else}
        <p class="text-[11px] text-[var(--text-muted)] mt-0.5">No entry recorded yet</p>
      {/if}
    </div>

    <button
      type="button"
      disabled={selectedMonth >= currentMonthKey}
      onclick={() => selectMonth(shiftMonthKey(selectedMonth, 1))}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      aria-label="Next month"
    >
      <Icon name="chevron-right" size={16} />
    </button>
  </section>

  <!-- Measurement entry / edit form -->
  <form onsubmit={handleSave} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
      <div>
        <h2 class="text-sm font-semibold">
          {activeEntry ? `Edit ${formatMonthLabel(selectedMonth)}` : `Log ${formatMonthLabel(selectedMonth)}`}
        </h2>
        <p class="text-[11px] text-[var(--text-muted)]">
          {activeEntry
            ? 'Updating this month replaces your existing monthly record without creating duplicates.'
            : 'Leave any field blank to save a partial entry.'}
        </p>
      </div>
      <label class="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <span>Date</span>
        <input
          type="date"
          max={todayIso()}
          value={recordedDate}
          oninput={(e) => handleDateChange(e.currentTarget.value)}
          class="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
        />
      </label>
    </div>

    {#each MEASUREMENT_GROUPS as group (group.id)}
      {@const groupFields = MEASUREMENT_FIELDS.filter((f) => f.group === group.id)}
      <div class="space-y-2.5">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
          {group.label}
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {#each groupFields as field (field.key)}
            <label class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5 flex items-center justify-between gap-2 focus-within:border-[var(--accent)]">
              <span class="text-xs font-medium text-[var(--text)]">{field.label}</span>
              <div class="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  inputmode="decimal"
                  placeholder="—"
                  bind:value={inputs[field.key]}
                  class="w-20 bg-transparent text-right text-sm font-semibold tabular-nums outline-none"
                />
                <span class="text-[11px] text-[var(--text-subtle)]">{unit}</span>
              </div>
            </label>
          {/each}
        </div>
      </div>
    {/each}

    {#if formError}
      <p class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
        {formError}
      </p>
    {/if}

    <button
      type="submit"
      disabled={saving}
      class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:opacity-95 disabled:opacity-50 cursor-pointer"
    >
      {saving ? 'Saving…' : activeEntry ? 'Update Monthly Entry' : 'Save Monthly Entry'}
    </button>
  </form>

  <!-- Month-to-month comparison -->
  {#if activeEntry}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold">Month-to-Month Comparison</h2>
          {#if comparison.hasPrevious && comparison.previousMonthKey}
            <p class="text-[11px] text-[var(--text-muted)]">
              Comparing {formatMonthLabel(activeEntry.month_key)} vs {formatMonthLabel(comparison.previousMonthKey)}
              {#if comparison.previousRecordedDate}
                ({formatShortDate(comparison.previousRecordedDate)})
              {/if}
            </p>
          {:else}
            <p class="text-[11px] text-[var(--text-muted)]">
              First recorded month — log another month to see changes over time.
            </p>
          {/if}
        </div>
      </div>

      <div class="divide-y divide-[var(--border)]">
        {#each comparison.fields.filter((f) => f.currentCm !== null || f.previousCm !== null) as row (row.key)}
          <div class="py-2.5 flex items-center justify-between gap-3 text-xs">
            <div class="min-w-0">
              <p class="font-semibold text-[var(--text)]">{row.label}</p>
              {#if comparison.hasPrevious}
                <p class="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Prev: {formatMeasure(row.previousCm)} → Cur: {formatMeasure(row.currentCm)}
                </p>
              {/if}
            </div>

            {#if comparison.hasPrevious && row.deltaCm !== null}
              <div class="flex items-center gap-2 shrink-0 tabular-nums">
                <span
                  class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold {row.direction === 'up'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : row.direction === 'down'
                      ? 'bg-rose-500/15 text-rose-400'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                >
                  {#if row.direction === 'up'}
                    ↑
                  {:else if row.direction === 'down'}
                    ↓
                  {:else}
                    •
                  {/if}
                  {formatDelta(row.deltaCm)}
                </span>
                <span class="text-[11px] font-medium text-[var(--text-muted)] w-14 text-right">
                  {formatPct(row.pctChange)}
                </span>
              </div>
            {:else}
              <span class="text-sm font-semibold tabular-nums text-[var(--text)]">
                {formatMeasure(row.currentCm)}
              </span>
            {/if}
          </div>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Recorded months history -->
  {#if userEntries.length > 0}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">Recorded Months</h2>
      <div class="space-y-1.5">
        {#each userEntries as entry (entry.id)}
          <button
            type="button"
            onclick={() => selectMonth(entry.month_key)}
            class="w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between text-left transition cursor-pointer {entry.month_key === selectedMonth
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'}"
          >
            <div>
              <p class="text-xs font-semibold">{formatMonthLabel(entry.month_key)}</p>
              <p class="text-[11px] text-[var(--text-muted)]">
                Recorded {formatShortDate(entry.recorded_date)}
              </p>
            </div>
            <span class="text-[11px] font-medium text-[var(--text-muted)]">
              {countCompletedFields(entry)}/9 sites
            </span>
          </button>
        {/each}
      </div>
    </section>
  {/if}
</div>
