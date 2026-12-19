<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import {
    EQUIPMENT_LABELS,
    filterExercises,
    MUSCLE_GROUPS,
    type EquipmentSlug,
    type MuscleSlug,
  } from '#lib/exercises/index';
  import { liftingState } from '#lib/state/lifting.svelte';
  import { appState } from '#lib/state/app.svelte';
  import Icon from '../../components/Icon.svelte';
  import MuscleMap from '../../components/MuscleMap.svelte';

  let selectedMuscle = $state<MuscleSlug | null>(null);
  let search = $state('');
  let regionFilter = $state<string>('all');
  let equipmentFilter = $state<EquipmentSlug | 'all'>('all');
  let useMyEquipment = $state(false);
  let favoritesOnly = $state(false);
  let showMyEquipmentModal = $state(false);
  let showCustomModal = $state(false);

  let customName = $state('');
  let customMuscle = $state<MuscleSlug>('chest');
  let customRegion = $state('general');
  let customEquipment = $state<EquipmentSlug>('dumbbell');
  let customMechanic = $state<'compound' | 'isolation'>('compound');

  onMount(() => {
    void liftingState.ensureLoaded();
  });

  const activeMuscleMeta = $derived(
    selectedMuscle ? (MUSCLE_GROUPS.find((m) => m.slug === selectedMuscle) ?? null) : null,
  );

  const filteredList = $derived(
    filterExercises(liftingState.allExercises, {
      muscle: selectedMuscle ?? 'all',
      region: regionFilter,
      equipment: equipmentFilter,
      myEquipment: useMyEquipment ? liftingState.myEquipment : null,
      favoritesOnly,
      favoriteIds: liftingState.favoriteExerciseIds,
      search,
    }),
  );

  async function toggleEquipmentChoice(eq: EquipmentSlug) {
    const cur = liftingState.myEquipment;
    const next = cur.includes(eq) ? cur.filter((x) => x !== eq) : [...cur, eq];
    await liftingState.setMyEquipment(next);
  }

  async function createCustomExercise(e: SubmitEvent) {
    e.preventDefault();
    if (!customName.trim()) return;
    await liftingState.saveCustomExercise({
      name: customName.trim(),
      primary_muscle: customMuscle,
      secondary_muscles: [],
      region_emphasis: customRegion,
      equipment: [customEquipment],
      mechanic: customMechanic,
      force: customMuscle === 'back' || customMuscle === 'biceps' ? 'pull' : 'push',
      level: 'intermediate',
      instructions: ['Perform controlled reps through a full range of motion.'],
      cues: ['Brace core', 'Control the eccentric'],
      common_mistakes: ['Rushing reps'],
      aliases: [customName.trim().toLowerCase()],
      media: [],
    });
    customName = '';
    showCustomModal = false;
    appState.toast('Custom exercise added', 'success');
  }
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      {#if selectedMuscle}
        <button
          type="button"
          onclick={() => {
            selectedMuscle = null;
            regionFilter = 'all';
            equipmentFilter = 'all';
          }}
          class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] cursor-pointer"
          aria-label="All muscles"
        >
          <Icon name="chevron-left" size={18} />
        </button>
      {:else}
        <a
          href={resolve('/lift')}
          class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"
          aria-label="Back to Lift"
        >
          <Icon name="chevron-left" size={18} />
        </a>
      {/if}
      <div>
        <h1 class="text-xl font-bold tracking-tight">
          {activeMuscleMeta ? activeMuscleMeta.name : 'Exercise Library'}
        </h1>
        <p class="text-xs text-[var(--text-muted)]">
          {activeMuscleMeta ? `${filteredList.length} exercises` : `${liftingState.allExercises.length} exercises across 14 muscles`}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        onclick={() => (showMyEquipmentModal = !showMyEquipmentModal)}
        class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer {liftingState.myEquipment.length > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}"
      >
        My gear ({liftingState.myEquipment.length || 'All'})
      </button>
      <button
        type="button"
        onclick={() => (showCustomModal = !showCustomModal)}
        class="h-10 px-3 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-semibold cursor-pointer"
      >
        + Custom
      </button>
    </div>
  </header>

  {#if showMyEquipmentModal}
    <section class="rounded-3xl border border-[var(--accent)]/40 bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex items-center justify-between">
        <p class="text-sm font-semibold">My equipment</p>
        <button type="button" onclick={() => (showMyEquipmentModal = false)} class="text-xs text-[var(--text-muted)] cursor-pointer">Done</button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        {#each (Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]) as eq (eq)}
          <button
            type="button"
            onclick={() => toggleEquipmentChoice(eq)}
            class="rounded-xl border px-2.5 py-1.5 text-xs font-medium cursor-pointer {liftingState.myEquipment.includes(eq)
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
          >
            {EQUIPMENT_LABELS[eq]}
          </button>
        {/each}
      </div>
    </section>
  {/if}

  {#if showCustomModal}
    <form onsubmit={createCustomExercise} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">New private custom exercise</h2>
      <input
        bind:value={customName}
        placeholder="Exercise name"
        required
        class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      <div class="grid grid-cols-3 gap-2">
        <select bind:value={customMuscle} class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs">
          {#each MUSCLE_GROUPS as mg (mg.slug)}
            <option value={mg.slug}>{mg.name}</option>
          {/each}
        </select>
        <select bind:value={customEquipment} class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs">
          {#each (Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]) as eq (eq)}
            <option value={eq}>{EQUIPMENT_LABELS[eq]}</option>
          {/each}
        </select>
        <select bind:value={customMechanic} class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs">
          <option value="compound">Compound</option>
          <option value="isolation">Isolation</option>
        </select>
      </div>
      <div class="flex gap-2">
        <button type="submit" class="flex-1 min-h-[42px] rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-semibold cursor-pointer">Save</button>
        <button type="button" onclick={() => (showCustomModal = false)} class="px-4 min-h-[42px] rounded-xl border border-[var(--border)] text-xs cursor-pointer">Cancel</button>
      </div>
    </form>
  {/if}

  <!-- Search & Filters -->
  <div class="space-y-2">
    <input
      bind:value={search}
      placeholder="Search exercises, aliases (e.g. BB bench, RDL)..."
      class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
    />
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onclick={() => (favoritesOnly = !favoritesOnly)}
        class="min-h-[34px] px-3 rounded-xl border text-xs font-medium cursor-pointer {favoritesOnly
          ? 'border-[var(--warn)] bg-[var(--warn)]/15 text-[var(--warn)]'
          : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
      >
        Favorites
      </button>
      {#if liftingState.myEquipment.length > 0}
        <button
          type="button"
          onclick={() => (useMyEquipment = !useMyEquipment)}
          class="min-h-[34px] px-3 rounded-xl border text-xs font-medium cursor-pointer {useMyEquipment
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          My equipment only
        </button>
      {/if}
      {#if activeMuscleMeta}
        <select bind:value={regionFilter} class="min-h-[34px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs">
          <option value="all">All regions</option>
          {#each activeMuscleMeta.regions as r (r)}
            <option value={r}>{r.replace(/_/g, ' ')}</option>
          {/each}
        </select>
      {/if}
      <select bind:value={equipmentFilter} class="min-h-[34px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs">
        <option value="all">All equipment</option>
        {#each (Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]) as eq (eq)}
          <option value={eq}>{EQUIPMENT_LABELS[eq]}</option>
        {/each}
      </select>
    </div>
  </div>

  <!-- Either Muscles Grid OR Filtered Exercise List -->
  {#if !selectedMuscle && !search.trim() && !favoritesOnly && equipmentFilter === 'all' && !useMyEquipment}
    <div class="grid grid-cols-2 gap-3">
      {#each MUSCLE_GROUPS as mg (mg.slug)}
        {@const count = liftingState.allExercises.filter((e) => e.primary_muscle === mg.slug).length}
        {@const weekSets = liftingState.weeklyHardSets[mg.slug] ?? 0}
        <button
          type="button"
          onclick={() => (selectedMuscle = mg.slug)}
          class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 text-left hover:border-[var(--accent)]/50 active:scale-[0.98] transition cursor-pointer flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <p class="text-sm font-bold truncate">{mg.name}</p>
            <p class="text-[11px] text-[var(--text-muted)]">{count} exercises</p>
            <p class="mt-1 text-[11px] font-semibold text-[var(--accent)] tabular-nums">
              {weekSets} sets / wk
            </p>
          </div>
          <div class="shrink-0 opacity-85">
            <MuscleMap primary={mg.slug} size={58} />
          </div>
        </button>
      {/each}
    </div>
  {:else}
    <div class="space-y-2">
      {#each filteredList as ex (ex.id)}
        {@const isFav = liftingState.favoriteExerciseIds.includes(ex.id)}
        <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
          <a href={resolve('/exercises/[slug]', { slug: ex.slug })} class="min-w-0 flex-1">
            <p class="text-sm font-semibold truncate">{ex.name}</p>
            <p class="text-xs text-[var(--text-muted)] truncate">
              {ex.primary_muscle} · {ex.region_emphasis.replace(/_/g, ' ')} · {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
            </p>
          </a>
          <button
            type="button"
            onclick={() => liftingState.toggleFavoriteExercise(ex.id)}
            class="h-9 w-9 inline-flex items-center justify-center rounded-lg cursor-pointer {isFav ? 'text-[var(--warn)]' : 'text-[var(--text-subtle)]'}"
            aria-label="Favorite {ex.name}"
          >
            <Icon name="star" size={16} filled={isFav} />
          </button>
        </div>
      {:else}
        <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--text-muted)]">
          No matching exercises found.
        </div>
      {/each}
    </div>
  {/if}
</div>
