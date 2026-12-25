<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { EQUIPMENT_LABELS, findSubstitutes } from '#lib/exercises/index';
  import {
    computeExerciseRecords,
    type ExerciseMetricKey,
    formatRecordValue,
    REP_BENCHMARKS,
    summarizeExerciseSessions,
  } from '#lib/lifting/pr';
  import { getPlatform } from '#lib/platform/index';
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { addDaysIso, formatShortDate, kgToDisplay, todayIso } from '#lib/units/convert';
  import ExerciseMediaPlayer from '../../../components/ExerciseMediaPlayer.svelte';
  import Icon from '../../../components/Icon.svelte';
  import MuscleMap from '../../../components/MuscleMap.svelte';

  let tab = $state<'summary' | 'history' | 'howto'>('summary');
  let metric = $state<ExerciseMetricKey>('one_rep_max');
  let range = $state<'1m' | '3m' | 'all'>('all');
  let historyLimit = $state(20);
  let tipsOpen = $state(true);
  let mistakesOpen = $state(false);
  let personalNote = $state('');
  let customDisplayName = $state('');

  $effect(() => {
    if (exercise) {
      personalNote = liftingState.exerciseNotes[exercise.id] ?? '';
      customDisplayName = liftingState.userExerciseNames[exercise.id] ?? '';
    }
  });

  onMount(() => {
    void liftingState.ensureLoaded();
  });

  const slug = $derived(page.params.slug ?? '');
  const exercise = $derived(liftingState.exerciseById.get(slug) ?? null);

  const exerciseSets = $derived(
    exercise ? liftingState.sets.filter((s) => s.exercise_id === exercise.id && !s.deleted_at) : [],
  );

  const records = $derived(
    computeExerciseRecords(exerciseSets, {
      countPartialsAsHalf: liftingState.countPartialsAsHalfVolume,
    }),
  );
  const sessionsChronological = $derived(
    summarizeExerciseSessions(exerciseSets, {
      countPartialsAsHalf: liftingState.countPartialsAsHalfVolume,
    }),
  );
  const sessionsReversed = $derived([...sessionsChronological].reverse());
  const visibleHistory = $derived(sessionsReversed.slice(0, historyLimit));

  const chartCutoff = $derived(
    range === 'all' ? '1970-01-01' : addDaysIso(todayIso(), range === '1m' ? -30 : -90),
  );

  const chartData = $derived(
    sessionsChronological
      .filter((s) => s.dateIso >= chartCutoff)
      .map((s) => {
        const [y, m, d] = s.dateIso.split('-').map(Number);
        let rawVal = 0;
        if (metric === 'heaviest_weight') rawVal = kgToDisplay(s.heaviestWeightKg, appState.units);
        else if (metric === 'one_rep_max') rawVal = kgToDisplay(s.bestE1rmKg, appState.units);
        else if (metric === 'best_set_volume') rawVal = kgToDisplay(s.bestSetVolumeKg, appState.units);
        else if (metric === 'session_volume') rawVal = kgToDisplay(s.sessionVolumeKg, appState.units);
        else rawVal = s.totalReps;
        return { date: new Date(Date.UTC(y, m - 1, d)), value: Number(rawVal.toFixed(1)) };
      }),
  );

  const metricUnit = $derived(metric === 'total_reps' ? 'reps' : appState.units);

  const metricChips: Array<{ key: ExerciseMetricKey; label: string }> = [
    { key: 'heaviest_weight', label: 'Heaviest Weight' },
    { key: 'one_rep_max', label: 'One Rep Max' },
    { key: 'best_set_volume', label: 'Best Set Volume' },
    { key: 'session_volume', label: 'Session Volume' },
    { key: 'total_reps', label: 'Total Reps' },
  ];

  const substitutes = $derived(
    exercise ? findSubstitutes(exercise, liftingState.allExercises, 4) : [],
  );

  const chartModule = import('../../../components/charts/ExerciseProgressChart.svelte');

  async function shareExercise() {
    if (!exercise) return;
    await getPlatform().share.shareText(
      exercise.name,
      `${exercise.name} — Best 1RM: ${formatRecordValue(records.bestE1rmKg, appState.units)}`,
    );
  }
