import { authState } from '#lib/auth/auth.svelte';
import { assertAuthenticatedUserId } from '#lib/auth/security';
import { idbGet, idbPut } from '#lib/db/idb';
import { queueLocalWrite } from '#lib/db/sync';
import {
  BUILTIN_EXERCISES,
  canonicalKey,
  type EquipmentSlug,
  type ExerciseNameStyle,
  type ExerciseRecord,
  formatExerciseName,
  generateAliases,
  type MuscleSlug,
  parseExerciseName,
  type SetType,
  type WorkoutExerciseRecord,
  type WorkoutRecord,
  type WorkoutRoutineItem,
  type WorkoutRoutineRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/index';
import { computeWeeklyHardSetsByMuscle } from '#lib/lifting/pr';
import { getPlatform } from '#lib/platform/index';
import { appState } from '#lib/state/app.svelte';
import {
  defaultRepRangeForMechanic,
  type LoadSuggestion,
  type SessionFeedbackRecord,
  suggestNextLoad,
} from '#lib/training/index';
import { todayIso, uuid } from '#lib/units/convert';

interface LiftingBlob {
  workouts: WorkoutRecord[];
  workoutExercises: WorkoutExerciseRecord[];
  sets: WorkoutSetRecord[];
  routines: WorkoutRoutineRecord[];
  customExercises: ExerciseRecord[];
  favoriteExerciseIds: string[];
  myEquipment: EquipmentSlug[];
  recentExerciseIds: string[];
  exerciseNotes: Record<string, string>;
  userExerciseNames: Record<string, string>;
  nameStyle: ExerciseNameStyle;
  exerciseRestSeconds: Record<string, number>;
  exerciseIncrements: Record<string, number>;
  exerciseRepRanges: Record<string, [number, number]>;
  sessionFeedback: SessionFeedbackRecord[];
  routineDraft: Partial<WorkoutRoutineRecord> | null;
  trackPartialReps: boolean;
  countPartialsAsHalfVolume: boolean;
  exerciseTrackPartials: Record<string, boolean>;
  defaultRestSeconds: number;
  autoStartRest: boolean;
}

const META_KEY = 'lifting_data_v1';

function emptyBlob(): LiftingBlob {
  return {
    workouts: [],
    workoutExercises: [],
    sets: [],
    routines: [],
    customExercises: [],
    favoriteExerciseIds: [],
    myEquipment: [],
    recentExerciseIds: [],
    exerciseNotes: {},
    userExerciseNames: {},
    nameStyle: 'movement_paren',
    exerciseRestSeconds: {},
    exerciseIncrements: {},
    exerciseRepRanges: {},
    sessionFeedback: [],
    routineDraft: null,
    trackPartialReps: true,
    countPartialsAsHalfVolume: false,
    exerciseTrackPartials: {},
    defaultRestSeconds: 90,
    autoStartRest: true,
  };
}

class LiftingState {
  loaded = $state(false);
  loadError = $state<string | null>(null);
  workouts = $state<WorkoutRecord[]>([]);
  workoutExercises = $state<WorkoutExerciseRecord[]>([]);
  sets = $state<WorkoutSetRecord[]>([]);
  routines = $state<WorkoutRoutineRecord[]>([]);
  customExercises = $state<ExerciseRecord[]>([]);
  favoriteExerciseIds = $state<string[]>([]);
  myEquipment = $state<EquipmentSlug[]>([]);
  recentExerciseIds = $state<string[]>([]);
  exerciseNotes = $state<Record<string, string>>({});
  userExerciseNames = $state<Record<string, string>>({});
  nameStyle = $state<ExerciseNameStyle>('movement_paren');
  exerciseRestSeconds = $state<Record<string, number>>({});
  exerciseIncrements = $state<Record<string, number>>({});
  exerciseRepRanges = $state<Record<string, [number, number]>>({});
  sessionFeedback = $state<SessionFeedbackRecord[]>([]);
  routineDraft = $state<Partial<WorkoutRoutineRecord> | null>(null);
  trackPartialReps = $state(true);
  countPartialsAsHalfVolume = $state(false);
  exerciseTrackPartials = $state<Record<string, boolean>>({});
  defaultRestSeconds = $state(90);
  autoStartRest = $state(true);

  activeWorkoutId = $state<string | null>(null);
  restEndAtMs = $state<number | null>(null);
  restTotalSeconds = $state(90);
  restForSetId = $state<string | null>(null);
  restSecondsLeft = $state(0);
  private restInterval: ReturnType<typeof setInterval> | null = null;

  readonly allExercises = $derived<ExerciseRecord[]>([
    ...BUILTIN_EXERCISES,
    ...this.customExercises.filter((e) => !authState.user || e.user_id === authState.user.id),
  ]);

  readonly exerciseById = $derived(new Map(this.allExercises.map((e) => [e.id, e])));

  readonly activeWorkouts = $derived(
    this.workouts
      .filter((w) => !w.deleted_at)
      .sort((a, b) => b.started_at.localeCompare(a.started_at)),
  );

  readonly completedWorkouts = $derived(this.activeWorkouts.filter((w) => w.completed_at !== null));

  readonly trashedWorkouts = $derived(
    this.workouts
      .filter((w) => w.deleted_at !== null && w.completed_at !== null)
      .sort((a, b) => (b.deleted_at ?? '').localeCompare(a.deleted_at ?? '')),
  );

  readonly activeRoutines = $derived(
    this.routines
      .filter((r) => !r.deleted_at && !r.is_archived)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || b.updated_at.localeCompare(a.updated_at)),
  );

  readonly archivedRoutines = $derived(
    this.routines
      .filter((r) => !r.deleted_at && Boolean(r.is_archived))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
  );

  readonly activeWorkout = $derived(
    this.activeWorkoutId ? (this.workouts.find((w) => w.id === this.activeWorkoutId) ?? null) : null,
  );

  readonly weeklyHardSets = $derived<Record<MuscleSlug, number>>(
    computeWeeklyHardSetsByMuscle(this.sets, this.exerciseById, todayIso()),
  );

  async retryLoad(): Promise<void> {
    this.loaded = false;
    this.loadError = null;
    await this.ensureLoaded();
  }

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    try {
      this.loadError = null;
      const row = await idbGet<{ key: string; value: LiftingBlob }>('meta', META_KEY);
      const data = row?.value ?? emptyBlob();
      const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const notExpired = (deletedAt: string | null) =>
        !deletedAt || new Date(deletedAt).getTime() >= cutoffMs;

      this.workouts = (data.workouts ?? []).filter((w) => notExpired(w.deleted_at));
      this.workoutExercises = data.workoutExercises ?? [];
      this.sets = data.sets ?? [];
      this.routines = (data.routines ?? []).filter((r) => notExpired(r.deleted_at));
      this.customExercises = data.customExercises ?? [];
      this.favoriteExerciseIds = data.favoriteExerciseIds ?? [];
      this.myEquipment = data.myEquipment ?? [];
      this.recentExerciseIds = data.recentExerciseIds ?? [];
      this.exerciseNotes = data.exerciseNotes ?? {};
      this.userExerciseNames = data.userExerciseNames ?? {};
      this.nameStyle = data.nameStyle ?? 'movement_paren';
      this.exerciseRestSeconds = data.exerciseRestSeconds ?? {};
      this.exerciseIncrements = data.exerciseIncrements ?? {};
      this.exerciseRepRanges = data.exerciseRepRanges ?? {};
      this.sessionFeedback = data.sessionFeedback ?? [];
      this.routineDraft = data.routineDraft ?? null;
      this.trackPartialReps = data.trackPartialReps ?? true;
      this.countPartialsAsHalfVolume = data.countPartialsAsHalfVolume ?? false;
      this.exerciseTrackPartials = data.exerciseTrackPartials ?? {};
      this.defaultRestSeconds = data.defaultRestSeconds ?? 90;
      this.autoStartRest = data.autoStartRest ?? true;

      const openWorkout = this.workouts.find((w) => !w.deleted_at && !w.completed_at);
      this.activeWorkoutId = openWorkout?.id ?? null;
      this.loaded = true;
    } catch (err) {
      this.loadError = err instanceof Error ? err.message : 'Failed to load workout data.';
    }
  }

  private async persist(): Promise<void> {
    const blob: LiftingBlob = {
      workouts: $state.snapshot(this.workouts),
      workoutExercises: $state.snapshot(this.workoutExercises),
      sets: $state.snapshot(this.sets),
      routines: $state.snapshot(this.routines),
      customExercises: $state.snapshot(this.customExercises),
      favoriteExerciseIds: $state.snapshot(this.favoriteExerciseIds),
      myEquipment: $state.snapshot(this.myEquipment),
      recentExerciseIds: $state.snapshot(this.recentExerciseIds),
      exerciseNotes: $state.snapshot(this.exerciseNotes),
      userExerciseNames: $state.snapshot(this.userExerciseNames),
      nameStyle: this.nameStyle,
      exerciseRestSeconds: $state.snapshot(this.exerciseRestSeconds),
      exerciseIncrements: $state.snapshot(this.exerciseIncrements),
      exerciseRepRanges: $state.snapshot(this.exerciseRepRanges),
      sessionFeedback: $state.snapshot(this.sessionFeedback),
      routineDraft: $state.snapshot(this.routineDraft),
      trackPartialReps: this.trackPartialReps,
      countPartialsAsHalfVolume: this.countPartialsAsHalfVolume,
      exerciseTrackPartials: $state.snapshot(this.exerciseTrackPartials),
      defaultRestSeconds: this.defaultRestSeconds,
      autoStartRest: this.autoStartRest,
    };
    await idbPut('meta', { key: META_KEY, value: blob });
  }

  startRestTimer(seconds = this.defaultRestSeconds, setId: string | null = null): void {
    if (this.restInterval) clearInterval(this.restInterval);
    this.restTotalSeconds = Math.max(5, seconds);
    this.restEndAtMs = Date.now() + this.restTotalSeconds * 1000;
    this.restForSetId = setId;
    this.restSecondsLeft = this.restTotalSeconds;

    this.restInterval = setInterval(() => {
      if (!this.restEndAtMs) {
        this.stopRestTimer();
        return;
      }
      const rem = Math.ceil((this.restEndAtMs - Date.now()) / 1000);
      if (rem <= 0) {
        this.stopRestTimer();
        void getPlatform().haptics.impact('success');
        void getPlatform().notifications.scheduleLocal('Rest complete', 'Time for your next set!', new Date());
        appState.toast('Rest timer complete', 'info');
      } else {
        this.restSecondsLeft = rem;
      }
    }, 250);
  }

  adjustRestTimer(deltaSeconds: number): void {
    if (!this.restEndAtMs) return;
    const nextMs = Math.max(Date.now() + 1000, this.restEndAtMs + deltaSeconds * 1000);
    this.restEndAtMs = nextMs;
    this.restTotalSeconds = Math.max(this.restTotalSeconds, Math.ceil((nextMs - Date.now()) / 1000));
    this.restSecondsLeft = Math.ceil((nextMs - Date.now()) / 1000);
  }

  stopRestTimer(): void {
    if (this.restInterval) {
      clearInterval(this.restInterval);
      this.restInterval = null;
    }
    this.restEndAtMs = null;
    this.restForSetId = null;
    this.restSecondsLeft = 0;
  }

  async setExerciseRest(exerciseId: string, seconds: number): Promise<void> {
    await this.ensureLoaded();
    this.exerciseRestSeconds = { ...this.exerciseRestSeconds, [exerciseId]: seconds };
    await this.persist();
  }

  async setAutoStartRest(enabled: boolean): Promise<void> {
    await this.ensureLoaded();
    this.autoStartRest = enabled;
    await this.persist();
  }

  async toggleFavoriteExercise(id: string): Promise<void> {
    await this.ensureLoaded();
    this.favoriteExerciseIds = this.favoriteExerciseIds.includes(id)
      ? this.favoriteExerciseIds.filter((x) => x !== id)
      : [...this.favoriteExerciseIds, id];
    await this.persist();
  }

  async setMyEquipment(next: EquipmentSlug[]): Promise<void> {
    await this.ensureLoaded();
    this.myEquipment = next;
    await this.persist();
  }

  displayName(exerciseOrId: ExerciseRecord | string): string {
    const ex = typeof exerciseOrId === 'string' ? this.exerciseById.get(exerciseOrId) : exerciseOrId;
    if (!ex) return typeof exerciseOrId === 'string' ? exerciseOrId : '';
    return formatExerciseName(ex, this.nameStyle, this.userExerciseNames[ex.id]);
  }

  shouldTrackPartials(exerciseId: string): boolean {
    if (this.exerciseTrackPartials[exerciseId] !== undefined) {
      return this.exerciseTrackPartials[exerciseId];
    }
    return this.trackPartialReps;
  }

  async setPartialTrackingSettings(opts: {
    trackPartialReps?: boolean;
    countPartialsAsHalfVolume?: boolean;
    exerciseOverride?: { exerciseId: string; enabled: boolean };
  }): Promise<void> {
    await this.ensureLoaded();
    if (opts.trackPartialReps !== undefined) this.trackPartialReps = opts.trackPartialReps;
    if (opts.countPartialsAsHalfVolume !== undefined) {
      this.countPartialsAsHalfVolume = opts.countPartialsAsHalfVolume;
    }
    if (opts.exerciseOverride) {
      this.exerciseTrackPartials = {
        ...this.exerciseTrackPartials,
        [opts.exerciseOverride.exerciseId]: opts.exerciseOverride.enabled,
      };
    }
    await this.persist();
  }

  async setNameStyle(style: ExerciseNameStyle): Promise<void> {
    await this.ensureLoaded();
    this.nameStyle = style;
    await this.persist();
  }

  async setExerciseCustomName(exerciseId: string, customName: string): Promise<void> {
    await this.ensureLoaded();
    const next = { ...this.userExerciseNames };
    if (customName.trim()) next[exerciseId] = customName.trim();
    else delete next[exerciseId];
    this.userExerciseNames = next;
    await this.persist();
  }

  async mergeDuplicateExercises(): Promise<number> {
    await this.ensureLoaded();
    const builtinByKey = new Map<string, ExerciseRecord>();
    for (const b of BUILTIN_EXERCISES) {
      const k = b.canonical_key ?? canonicalKey(b.name, b.equipment[0]);
      if (k && !builtinByKey.has(k)) builtinByKey.set(k, b);
    }

    const remap = new Map<string, string>();
    const nextNames = { ...this.userExerciseNames };
    const keptCustom: ExerciseRecord[] = [];
    const customByKey = new Map<string, ExerciseRecord>();

    for (const c of this.customExercises) {
      const k = c.canonical_key ?? canonicalKey(c.name, c.equipment[0]);
      const target = builtinByKey.get(k) ?? customByKey.get(k);
      if (target) {
        remap.set(c.id, target.id);
        if (!nextNames[target.id] && c.name.toLowerCase() !== target.name.toLowerCase()) {
          nextNames[target.id] = c.name;
        }
      } else {
        customByKey.set(k, c);
        keptCustom.push(c);
      }
    }

    if (remap.size === 0) return 0;

    this.customExercises = keptCustom;
    this.userExerciseNames = nextNames;
    this.workoutExercises = this.workoutExercises.map((we) => {
      const nextId = remap.get(we.exercise_id);
      return nextId ? { ...we, exercise_id: nextId } : we;
    });
    this.sets = this.sets.map((s) => {
      const nextId = remap.get(s.exercise_id);
      return nextId ? { ...s, exercise_id: nextId } : s;
    });
    this.routines = this.routines.map((r) => ({
      ...r,
      items: r.items.map((it) => {
        const nextId = remap.get(it.exercise_id);
        return nextId ? { ...it, exercise_id: nextId } : it;
      }),
    }));

    await this.persist();
    return remap.size;
  }

  async setExerciseNote(exerciseId: string, note: string): Promise<void> {
    await this.ensureLoaded();
    this.exerciseNotes = { ...this.exerciseNotes, [exerciseId]: note };
    await this.persist();
  }

  async saveCustomExercise(input: Omit<ExerciseRecord, 'id' | 'slug' | 'source' | 'user_id' | 'popularity_rank' | 'is_featured'> & { id?: string }): Promise<ExerciseRecord> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const id = input.id ?? `custom-${uuid().slice(0, 8)}`;
    const parsed = parseExerciseName(input.name);
    const baseRec: ExerciseRecord = {
      ...input,
      id,
      slug: id,
      movement: input.movement ?? parsed.movement,
      variant: input.variant ?? parsed.variant,
      laterality: input.laterality ?? parsed.laterality,
      implied_equipment: input.implied_equipment ?? parsed.implied_equipment,
      canonical_key: input.canonical_key ?? canonicalKey(input.name, input.equipment[0]),
      popularity_rank: 500,
      is_featured: false,
      source: 'custom',
      user_id: uid,
    };
    const rec: ExerciseRecord = {
      ...baseRec,
      aliases: generateAliases(baseRec),
    };
    this.customExercises = [...this.customExercises.filter((e) => e.id !== id), rec];
    await this.persist();
    return rec;
  }

  async startWorkout(name = 'Workout', routineId: string | null = null): Promise<WorkoutRecord> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();
    const workout: WorkoutRecord = {
      id: uuid(),
      user_id: uid,
      name: name.trim() || 'Workout',
      started_at: now,
      completed_at: null,
      notes: '',
      routine_id: routineId,
      updated_at: now,
      deleted_at: null,
    };
    this.workouts = [workout, ...this.workouts];
    this.activeWorkoutId = workout.id;

    if (routineId) {
      const routine = this.routines.find((r) => r.id === routineId && !r.deleted_at);
      if (routine) {
        for (const item of routine.items) {
          if (item.rest_seconds) {
            this.exerciseRestSeconds = { ...this.exerciseRestSeconds, [item.exercise_id]: item.rest_seconds };
          }
          const we = await this.addExerciseToWorkout(
            workout.id,
            item.exercise_id,
            item.target_sets,
            item.superset_id ?? null,
          );
          if (item.target_weight_kg || item.target_reps || item.partial_reps || item.set_type || item.notes) {
            this.sets = this.sets.map((s) =>
              s.workout_exercise_id === we.id
                ? {
                    ...s,
                    weight_kg: item.target_weight_kg ?? s.weight_kg,
                    reps: item.target_reps ?? item.target_rep_range?.[0] ?? s.reps,
                    partial_reps: item.partial_reps ?? s.partial_reps ?? null,
                    partial_type: item.partial_type ?? s.partial_type ?? null,
                    set_type: item.set_type ?? s.set_type,
                    notes: item.notes ?? s.notes,
                  }
                : s,
            );
          }
        }
      }
    }

    await this.persist();
    return workout;
  }

  async repeatWorkout(sourceWorkoutId: string): Promise<WorkoutRecord | null> {
    await this.ensureLoaded();
    const src = this.workouts.find((w) => w.id === sourceWorkoutId && !w.deleted_at);
    if (!src) return null;
    const w = await this.startWorkout(src.name, null);
    const wes = this.workoutExercises
      .filter((we) => we.workout_id === src.id && !we.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
    for (const we of wes) {
      const srcSets = this.sets
        .filter((s) => s.workout_exercise_id === we.id && !s.deleted_at)
        .sort((a, b) => a.set_number - b.set_number);
      const created = await this.addExerciseToWorkout(w.id, we.exercise_id, Math.max(1, srcSets.length), we.superset_id);
      if (srcSets.length > 0) {
        const trackPartials = this.shouldTrackPartials(we.exercise_id);
        let idx = 0;
        this.sets = this.sets.map((s) => {
          if (s.workout_exercise_id !== created.id) return s;
          const srcSet = srcSets[idx++] ?? srcSets[srcSets.length - 1];
          return {
            ...s,
            weight_kg: srcSet.weight_kg,
            reps: srcSet.reps,
            partial_reps: trackPartials ? (srcSet.partial_reps ?? null) : null,
            partial_type: trackPartials ? (srcSet.partial_type ?? null) : null,
            rir: srcSet.rir,
            rpe: srcSet.rpe,
            set_type: srcSet.set_type,
            notes: srcSet.notes,
          };
        });
      }
    }
    await this.persist();
    return w;
  }

  async updateWorkoutDetails(
    workoutId: string,
    patch: { name?: string; started_at?: string; notes?: string },
  ): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.workouts = this.workouts.map((w) =>
      w.id === workoutId
        ? {
            ...w,
            name: patch.name !== undefined ? patch.name : w.name,
            started_at: patch.started_at !== undefined ? patch.started_at : w.started_at,
            notes: patch.notes !== undefined ? patch.notes : w.notes,
            updated_at: now,
          }
        : w,
    );
    await this.persist();
  }

  async copyLastWorkout(): Promise<WorkoutRecord | null> {
    await this.ensureLoaded();
    const last = this.completedWorkouts[0];
    if (!last) return null;
    const w = await this.startWorkout(`${last.name} (Copy)`, null);
    const prevExercises = this.workoutExercises
      .filter((we) => we.workout_id === last.id && !we.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);

    for (const pe of prevExercises) {
      const prevSets = this.sets
        .filter((s) => s.workout_exercise_id === pe.id && !s.deleted_at)
        .sort((a, b) => a.set_number - b.set_number);
      const created = await this.addExerciseToWorkout(w.id, pe.exercise_id, Math.max(1, prevSets.length), pe.superset_id);
      if (prevSets.length > 0) {
        const trackPartials = this.shouldTrackPartials(pe.exercise_id);
        let idx = 0;
        this.sets = this.sets.map((s) => {
          if (s.workout_exercise_id !== created.id) return s;
          const ps = prevSets[idx++] ?? prevSets[prevSets.length - 1];
          return {
            ...s,
            weight_kg: ps.weight_kg,
            reps: ps.reps,
            partial_reps: trackPartials ? (ps.partial_reps ?? null) : null,
            partial_type: trackPartials ? (ps.partial_type ?? null) : null,
            rir: ps.rir,
            rpe: ps.rpe,
            set_type: ps.set_type,
            notes: ps.notes,
          };
        });
      }
    }
    await this.persist();
    return w;
  }

  getPreviousSetsForExercise(exerciseId: string, excludeWorkoutId?: string): WorkoutSetRecord[] {
    const completedIds = new Set(
      this.completedWorkouts.filter((w) => w.id !== excludeWorkoutId).map((w) => w.id),
    );
    const matching = this.sets
      .filter((s) => !s.deleted_at && s.exercise_id === exerciseId && completedIds.has(s.workout_id))
      .sort((a, b) => (b.completed_at ?? b.updated_at).localeCompare(a.completed_at ?? a.updated_at));
    if (matching.length === 0) return [];
    const lastWorkoutId = matching[0].workout_id;
    return matching
      .filter((s) => s.workout_id === lastWorkoutId)
      .sort((a, b) => a.set_number - b.set_number);
  }

  async addExerciseToWorkout(
    workoutId: string,
    exerciseId: string,
    initialSets = 3,
    supersetId: string | null = null,
  ): Promise<WorkoutExerciseRecord> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();
    const existingCount = this.workoutExercises.filter(
      (we) => we.workout_id === workoutId && !we.deleted_at,
    ).length;

    const we: WorkoutExerciseRecord = {
      id: uuid(),
      user_id: uid,
      workout_id: workoutId,
      exercise_id: exerciseId,
      sort_order: existingCount,
      superset_id: supersetId,
      notes: '',
      updated_at: now,
      deleted_at: null,
    };
    this.workoutExercises = [...this.workoutExercises, we];

    const prevSets = this.getPreviousSetsForExercise(exerciseId, workoutId);
    const target = this.getNextTargetForExercise(exerciseId);
    const trackPartials = this.shouldTrackPartials(exerciseId);
    const newSets: WorkoutSetRecord[] = Array.from({ length: initialSets }, (_, i) => {
      const prev = prevSets[i] ?? prevSets[prevSets.length - 1];
      return {
        id: uuid(),
        user_id: uid,
        workout_id: workoutId,
        workout_exercise_id: we.id,
        exercise_id: exerciseId,
        set_number: i + 1,
        weight_kg: target?.nextWeightKg ?? prev?.weight_kg ?? 20,
        reps: target?.nextTargetReps ?? prev?.reps ?? 10,
        partial_reps: trackPartials ? (prev?.partial_reps ?? null) : null,
        partial_type: trackPartials ? (prev?.partial_type ?? null) : null,
        rir: prev?.rir ?? 2,
        rpe: prev?.rpe ?? null,
        set_type: 'working',
        notes: '',
        superset_id: supersetId,
        completed_at: null,
        updated_at: now,
        deleted_at: null,
      };
    });
    this.sets = [...this.sets, ...newSets];
    this.recentExerciseIds = [exerciseId, ...this.recentExerciseIds.filter((x) => x !== exerciseId)].slice(0, 12);
    await this.persist();
    return we;
  }

  async addSet(workoutExerciseId: string): Promise<void> {
    const we = this.workoutExercises.find((x) => x.id === workoutExerciseId);
    if (!we) return;
    const existing = this.sets
      .filter((s) => s.workout_exercise_id === workoutExerciseId && !s.deleted_at)
      .sort((a, b) => a.set_number - b.set_number);
    const last = existing[existing.length - 1];
    const trackPartials = this.shouldTrackPartials(we.exercise_id);
    const now = new Date().toISOString();
    const s: WorkoutSetRecord = {
      id: uuid(),
      user_id: we.user_id,
      workout_id: we.workout_id,
      workout_exercise_id: we.id,
      exercise_id: we.exercise_id,
      set_number: existing.length + 1,
      weight_kg: last?.weight_kg ?? 20,
      reps: last?.reps ?? 10,
      partial_reps: trackPartials ? (last?.partial_reps ?? null) : null,
      partial_type: trackPartials ? (last?.partial_type ?? null) : null,
      rir: last?.rir ?? 2,
      rpe: last?.rpe ?? null,
      set_type: (last?.set_type ?? 'working') as SetType,
      notes: '',
      superset_id: we.superset_id,
      completed_at: null,
      updated_at: now,
      deleted_at: null,
    };
    this.sets = [...this.sets, s];
    await this.persist();
  }

  async updateSet(setId: string, patch: Partial<WorkoutSetRecord>): Promise<void> {
    const now = new Date().toISOString();
    let updatedSet: WorkoutSetRecord | null = null;
    this.sets = this.sets.map((s) => {
      if (s.id !== setId) return s;
      updatedSet = { ...s, ...patch, updated_at: now };
      return updatedSet;
    });
    await this.persist();
    if (updatedSet && appState.isCloudUser) {
      await queueLocalWrite('sets', $state.snapshot(updatedSet) as Record<string, unknown>, true);
    }
  }

  async toggleSetComplete(setId: string): Promise<void> {
    const s = this.sets.find((x) => x.id === setId);
    if (!s) return;
    const completed_at = s.completed_at ? null : new Date().toISOString();
    await this.updateSet(setId, { completed_at });
    if (completed_at) {
      void getPlatform().haptics.impact('light');
      if (this.autoStartRest) {
        const restSec = this.exerciseRestSeconds[s.exercise_id] ?? this.defaultRestSeconds;
        this.startRestTimer(restSec, s.id);
      }
    }
  }

  async deleteSet(setId: string): Promise<void> {
    await this.updateSet(setId, { deleted_at: new Date().toISOString() });
  }

  async moveWorkoutExercise(workoutId: string, workoutExerciseId: string, dir: -1 | 1): Promise<void> {
    const list = this.workoutExercises
      .filter((we) => we.workout_id === workoutId && !we.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
    const idx = list.findIndex((we) => we.id === workoutExerciseId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const orderMap = new Map(reordered.map((we, i) => [we.id, i]));
    const now = new Date().toISOString();
    this.workoutExercises = this.workoutExercises.map((we) =>
      orderMap.has(we.id) ? { ...we, sort_order: orderMap.get(we.id)!, updated_at: now } : we,
    );
    void getPlatform().haptics.impact('light');
    await this.persist();
  }

  async reorderWorkoutExercises(workoutId: string, orderedIds: string[]): Promise<void> {
    const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
    const now = new Date().toISOString();
    this.workoutExercises = this.workoutExercises.map((we) =>
      we.workout_id === workoutId && orderMap.has(we.id)
        ? { ...we, sort_order: orderMap.get(we.id)!, updated_at: now }
        : we,
    );
    void getPlatform().haptics.impact('light');
    await this.persist();
  }

  async removeWorkoutExercise(workoutExerciseId: string): Promise<void> {
    const now = new Date().toISOString();
    this.workoutExercises = this.workoutExercises.map((we) =>
      we.id === workoutExerciseId ? { ...we, deleted_at: now, updated_at: now } : we,
    );
    this.sets = this.sets.map((s) =>
      s.workout_exercise_id === workoutExerciseId ? { ...s, deleted_at: now, updated_at: now } : s,
    );
    await this.persist();
  }

  async deleteWorkouts(workoutIds: string[]): Promise<void> {
    const idSet = new Set(workoutIds);
    const now = new Date().toISOString();
    this.workouts = this.workouts.map((w) =>
      idSet.has(w.id) ? { ...w, deleted_at: now, updated_at: now } : w,
    );
    this.sets = this.sets.map((s) =>
      idSet.has(s.workout_id) ? { ...s, deleted_at: now, updated_at: now } : s,
    );
    if (this.activeWorkoutId && idSet.has(this.activeWorkoutId)) {
      this.activeWorkoutId = null;
      this.stopRestTimer();
    }
    await this.persist();
  }

  async restoreWorkouts(workoutIds: string[]): Promise<void> {
    const idSet = new Set(workoutIds);
    const now = new Date().toISOString();
    this.workouts = this.workouts.map((w) =>
      idSet.has(w.id) ? { ...w, deleted_at: null, updated_at: now } : w,
    );
    this.sets = this.sets.map((s) =>
      idSet.has(s.workout_id) ? { ...s, deleted_at: null, updated_at: now } : s,
    );
    await this.persist();
  }

  getNextTargetForExercise(exerciseId: string): LoadSuggestion | null {
    const ex = this.exerciseById.get(exerciseId);
    if (!ex) return null;
    const prevSets = this.sets
      .filter((s) => s.exercise_id === exerciseId && !s.deleted_at && s.completed_at && s.set_type !== 'warm-up' && s.reps > 0)
      .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''));
    const latest = prevSets[0];
    if (!latest) return null;
    const repRange = this.exerciseRepRanges[exerciseId] ?? defaultRepRangeForMechanic(ex.mechanic);
    return suggestNextLoad({
      lastWeightKg: latest.weight_kg,
      lastReps: latest.reps,
      repRange,
      targetRir: 2,
      actualRir: latest.rir ?? 2,
      incrementKg: this.exerciseIncrements[exerciseId],
      equipment: ex.equipment,
    });
  }

  async addSessionFeedback(
    workoutId: string,
    items: Array<Pick<SessionFeedbackRecord, 'muscle' | 'pump' | 'soreness' | 'joint_pain' | 'difficulty'>>,
  ): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();
    const today = todayIso();
    const newRecords: SessionFeedbackRecord[] = items.map((it) => ({
      id: uuid(),
      user_id: uid,
      workout_id: workoutId,
      date: today,
      muscle: it.muscle,
      pump: it.pump,
      soreness: it.soreness,
      joint_pain: it.joint_pain,
      difficulty: it.difficulty,
      updated_at: now,
    }));
    this.sessionFeedback = [...newRecords, ...this.sessionFeedback];
    await this.persist();
    appState.toast('Feedback saved for weekly autoregulation', 'success');
  }

  async finishWorkout(workoutId: string, removeUnfinishedSets = false): Promise<void> {
    const now = new Date().toISOString();
    if (removeUnfinishedSets) {
      this.sets = this.sets.map((s) =>
        s.workout_id === workoutId && !s.deleted_at && !s.completed_at
          ? { ...s, deleted_at: now, updated_at: now }
          : s,
      );
    } else {
      this.sets = this.sets.map((s) =>
        s.workout_id === workoutId && !s.deleted_at && !s.completed_at
          ? { ...s, completed_at: now, updated_at: now }
          : s,
      );
    }
    this.workouts = this.workouts.map((w) =>
      w.id === workoutId ? { ...w, completed_at: now, updated_at: now } : w,
    );
    if (this.activeWorkoutId === workoutId) {
      this.activeWorkoutId = null;
    }
    this.stopRestTimer();
    void getPlatform().haptics.impact('success');
    await this.persist();
    appState.toast('Workout saved!', 'success');
    void import('#lib/state/analytics.svelte').then(({ analyticsState }) =>
      analyticsState.refreshWeeklyReports(),
    );
  }

  async saveRoutineFromWorkout(workoutId: string, name: string): Promise<void> {
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const wes = this.workoutExercises
      .filter((we) => we.workout_id === workoutId && !we.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
    const items = wes.map((we) => ({
      exercise_id: we.exercise_id,
      target_sets: Math.max(
        1,
        this.sets.filter((s) => s.workout_exercise_id === we.id && !s.deleted_at).length,
      ),
    }));
    const routine: WorkoutRoutineRecord = {
      id: uuid(),
      user_id: uid,
      name: name.trim() || 'Routine',
      items,
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    this.routines = [routine, ...this.routines];
    await this.persist();
    appState.toast(`Saved routine "${routine.name}"`, 'success');
  }

  async saveRoutine(input: {
    id?: string;
    name: string;
    notes?: string;
    folder?: string;
    items: WorkoutRoutineItem[];
    source_block_id?: string | null;
    allowed_muscles?: MuscleSlug[];
  }): Promise<WorkoutRoutineRecord> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();
    const existing = input.id ? this.routines.find((r) => r.id === input.id) : null;
    const rec: WorkoutRoutineRecord = {
      id: input.id ?? uuid(),
      user_id: existing?.user_id ?? uid,
      name: input.name.trim() || 'Untitled Routine',
      notes: input.notes ?? existing?.notes ?? '',
      folder: input.folder ?? existing?.folder ?? 'General',
      is_archived: existing?.is_archived ?? false,
      sort_order: existing?.sort_order ?? this.routines.length,
      source_block_id: input.source_block_id ?? existing?.source_block_id ?? null,
      allowed_muscles: input.allowed_muscles ?? existing?.allowed_muscles,
      items: input.items,
      updated_at: now,
      deleted_at: null,
    };
    this.routines = existing
      ? this.routines.map((r) => (r.id === rec.id ? rec : r))
      : [rec, ...this.routines];
    this.routineDraft = null;
    await this.persist();
    return rec;
  }

  async duplicateRoutine(id: string): Promise<WorkoutRoutineRecord | null> {
    await this.ensureLoaded();
    const src = this.routines.find((r) => r.id === id && !r.deleted_at);
    if (!src) return null;
    return this.saveRoutine({
      name: `${src.name} (Copy)`,
      notes: src.notes,
      folder: src.folder,
      items: structuredClone($state.snapshot(src.items)),
    });
  }

  async renameRoutine(id: string, name: string): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.routines = this.routines.map((r) =>
      r.id === id ? { ...r, name: name.trim() || r.name, updated_at: now } : r,
    );
    await this.persist();
  }

  async moveRoutineToFolder(id: string, folder: string): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.routines = this.routines.map((r) =>
      r.id === id ? { ...r, folder: folder.trim() || 'General', updated_at: now } : r,
    );
    await this.persist();
  }

  async archiveRoutine(id: string, archived = true): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.routines = this.routines.map((r) =>
      r.id === id ? { ...r, is_archived: archived, updated_at: now } : r,
    );
    await this.persist();
  }

  async deleteRoutine(id: string): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.routines = this.routines.map((r) =>
      r.id === id ? { ...r, deleted_at: now, updated_at: now } : r,
    );
    await this.persist();
  }

  async restoreRoutine(id: string): Promise<void> {
    await this.ensureLoaded();
    const now = new Date().toISOString();
    this.routines = this.routines.map((r) =>
      r.id === id ? { ...r, deleted_at: null, updated_at: now } : r,
    );
    await this.persist();
  }

  async reorderRoutines(orderedIds: string[]): Promise<void> {
    await this.ensureLoaded();
    const order = new Map(orderedIds.map((id, i) => [id, i]));
    this.routines = this.routines.map((r) =>
      order.has(r.id) ? { ...r, sort_order: order.get(r.id)! } : r,
    );
    await this.persist();
  }

  async saveRoutineDraft(draft: Partial<WorkoutRoutineRecord> | null): Promise<void> {
    this.routineDraft = draft;
    await this.persist();
  }

  async saveImportedWorkouts(
    workouts: WorkoutRecord[],
    workoutExercises: WorkoutExerciseRecord[],
    sets: WorkoutSetRecord[],
  ): Promise<void> {
    await this.ensureLoaded();
    this.workouts = [...workouts, ...this.workouts];
    this.workoutExercises = [...workoutExercises, ...this.workoutExercises];
    this.sets = [...sets, ...this.sets];
    await this.persist();
  }
}

export const liftingState = new LiftingState();
