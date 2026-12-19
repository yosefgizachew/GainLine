import { buildCatalog, CHEST_BACK_SHOULDERS } from './catalogPart1';
import { ARMS_LEGS_CORE } from './catalogPart2';
import type { EquipmentSlug, ExerciseRecord, MuscleSlug } from './types';

export const BUILTIN_EXERCISES: ExerciseRecord[] = buildCatalog([
  ...CHEST_BACK_SHOULDERS,
  ...ARMS_LEGS_CORE,
]);

export function normalizeExerciseQuery(s: string): string {
  return s
    .toLowerCase()
    .replace(/[()[\]-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findExerciseByAlias(
  query: string,
  catalog: ExerciseRecord[] = BUILTIN_EXERCISES,
): ExerciseRecord | null {
  const norm = normalizeExerciseQuery(query);
  if (!norm) return null;

  for (const ex of catalog) {
    if (normalizeExerciseQuery(ex.name) === norm || normalizeExerciseQuery(ex.slug) === norm) {
      return ex;
    }
    for (const alias of ex.aliases) {
      if (normalizeExerciseQuery(alias) === norm) return ex;
    }
  }

  // Fallback substring match on name/aliases
  for (const ex of catalog) {
    if (normalizeExerciseQuery(ex.name).includes(norm)) return ex;
    if (ex.aliases.some((a) => normalizeExerciseQuery(a).includes(norm))) return ex;
  }

  return null;
}

export function filterExercises(
  catalog: ExerciseRecord[],
  opts: {
    muscle?: MuscleSlug | 'all';
    region?: string | 'all';
    equipment?: EquipmentSlug | 'all';
    myEquipment?: EquipmentSlug[] | null;
    favoritesOnly?: boolean;
    favoriteIds?: string[];
    search?: string;
    userId?: string | null;
  },
): ExerciseRecord[] {
  const q = normalizeExerciseQuery(opts.search ?? '');
  const favSet = new Set(opts.favoriteIds ?? []);
  const myEqSet = opts.myEquipment && opts.myEquipment.length > 0 ? new Set(opts.myEquipment) : null;

  return catalog
    .filter((ex) => {
      // Custom exercise privacy: only visible if global (user_id === null) or owned by current user
      if (ex.user_id !== null && ex.user_id !== opts.userId) return false;
      if (opts.muscle && opts.muscle !== 'all' && ex.primary_muscle !== opts.muscle) return false;
      if (opts.region && opts.region !== 'all' && ex.region_emphasis !== opts.region) return false;
      if (opts.equipment && opts.equipment !== 'all' && !ex.equipment.includes(opts.equipment)) {
        return false;
      }
      if (myEqSet && !ex.equipment.some((eq) => myEqSet.has(eq))) return false;
      if (opts.favoritesOnly && !favSet.has(ex.id)) return false;
      if (q) {
        const hay = [ex.name, ex.region_emphasis, ...ex.aliases, ...ex.equipment]
          .map(normalizeExerciseQuery)
          .join(' ');
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return a.popularity_rank - b.popularity_rank || a.name.localeCompare(b.name);
    });
}

export function findSubstitutes(
  exercise: ExerciseRecord,
  catalog: ExerciseRecord[],
  limit = 4,
): ExerciseRecord[] {
  return catalog
    .filter(
      (c) =>
        c.id !== exercise.id &&
        c.primary_muscle === exercise.primary_muscle &&
        c.region_emphasis === exercise.region_emphasis &&
        c.equipment.some((eq) => !exercise.equipment.includes(eq)),
    )
    .sort((a, b) => a.popularity_rank - b.popularity_rank)
    .slice(0, limit);
}
