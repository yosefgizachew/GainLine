import generatedCatalog from './generatedCatalog.json';
import { canonicalKey, formatExerciseName, generateAliases, normalizeName } from './naming';
import type { EquipmentSlug, ExerciseNameStyle, ExerciseRecord, MuscleSlug } from './types';

export const BUILTIN_EXERCISES: ExerciseRecord[] = (generatedCatalog as ExerciseRecord[]).map((ex) => ({
  ...ex,
  canonical_key: ex.canonical_key ?? canonicalKey(ex.name, ex.equipment[0]),
  aliases: generateAliases(ex),
}));

export function normalizeExerciseQuery(s: string): string {
  return normalizeName(s);
}

export function getExerciseDisplayName(
  ex: ExerciseRecord,
  style: ExerciseNameStyle = 'movement_paren',
  userNames?: Record<string, string>,
): string {
  return formatExerciseName(ex, style, userNames?.[ex.id]);
}

let cachedCanonIndex: Map<string, ExerciseRecord[]> | null = null;

export function getCanonicalCatalogIndex(
  catalog: ExerciseRecord[] = BUILTIN_EXERCISES,
): Map<string, ExerciseRecord[]> {
  if (catalog === BUILTIN_EXERCISES && cachedCanonIndex) return cachedCanonIndex;
  const map = new Map<string, ExerciseRecord[]>();
  const add = (k: string, ex: ExerciseRecord) => {
    if (!k) return;
    const arr = map.get(k);
    if (arr) {
      if (!arr.some((x) => x.id === ex.id)) arr.push(ex);
    } else {
      map.set(k, [ex]);
    }
  };
  for (const ex of catalog) {
    add(ex.canonical_key ?? canonicalKey(ex.name, ex.equipment[0]), ex);
    for (const a of ex.aliases) add(canonicalKey(a, ex.equipment[0]), ex);
  }
  if (catalog === BUILTIN_EXERCISES) cachedCanonIndex = map;
  return map;
}

export function findExerciseByAlias(
  query: string,
  catalog: ExerciseRecord[] = BUILTIN_EXERCISES,
): ExerciseRecord | null {
  const norm = normalizeName(query);
  if (!norm) return null;

  for (const ex of catalog) {
    if (
      normalizeName(ex.name) === norm ||
      normalizeName(ex.slug) === norm ||
      (ex.display_name_override && normalizeName(ex.display_name_override) === norm)
    ) {
      return ex;
    }
    for (const alias of ex.aliases) {
      if (normalizeName(alias) === norm) return ex;
    }
  }

  const key = canonicalKey(query);
  const keyHits = getCanonicalCatalogIndex(catalog).get(key);
  if (keyHits && keyHits.length > 0) return keyHits[0];

  for (const ex of catalog) {
    if (normalizeName(ex.name).includes(norm)) return ex;
    if (ex.aliases.some((a) => normalizeName(a).includes(norm))) return ex;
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
    recentIds?: string[];
    userNames?: Record<string, string>;
    search?: string;
    userId?: string | null;
  },
): ExerciseRecord[] {
  const q = normalizeName(opts.search ?? '');
  const tokens = q.split(' ').filter(Boolean);
  const qKey = q ? canonicalKey(opts.search ?? '') : '';
  const favSet = new Set(opts.favoriteIds ?? []);
  const recSet = new Set(opts.recentIds ?? []);
  const myEqSet = opts.myEquipment && opts.myEquipment.length > 0 ? new Set(opts.myEquipment) : null;

  const base = catalog.filter((ex) => {
    if (ex.user_id !== null && ex.user_id !== opts.userId) return false;
    if (opts.muscle && opts.muscle !== 'all' && ex.primary_muscle !== opts.muscle) return false;
    if (opts.region && opts.region !== 'all' && ex.region_emphasis !== opts.region) return false;
    if (opts.equipment && opts.equipment !== 'all' && !ex.equipment.includes(opts.equipment)) {
      return false;
    }
    if (myEqSet && !ex.equipment.some((eq) => myEqSet.has(eq))) return false;
    if (opts.favoritesOnly && !favSet.has(ex.id)) return false;
    if (tokens.length > 0) {
      const userCustom = opts.userNames?.[ex.id] ?? '';
      const hay = [
        ex.display_name_override ?? '',
        ex.name,
        userCustom,
        ex.region_emphasis,
        ...ex.aliases,
        ...ex.equipment,
      ]
        .map(normalizeName)
        .join(' ');
      if (!tokens.every((t) => hay.includes(t)) && ex.canonical_key !== qKey) {
        return false;
      }
    }
    return true;
  });

  return base.sort((a, b) => {
    if (q) {
      const aExact =
        a.canonical_key === qKey ||
        normalizeName(a.display_name_override ?? a.name) === q ||
        a.aliases.some((al) => normalizeName(al) === q);
      const bExact =
        b.canonical_key === qKey ||
        normalizeName(b.display_name_override ?? b.name) === q ||
        b.aliases.some((al) => normalizeName(al) === q);
      if (aExact !== bExact) return aExact ? -1 : 1;

      const aPref = normalizeName(a.display_name_override ?? a.name).startsWith(q);
      const bPref = normalizeName(b.display_name_override ?? b.name).startsWith(q);
      if (aPref !== bPref) return aPref ? -1 : 1;
    }
    const aFav = favSet.has(a.id) || recSet.has(a.id);
    const bFav = favSet.has(b.id) || recSet.has(b.id);
    if (aFav !== bFav) return aFav ? -1 : 1;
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
