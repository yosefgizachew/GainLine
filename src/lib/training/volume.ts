import type { ExerciseRecord, MuscleSlug, WorkoutSetRecord } from '#lib/exercises/types';

/**
 * Counts hard working sets per muscle from raw sets using:
 * - Warm-up sets excluded
 * - Sets with RIR <= 4 or RPE >= 6 (or unrated working sets)
 * - Primary muscle = 1.0 set, each secondary muscle = 0.5 set
 */
export function countHardSetsByMuscle(
  sets: WorkoutSetRecord[],
  exerciseById: Map<string, ExerciseRecord>,
): Record<MuscleSlug, number> {
  const counts = {
    chest: 0,
    back: 0,
    shoulders: 0,
    biceps: 0,
    triceps: 0,
    forearms: 0,
    quads: 0,
    hamstrings: 0,
    glutes: 0,
    calves: 0,
    abs: 0,
    adductors: 0,
    abductors: 0,
    neck: 0,
  } as Record<MuscleSlug, number>;

  for (const s of sets) {
    if (s.deleted_at || s.set_type === 'warm-up' || !s.completed_at) continue;
    if (s.rir !== null && s.rir > 4) continue;
    if (s.rir === null && s.rpe !== null && s.rpe < 6) continue;

    const ex = exerciseById.get(s.exercise_id);
    if (!ex) continue;

    counts[ex.primary_muscle] = (counts[ex.primary_muscle] ?? 0) + 1;
    for (const sec of ex.secondary_muscles) {
      counts[sec] = (counts[sec] ?? 0) + 0.5;
    }
  }

  return counts;
}
