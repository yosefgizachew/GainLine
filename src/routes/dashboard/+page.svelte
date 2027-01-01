<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { MUSCLE_GROUPS } from '#lib/exercises/index';
  import { summarizeExerciseSessions } from '#lib/lifting/pr';
  import { appState } from '#lib/state/app.svelte';
  import { cardioState } from '#lib/state/cardio.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { getDefaultLandmarks } from '#lib/training/index';
  import { addDaysIso, formatShortDate, kgToDisplay, todayIso } from '#lib/units/convert';
  import Icon from '../../components/Icon.svelte';

  let range = $state<14 | 30 | 90>(30);
  const landmarks = getDefaultLandmarks('intermediate');

  onMount(() => {
    void liftingState.ensureLoaded();
    void cardioState.ensureLoaded();
  });

  const cutoff = $derived(addDaysIso(todayIso(), -(range - 1)));

  const trendData = $derived(
    appState.weightTrend
      .filter((p) => p.date >= cutoff)
      .map((p) => {
        const [y, m, d] = p.date.split('-').map(Number);
        return {
          date: new Date(Date.UTC(y, m - 1, d)),
          dateIso: p.date,
          raw: Number(kgToDisplay(p.rawKg, appState.units).toFixed(2)),
          trend: Number(kgToDisplay(p.trendKg, appState.units).toFixed(2)),
        };
      }),
  );

  // Weekly intake bars
  const weeklyIntakeBars = $derived.by(() => {
    const days = 7;
    const out: Array<{ label: string; value: number }> = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = addDaysIso(todayIso(), -i);
      const kcal = appState.foods
        .filter((f) => !f.deleted_at && f.date === d)
        .reduce((s, f) => s + Number(f.kcal) * (Number(f.servings) || 1), 0);
      out.push({ label: formatShortDate(d), value: Math.round(kcal) });
    }
    return out;
  });

  // Cardio weekly minutes
  const cardioBars = $derived(
    cardioState.weeklySummaries.map((w) => ({
      label: formatShortDate(w.weekStart),
      value: w.totalMinutes,
    })),
  );

  // Consistency heatmap (last 28 days: food or workout or cardio logged)
  const heatmapDays = $derived.by(() => {
    const foodDates = new Set(appState.foods.filter((f) => !f.deleted_at).map((f) => f.date));
    const liftDates = new Set(
      liftingState.completedWorkouts.map((w) => w.started_at.slice(0, 10)),
    );
    const cardioDates = new Set(cardioState.activeCardio.map((c) => c.date));

    return Array.from({ length: 28 }, (_, i) => {
      const d = addDaysIso(todayIso(), -(27 - i));
      const score =
        (foodDates.has(d) ? 1 : 0) + (liftDates.has(d) ? 1 : 0) + (cardioDates.has(d) ? 1 : 0);
      return { date: d, score };
    });
  });

  // PR timeline (recent sessions with PRs)
  const recentPrs = $derived.by(() => {
    const items: Array<{ date: string; exercise: string; weightKg: number }> = [];
    for (const ex of liftingState.allExercises) {
      const exSets = liftingState.sets.filter((s) => s.exercise_id === ex.id && !s.deleted_at);
      if (exSets.length === 0) continue;
      const sessions = summarizeExerciseSessions(exSets);
      for (const s of sessions) {
        if (s.prSetIds.size > 0) {
          items.push({ date: s.dateIso, exercise: ex.name, weightKg: s.heaviestWeightKg });
        }
      }
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  });

  const trendChartMod = import('../../components/charts/Chart.svelte');
  const barChartMod = import('../../components/charts/BarSeriesChart.svelte');
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between">
    <div class="flex items-center gap-2">
      <a
        href={resolve('/')}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
        aria-label="Back"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <div>
        <h1 class="text-xl font-bold tracking-tight">Dashboard</h1>
        <p class="text-xs text-[var(--text-muted)]">Weight, nutrition, training volume, PRs, and cardio.</p>
      </div>
    </div>
    <div class="inline-flex rounded-xl bg-[var(--bg-card)] p-0.5 border border-[var(--border)]">
      {#each ([14, 30, 90] as const) as r (r)}
        <button
          type="button"
          onclick={() => (range = r)}
          class="px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer {range === r
            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
            : 'text-[var(--text-muted)]'}"
        >
          {r}d
        </button>
      {/each}
    </div>
  </header>

  <!-- Trend Weight -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
    <h2 class="text-sm font-semibold">Trend weight ({range}d)</h2>
    {#await trendChartMod}
      <div class="h-[220px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
    {:then mod}
      {@const TrendChart = mod.default}
      <TrendChart data={trendData} unitLabel={appState.units} height={220} />
    {/await}
  </section>

  <!-- Weekly Intake Bars -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">7-Day Calorie Intake</h2>
      <span class="text-xs text-[var(--text-muted)] tabular-nums">
        Intake: {appState.nutritionRanges.calories.min.toLocaleString()}–{appState.nutritionRanges.calories.max.toLocaleString()} kcal (pref {appState.nutritionRanges.calories.preferred.toLocaleString()})
      </span>
    </div>
    {#await barChartMod}
      <div class="h-[190px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
    {:then mod}
      {@const BarChart = mod.default}
      <BarChart data={weeklyIntakeBars} unit="kcal / day" height={190} />
    {/await}
  </section>

  <!-- Volume per muscle vs Landmarks -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">Weekly Muscle Volume vs Landmarks</h2>
      <span class="text-[10px] text-[var(--text-subtle)]">MEV · MAV · MRV</span>
    </div>
    <div class="space-y-2.5">
      {#each MUSCLE_GROUPS.slice(0, 10) as mg (mg.slug)}
        {@const sets = liftingState.weeklyHardSets[mg.slug] ?? 0}
        {@const lm = landmarks[mg.slug]}
        {@const pct = Math.min(100, (sets / Math.max(1, lm.mrv)) * 100)}
        <div class="space-y-1">
          <div class="flex justify-between text-xs">
            <span class="text-[var(--text-muted)]">{mg.name}</span>
            <span class="tabular-nums font-semibold">
              {sets} <span class="text-[var(--text-subtle)] font-normal">/ {lm.mev}–{lm.mrv} sets</span>
            </span>
          </div>
          <div class="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
            <div
              class="h-full rounded-full transition-[width] duration-500 {sets > lm.mrv ? 'bg-[var(--danger)]' : sets >= lm.mev ? 'bg-[var(--accent)]' : 'bg-[var(--info)]'}"
              style:width="{pct}%"
            ></div>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- Cardio Weekly Volume -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
    <h2 class="text-sm font-semibold">Cardio Weekly Volume</h2>
    {#await barChartMod}
      <div class="h-[190px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
    {:then mod}
      {@const BarChart = mod.default}
      <BarChart data={cardioBars} unit="minutes / week" height={190} />
    {/await}
  </section>

  <!-- Consistency Heatmap -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">28-Day Consistency</h2>
      <span class="text-[11px] text-[var(--text-subtle)]">Food · Lift · Cardio</span>
    </div>
    <div class="grid grid-cols-7 gap-1.5">
      {#each heatmapDays as cell (cell.date)}
        <div
          title="{cell.date}: {cell.score} logged"
          class="h-7 rounded-lg border border-[var(--border)]/60 {cell.score === 0
            ? 'bg-[var(--bg-elevated)]'
            : cell.score === 1
              ? 'bg-[var(--accent)]/30'
              : cell.score === 2
                ? 'bg-[var(--accent)]/65'
                : 'bg-[var(--accent)]'}"
        ></div>
      {/each}
    </div>
  </section>

  <!-- PR Timeline -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
    <h2 class="text-sm font-semibold">PR Timeline</h2>
    {#if recentPrs.length === 0}
      <p class="text-xs text-[var(--text-muted)]">No lifting PRs logged yet.</p>
    {:else}
      <ul class="divide-y divide-[var(--border)]/50">
        {#each recentPrs as pr, prIdx (`${pr.date}-${pr.exercise}-${prIdx}`)}
          <li class="flex items-center justify-between py-2 text-xs">
            <span class="font-medium">{pr.exercise}</span>
            <span class="tabular-nums text-[var(--accent)] font-bold">
              {kgToDisplay(pr.weightKg, appState.units).toFixed(1)} {appState.units} · {formatShortDate(pr.date)}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
