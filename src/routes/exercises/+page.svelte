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
  import { appState } from '#lib/state/app.svelte';
  import { liftingState } from '#lib/state/lifting.svelte';
  import Icon from '../../components/Icon.svelte';
  import MuscleMap from '../../components/MuscleMap.svelte';
  import PickerSheet, { type PickerOption } from '../../components/ui/PickerSheet.svelte';
  import SelectTrigger from '../../components/ui/SelectTrigger.svelte';

  let selectedMuscle = $state<MuscleSlug | null>(null);
  let browseMode = $state<'muscle' | 'equipment'>('muscle');
  let search = $state('');
  let regionFilter = $state<string>('all');
  let equipmentFilter = $state<EquipmentSlug | 'all'>('all');
  let useMyEquipment = $state(false);
  let favoritesOnly = $state(false);
  let showMyEquipmentModal = $state(false);
  let showCustomModal = $state(false);

  let regionPickerOpen = $state(false);
  let eqPickerOpen = $state(false);
  let customMusclePickerOpen = $state(false);
  let customEqPickerOpen = $state(false);
  let customMechPickerOpen = $state(false);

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
      recentIds: liftingState.recentExerciseIds,
      userNames: liftingState.userExerciseNames,
      search,
    }),
  );

  const equipmentOptions: PickerOption[] = [
    { value: 'all', label: 'All equipment' },
    ...(Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]).map((eq) => ({
      value: eq,
      label: EQUIPMENT_LABELS[eq],
    })),
  ];

  const myEquipmentOptions: PickerOption[] = (Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]).map((eq) => ({
    value: eq,
    label: EQUIPMENT_LABELS[eq],
  }));

  const muscleOptions: PickerOption[] = MUSCLE_GROUPS.map((m) => ({
    value: m.slug,
    label: m.name,
  }));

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
        onclick={() => (showMyEquipmentModal = true)}
        class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer {liftingState.myEquipment.length > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}"
      >
        My gear ({liftingState.myEquipment.length || 'All'})
      </button>
      <button
        type="button"
        onclick={() => (showCustomModal = !showCustomModal)}
        class="h-10 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
      >
        + Custom
      </button>
    </div>
  </header>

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
        <SelectTrigger
          valueLabel={MUSCLE_GROUPS.find((m) => m.slug === customMuscle)?.name ?? customMuscle}
          onclick={() => (customMusclePickerOpen = true)}
        />
        <SelectTrigger
          valueLabel={EQUIPMENT_LABELS[customEquipment]}
          onclick={() => (customEqPickerOpen = true)}
        />
        <SelectTrigger
          valueLabel={customMechanic === 'compound' ? 'Compound' : 'Isolation'}
          onclick={() => (customMechPickerOpen = true)}
        />
      </div>
      <div class="flex gap-2">
        <button type="submit" class="flex-1 min-h-[42px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer">Save</button>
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
        class="min-h-[38px] px-3 rounded-xl border text-xs font-medium cursor-pointer {favoritesOnly
          ? 'border-[var(--warn)] bg-[var(--warn)]/15 text-[var(--warn)]'
          : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
      >
        Favorites
      </button>
      {#if liftingState.myEquipment.length > 0}
        <button
          type="button"
          onclick={() => (useMyEquipment = !useMyEquipment)}
          class="min-h-[38px] px-3 rounded-xl border text-xs font-medium cursor-pointer {useMyEquipment
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
        >
          My equipment only
        </button>
      {/if}
      {#if activeMuscleMeta}
        <div class="w-36">
          <SelectTrigger
            valueLabel={regionFilter === 'all' ? 'All regions' : regionFilter.replace(/_/g, ' ')}
            onclick={() => (regionPickerOpen = true)}
          />
        </div>
      {/if}
      <div class="w-40">
        <SelectTrigger
          valueLabel={equipmentFilter === 'all' ? 'All equipment' : EQUIPMENT_LABELS[equipmentFilter]}
          onclick={() => (eqPickerOpen = true)}
        />
      </div>
    </div>
  </div>

  <!-- Either Muscles/Equipment Grid OR Filtered Exercise List -->
  {#if !selectedMuscle && !search.trim() && !favoritesOnly && equipmentFilter === 'all' && !useMyEquipment}
    <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
      <button
        type="button"
        onclick={() => (browseMode = 'muscle')}
        class="min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer {browseMode === 'muscle' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
      >
        By Muscle
      </button>
      <button
        type="button"
        onclick={() => (browseMode = 'equipment')}
        class="min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer {browseMode === 'equipment' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-muted)]'}"
      >
        By Equipment
      </button>
    </div>

    {#if browseMode === 'muscle'}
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
      <div class="grid grid-cols-2 gap-2.5">
        {#each (Object.keys(EQUIPMENT_LABELS) as EquipmentSlug[]) as eqSlug (eqSlug)}
          {@const eqCount = liftingState.allExercises.filter((e) => e.equipment.includes(eqSlug)).length}
          <button
            type="button"
            onclick={() => (equipmentFilter = eqSlug)}
            class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 text-left hover:border-[var(--accent)]/50 transition cursor-pointer"
          >
            <p class="text-sm font-bold truncate">{EQUIPMENT_LABELS[eqSlug]}</p>
            <p class="text-[11px] text-[var(--text-muted)]">{eqCount} exercises</p>
          </button>
        {/each}
      </div>
    {/if}
  {:else}
    <div class="space-y-2">
      {#each filteredList as ex (ex.id)}
        {@const isFav = liftingState.favoriteExerciseIds.includes(ex.id)}
        {@const dispName = liftingState.displayName(ex)}
        <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
          <a href={resolve('/exercises/[slug]', { slug: ex.slug })} class="flex items-center gap-3 min-w-0 flex-1">
            {#if ex.media?.[0]}
              <img
                src={ex.media[0].posterUrl ?? ex.media[0].url}
                alt=""
                loading="lazy"
                class="h-11 w-11 rounded-xl bg-zinc-100 object-cover shrink-0 border border-[var(--border)]"
              />
            {:else}
              <div class="h-11 w-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <MuscleMap primary={ex.primary_muscle} size={34} />
              </div>
            {/if}
            <div class="min-w-0 flex-1">
              <p class="text-sm font-semibold truncate">{dispName}</p>
              <p class="text-[11px] text-[var(--text-muted)] truncate flex items-center gap-1.5">
                <span class="capitalize">{ex.primary_muscle}</span>
                {#if ex.equipment[0]}
                  <span class="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] border border-[var(--border)]">
                    {EQUIPMENT_LABELS[ex.equipment[0]]}
                  </span>
                {/if}
              </p>
            </div>
          </a>
          <button
            type="button"
            onclick={() => liftingState.toggleFavoriteExercise(ex.id)}
            class="h-9 w-9 inline-flex items-center justify-center rounded-lg cursor-pointer {isFav ? 'text-[var(--warn)]' : 'text-[var(--text-subtle)]'}"
            aria-label="Favorite {dispName}"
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

<PickerSheet
  open={showMyEquipmentModal}
  title="My Equipment"
  multiple={true}
  values={liftingState.myEquipment}
  options={myEquipmentOptions}
  onApply={(vals) => liftingState.setMyEquipment(vals as EquipmentSlug[])}
  onClose={() => (showMyEquipmentModal = false)}
/>

<PickerSheet
  open={eqPickerOpen}
  title="Filter Equipment"
  value={equipmentFilter}
  options={equipmentOptions}
  onSelect={(v) => (equipmentFilter = v as EquipmentSlug | 'all')}
  onClose={() => (eqPickerOpen = false)}
/>

<PickerSheet
  open={regionPickerOpen}
  title="Filter Region"
  value={regionFilter}
  options={[
    { value: 'all', label: 'All regions' },
    ...(activeMuscleMeta?.regions ?? []).map((r) => ({ value: r, label: r.replace(/_/g, ' ') })),
  ]}
  onSelect={(v) => (regionFilter = v)}
  onClose={() => (regionPickerOpen = false)}
/>

<PickerSheet
  open={customMusclePickerOpen}
  title="Primary Muscle"
  value={customMuscle}
  options={muscleOptions}
  onSelect={(v) => (customMuscle = v as MuscleSlug)}
  onClose={() => (customMusclePickerOpen = false)}
/>

<PickerSheet
  open={customEqPickerOpen}
  title="Equipment"
  value={customEquipment}
  options={myEquipmentOptions}
  onSelect={(v) => (customEquipment = v as EquipmentSlug)}
  onClose={() => (customEqPickerOpen = false)}
/>

<PickerSheet
  open={customMechPickerOpen}
  title="Mechanic"
  value={customMechanic}
  options={[
    { value: 'compound', label: 'Compound', description: 'Multi-joint movement' },
    { value: 'isolation', label: 'Isolation', description: 'Single-joint movement' },
  ]}
  onSelect={(v) => (customMechanic = v as 'compound' | 'isolation')}
  onClose={() => (customMechPickerOpen = false)}
/>