</script>

{#if !exercise}
  <div class="py-12 text-center space-y-3">
    <p class="text-sm text-[var(--text-muted)]">Exercise not found.</p>
    <a href={resolve('/exercises')} class="text-sm font-semibold text-[var(--accent)]">Back to library</a>
  </div>
{:else}
  <div class="space-y-4">
    <!-- Header -->
    <header class="flex items-center justify-between gap-2">
      <a
        href={resolve('/exercises')}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] shrink-0"
        aria-label="Back"
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <h1 class="text-base font-bold tracking-tight truncate flex-1 text-center">
        {liftingState.displayName(exercise)}
      </h1>
      <div class="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onclick={shareExercise}
          class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
        >
          Share
        </button>
      </div>
    </header>

    <!-- 3 Tabs: Summary | History | How to -->
    <div class="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
      {#each ([['summary', 'Summary'], ['history', 'History'], ['howto', 'How to']] as const) as [t, label] (t)}
        <button
          type="button"
          onclick={() => (tab = t)}
          class="min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer {tab === t
            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
            : 'text-[var(--text-muted)]'}"
        >
          {label}
        </button>
      {/each}
    </div>

    {#if tab === 'summary'}
      <ExerciseMediaPlayer {exercise} />

      <div class="space-y-1.5 px-1">
        <h2 class="text-lg font-bold tracking-tight">{liftingState.displayName(exercise)}</h2>
        <div class="flex items-center gap-2">
          <input
            bind:value={customDisplayName}
            placeholder="My custom name (optional)"
            class="flex-1 min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onclick={() => {
              void liftingState.setExerciseCustomName(exercise.id, customDisplayName);
              appState.toast('Saved display name', 'success');
            }}
            class="h-[36px] px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>
        <p class="text-xs text-[var(--text-muted)] capitalize">
          Primary: <span class="text-[var(--text)] font-medium">{exercise.primary_muscle}</span> ({exercise.region_emphasis.replace(/_/g, ' ')})
        </p>
        <p class="text-xs text-[var(--text-muted)] capitalize">
          Secondary: <span class="text-[var(--text)]">{exercise.secondary_muscles.length ? exercise.secondary_muscles.join(', ') : 'None'}</span>
        </p>
      </div>

      <!-- Progress Chart Card -->
      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Progress</h3>
          <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]">
            {#each (['1m', '3m', 'all'] as const) as r (r)}
              <button
                type="button"
                onclick={() => (range = r)}
                class="px-2.5 py-1 text-[11px] font-semibold rounded-lg uppercase cursor-pointer {range === r
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)]'}"
              >
                {r}
              </button>
            {/each}
          </div>
        </div>

        {#await chartModule}
          <div class="h-[200px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
        {:then mod}
          {@const ProgressChart = mod.default}
          <ProgressChart data={chartData} unit={metricUnit} height={200} />
        {/await}

        <!-- Horizontally scrollable metric chips -->
        <div class="flex gap-2 overflow-x-auto pb-1">
          {#each metricChips as chip (chip.key)}
            <button
              type="button"
              onclick={() => (metric = chip.key)}
              class="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer {metric === chip.key
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
            >
              {chip.label}
            </button>
          {/each}
        </div>
      </section>

      <!-- Personal Records Card -->
      <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <div class="flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-[var(--warn)]">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
          <h3 class="text-sm font-semibold">Personal Records</h3>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3">
            <p class="text-[11px] text-[var(--text-subtle)]">Heaviest</p>
            <p class="mt-0.5 text-sm font-bold tabular-nums">{formatRecordValue(records.heaviestWeightKg, appState.units)}</p>
          </div>
          <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3">
            <p class="text-[11px] text-[var(--text-subtle)]">Best 1RM</p>
            <p class="mt-0.5 text-sm font-bold tabular-nums text-[var(--accent)]">{formatRecordValue(records.bestE1rmKg, appState.units)}</p>
          </div>
          <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3">
            <p class="text-[11px] text-[var(--text-subtle)]">Total partials</p>
            <p class="mt-0.5 text-sm font-bold tabular-nums">{records.totalPartialReps}p</p>
          </div>
          <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3">
            <p class="text-[11px] text-[var(--text-subtle)]">Best Set Vol</p>
            <p class="mt-0.5 text-sm font-bold tabular-nums">{formatRecordValue(records.bestSetVolumeKg, appState.units, 0)}</p>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 pt-1">
          {#each REP_BENCHMARKS as rep (rep)}
            <div class="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
              <span class="text-[var(--text-subtle)]">{rep}RM</span>
              <span class="font-semibold tabular-nums">{formatRecordValue(records.bestByRepsKg[rep], appState.units)}</span>
            </div>
          {/each}
        </div>
      </section>
    {:else if tab === 'history'}
      <div class="space-y-3">
        {#each visibleHistory as sess (sess.workoutId)}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold">{formatShortDate(sess.dateIso)}</span>
              <span class="text-xs text-[var(--text-muted)] tabular-nums">
                Vol: {Math.round(kgToDisplay(sess.sessionVolumeKg, appState.units))} {appState.units}
              </span>
            </div>
            <ul class="space-y-1.5">
              {#each sess.sets as s (s.id)}
                <li class="flex items-center justify-between text-xs py-1 border-t border-[var(--border)]/40">
                  <span class="tabular-nums font-medium">
                    {kgToDisplay(s.weight_kg, appState.units).toFixed(1)} {appState.units} × {s.reps}{#if s.partial_reps && s.partial_reps > 0}<span class="text-[var(--accent)]"> + {s.partial_reps}p{s.partial_type ? ` (${s.partial_type.replace(/_/g, ' ')})` : ''}</span>{/if}
                    {#if s.rir !== null}
                      <span class="text-[var(--text-subtle)]"> · {s.rir} RIR</span>
                    {/if}
                  </span>
                  <span class="flex items-center gap-1.5">
                    {#if s.set_type !== 'working'}
                      <span class="rounded px-1.5 py-0.5 text-[10px] bg-[var(--bg-elevated)] text-[var(--text-muted)]">{s.set_type}</span>
                    {/if}
                    {#if sess.prSetIds.has(s.id)}
                      <span class="rounded px-1.5 py-0.5 text-[10px] font-bold bg-[var(--warn)]/20 text-[var(--warn)]">PR</span>
                    {/if}
                  </span>
                </li>
              {/each}
            </ul>
          </div>
        {:else}
          <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--text-muted)]">
            No logged sessions for this exercise yet.
          </div>
        {/each}

        {#if sessionsReversed.length > historyLimit}
          <button
            type="button"
            onclick={() => (historyLimit += 20)}
            class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
          >
            Load older sessions ({sessionsReversed.length - historyLimit} more)
          </button>
        {/if}
      </div>
    {:else}
      <div class="space-y-4">
        <!-- Reachable media pane at top of How To -->
        <ExerciseMediaPlayer {exercise} />

        <!-- Setup chips -->
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5">
          <h3 class="text-sm font-semibold">Setup</h3>
          <div class="flex flex-wrap gap-1.5">
            {#each exercise.equipment as eq (eq)}
              <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium">
                {EQUIPMENT_LABELS[eq]}
              </span>
            {/each}
            <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium capitalize">
              {exercise.mechanic}
            </span>
            <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-medium capitalize">
              {exercise.region_emphasis.replace(/_/g, ' ')}
            </span>
          </div>
        </section>

        <!-- Numbered step cards -->
        <section class="space-y-2">
          <h3 class="text-sm font-semibold px-1">Instructions</h3>
          {#each exercise.instructions as step, idx (`${idx}-${step}`)}
            <div class="flex gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
              <span class="h-6 w-6 shrink-0 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold inline-flex items-center justify-center">
                {idx + 1}
              </span>
              <p class="text-xs leading-relaxed text-[var(--text-muted)]">{step}</p>
            </div>
          {/each}
        </section>

        <!-- Muscles worked -->
        <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 flex flex-col items-center gap-3">
          <h3 class="text-sm font-semibold self-start">Muscles worked</h3>
          <MuscleMap primary={exercise.primary_muscle} secondary={exercise.secondary_muscles} size={170} />
          <div class="flex flex-wrap justify-center gap-1.5">
            <span class="rounded-full bg-[var(--accent-soft)] text-[var(--accent)] px-3 py-1 text-xs font-semibold capitalize">
              Primary: {exercise.primary_muscle}
            </span>
            {#each exercise.secondary_muscles as sec (sec)}
              <span class="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1 text-xs text-[var(--text-muted)] capitalize">
                {sec}
              </span>
            {/each}
          </div>
        </div>

        <!-- Collapsible Tips & Common Mistakes accordions -->
        <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
          <button
            type="button"
            onclick={() => (tipsOpen = !tipsOpen)}
            class="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer"
          >
            <span class="text-sm font-semibold text-[var(--accent)] flex items-center gap-2">
              <Icon name="check" size={15} /> Tips ({exercise.cues.length})
            </span>
            <Icon name="chevron-right" size={15} class="text-[var(--text-subtle)] transition-transform {tipsOpen ? 'rotate-90' : ''}" />
          </button>
          {#if tipsOpen}
            <ul class="px-4 pb-4 space-y-1.5 text-xs text-[var(--text-muted)] border-t border-[var(--border)]/50 pt-3">
              {#each exercise.cues as cue, idx (`${idx}-${cue}`)}
                <li>• {cue}</li>
              {/each}
            </ul>
          {/if}
        </div>

        <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
          <button
            type="button"
            onclick={() => (mistakesOpen = !mistakesOpen)}
            class="w-full flex items-center justify-between px-4 py-3.5 text-left cursor-pointer"
          >
            <span class="text-sm font-semibold text-[var(--warn)] flex items-center gap-2">
              <Icon name="alert" size={15} /> Common mistakes ({exercise.common_mistakes.length})
            </span>
            <Icon name="chevron-right" size={15} class="text-[var(--text-subtle)] transition-transform {mistakesOpen ? 'rotate-90' : ''}" />
          </button>
          {#if mistakesOpen}
            <ul class="px-4 pb-4 space-y-1.5 text-xs text-[var(--text-muted)] border-t border-[var(--border)]/50 pt-3">
              {#each exercise.common_mistakes as m, idx (`${idx}-${m}`)}
                <li>• {m}</li>
              {/each}
            </ul>
          {/if}
        </div>

        <!-- Personal exercise notes -->
        <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
          <h3 class="text-sm font-semibold">Personal notes</h3>
          <textarea
            rows={2}
            bind:value={personalNote}
            onchange={() => exercise && liftingState.setExerciseNote(exercise.id, personalNote)}
            placeholder="Seat height, grip width, cue reminders (shown in workout logger)..."
            class="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs outline-none focus:border-[var(--accent)]"
          ></textarea>
        </section>

        <!-- Horizontally scrollable Variations & substitutes -->
        {#if substitutes.length > 0}
          <section class="space-y-2.5">
            <h3 class="text-sm font-semibold px-1">Variations & substitutes</h3>
            <div class="flex gap-2.5 overflow-x-auto pb-1">
              {#each substitutes as sub (sub.id)}
                <a
                  href={resolve('/exercises/[slug]', { slug: sub.slug })}
                  class="shrink-0 w-44 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2 hover:border-[var(--accent)]/50"
                >
                  <div class="h-20 rounded-xl bg-zinc-100 flex items-center justify-center">
                    <MuscleMap primary={sub.primary_muscle} secondary={sub.secondary_muscles} size={64} />
                  </div>
                  <p class="text-xs font-semibold line-clamp-2">{sub.name}</p>
                  <span class="inline-block rounded-full bg-[var(--bg-elevated)] border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                    {EQUIPMENT_LABELS[sub.equipment[0]]}
                  </span>
                </a>
              {/each}
            </div>
          </section>
        {/if}
      </div>
    {/if}
  </div>
{/if}
