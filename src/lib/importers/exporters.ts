import type { CardioLogRecord } from '#lib/cardio/index';
import type { FoodLogRecord, WeightLogRecord } from '#lib/db/types';
import type { WorkoutRecord, WorkoutSetRecord } from '#lib/exercises/types';
import { toCsv } from './csv';

export function exportNutritionCsv(foods: FoodLogRecord[]): string {
  return toCsv(
    ['date', 'meal_slot', 'name', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'servings'],
    foods
      .filter((f) => !f.deleted_at)
      .map((f) => [f.date, f.meal_slot, f.name, f.kcal, f.protein_g, f.carbs_g, f.fat_g, f.servings]),
  );
}

export function exportWeightCsv(weights: WeightLogRecord[]): string {
  return toCsv(
    ['date', 'weight_kg', 'note'],
    weights
      .filter((w) => !w.deleted_at)
      .map((w) => [w.date, w.weight_kg, w.note]),
  );
}

export function exportCardioCsv(cardio: CardioLogRecord[]): string {
  return toCsv(
    ['date', 'activity_type', 'duration_min', 'distance_km', 'avg_hr', 'max_hr', 'calories', 'rpe', 'notes'],
    cardio
      .filter((c) => !c.deleted_at)
      .map((c) => [
        c.date,
        c.activity_type,
        c.duration_min,
        c.distance_km ?? '',
        c.avg_hr ?? '',
        c.max_hr ?? '',
        c.calories ?? '',
        c.rpe ?? '',
        c.notes,
      ]),
  );
}

export function exportLiftingCsv(
  workouts: WorkoutRecord[],
  sets: WorkoutSetRecord[],
  exerciseNames: Map<string, string>,
): string {
  const workoutMap = new Map(workouts.map((w) => [w.id, w]));
  return toCsv(
    ['date', 'workout_name', 'exercise', 'set_number', 'set_type', 'weight_kg', 'reps', 'rir', 'notes'],
    sets
      .filter((s) => !s.deleted_at)
      .map((s) => {
        const w = workoutMap.get(s.workout_id);
        return [
          (s.completed_at ?? w?.started_at ?? s.updated_at).slice(0, 10),
          w?.name ?? 'Workout',
          exerciseNames.get(s.exercise_id) ?? s.exercise_id,
          s.set_number,
          s.set_type,
          s.weight_kg,
          s.reps,
          s.rir ?? '',
          s.notes,
        ];
      }),
  );
}
