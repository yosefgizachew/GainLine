import {
  canonicalKey,
  generateAliases,
  normalizeName,
  parseExerciseName,
} from '#lib/exercises/naming';
import type { EquipmentSlug, ExerciseRecord, MuscleSlug } from '#lib/exercises/types';

export interface ExerciseSuggestion {
  exercise: ExerciseRecord;
  score: number;
}

export interface ExerciseMatchResult {
  rawName: string;
  normalizedName: string;
  status: 'auto' | 'needs_review' | 'custom';
  matchSource: 'saved_alias' | 'exact_alias' | 'canonical_key' | 'fuzzy' | 'custom';
  matchedExercise: ExerciseRecord | null;
  suggestions: ExerciseSuggestion[];
  guessedMuscle: MuscleSlug;
  guessedEquipment: EquipmentSlug[];
}

const DISTINGUISHING_PHRASES = [
  'behind the back',
  'chest supported',
  'close grip',
  'wide grip',
  'single arm',
  'one arm',
  'iso lateral',
  'v grip',
  'y raise',
  'zottman',
  'clean',
  'hack',
  'reverse',
  'incline',
  'decline',
  'seated',
  'standing',
  'lying',
  'front',
  'rear',
  'upright',
  'neck',
  'kickback',
  'landmine',
];

export function normalizeExerciseText(raw: string): string {
  return normalizeName(raw);
}

export function canonicalExerciseKey(raw: string): string {
  return canonicalKey(raw);
}

export function hasDistinguishingConflict(aRaw: string, bRaw: string): boolean {
  const a = ` ${normalizeName(aRaw)} `;
  const b = ` ${normalizeName(bRaw)} `;
  for (const phrase of DISTINGUISHING_PHRASES) {
    const p = ` ${phrase} `;
    if (a.includes(p) !== b.includes(p)) return true;
  }
  return false;
}

function equipFamily(eq: EquipmentSlug): string {
  if (eq === 'selectorized-machine' || eq === 'plate-loaded-machine') return 'machine';
  return eq;
}

export function areEquipmentsCompatible(aEq: EquipmentSlug[], bEq: EquipmentSlug[]): boolean {
  if (aEq.length === 0 || bEq.length === 0) return true;
  const setA = new Set(aEq.map(equipFamily));
  return bEq.some((b) => setA.has(equipFamily(b)));
}

export function guessMuscleAndEquipment(rawName: string): {
  primaryMuscle: MuscleSlug;
  equipment: EquipmentSlug[];
} {
  const n = normalizeName(rawName);
  let primaryMuscle: MuscleSlug = 'chest';
  if (/\bneck\b/.test(n)) primaryMuscle = 'neck';
  else if (/\bcalf\b|\bcalves\b/.test(n)) primaryMuscle = 'calves';
  else if (/\bquad\b|\bsquat\b|\bleg press\b|\bleg extension\b|\blunge\b/.test(n)) primaryMuscle = 'quads';
  else if (/\bhamstring\b|\bleg curl\b|\brdl\b|\bromanian\b/.test(n)) primaryMuscle = 'hamstrings';
  else if (/\bglute\b|\bhip thrust\b/.test(n)) primaryMuscle = 'glutes';
  else if (/\badduction\b|\badductor\b/.test(n)) primaryMuscle = 'adductors';
  else if (/\babduction\b|\babductor\b/.test(n)) primaryMuscle = 'abductors';
  else if (/\bbicep\b|\bcurl\b/.test(n)) primaryMuscle = 'biceps';
  else if (/\btricep\b|\bpushdown\b|\bkickback\b|\bskull/.test(n)) primaryMuscle = 'triceps';
  else if (/\blateral raise\b|\by raise\b|\brear delt\b|\bshoulder\b|\boverhead press\b/.test(n)) primaryMuscle = 'shoulders';
  else if (/\brow\b|\bpulldown\b|\bpull up\b|\bchin up\b|\bshrug\b|\bdeadlift\b/.test(n)) primaryMuscle = 'back';
  else if (/\bab\b|\bcrunch\b|\bplank\b|\bsit up\b/.test(n)) primaryMuscle = 'abs';
  else if (/\bforearm\b|\bwrist\b/.test(n)) primaryMuscle = 'forearms';

  const parsed = parseExerciseName(rawName);
  return {
    primaryMuscle,
    equipment: parsed.equipment,
  };
}

export function buildCanonicalIndex(catalog: ExerciseRecord[]): Map<string, ExerciseRecord[]> {
  const index = new Map<string, ExerciseRecord[]>();
  const add = (key: string, ex: ExerciseRecord) => {
    if (!key) return;
    const list = index.get(key);
    if (list) {
      if (!list.some((item) => item.id === ex.id)) list.push(ex);
    } else {
      index.set(key, [ex]);
    }
  };
  for (const ex of catalog) {
    add(ex.canonical_key ?? canonicalKey(ex.name, ex.equipment[0]), ex);
    for (const alias of generateAliases(ex)) {
      add(canonicalKey(alias, ex.equipment[0]), ex);
    }
  }
  return index;
}

export interface FuzzballLike {
  token_set_ratio: (a: string, b: string) => number;
  token_sort_ratio: (a: string, b: string) => number;
}

export function matchExercisePipeline(
  rawName: string,
  opts: {
    source: string;
    savedAliases?: Map<string, string>;
    catalog: ExerciseRecord[];
    canonicalIndex: Map<string, ExerciseRecord[]>;
    fuzzball?: FuzzballLike | null;
  },
): ExerciseMatchResult {
  const normalizedName = normalizeName(rawName);
  const parsed = parseExerciseName(rawName);
  const { primaryMuscle: guessedMuscle, equipment: guessedEquipment } = guessMuscleAndEquipment(rawName);

  // 1. Saved user mapping in import_aliases
  const savedId = opts.savedAliases?.get(`${opts.source}:${normalizedName}`);
  if (savedId) {
    const ex = opts.catalog.find((c) => c.id === savedId) ?? null;
    if (ex) {
      return {
        rawName,
        normalizedName,
        status: 'auto',
        matchSource: 'saved_alias',
        matchedExercise: ex,
        suggestions: [],
        guessedMuscle: ex.primary_muscle,
        guessedEquipment: ex.equipment,
      };
    }
  }

  // 2. Exact alias match (display_name_override, name, or aliases[])
  const exactHit = opts.catalog.find(
    (ex) =>
      normalizeName(ex.display_name_override ?? '') === normalizedName ||
      normalizeName(ex.name) === normalizedName ||
      ex.aliases.some((a) => normalizeName(a) === normalizedName),
  );
  if (exactHit) {
    return {
      rawName,
      normalizedName,
      status: 'auto',
      matchSource: 'exact_alias',
      matchedExercise: exactHit,
      suggestions: [],
      guessedMuscle: exactHit.primary_muscle,
      guessedEquipment: exactHit.equipment,
    };
  }

  // 3. Canonical key match (order-insensitive O(1))
  const key = canonicalKey(rawName);
  const keyHits = opts.canonicalIndex.get(key) ?? [];
  const safeKeyHit = keyHits.find((ex) => !hasDistinguishingConflict(rawName, ex.display_name_override ?? ex.name));
  if (safeKeyHit) {
    return {
      rawName,
      normalizedName,
      status: 'auto',
      matchSource: 'canonical_key',
      matchedExercise: safeKeyHit,
      suggestions: [],
      guessedMuscle: safeKeyHit.primary_muscle,
      guessedEquipment: safeKeyHit.equipment,
    };
  }

  // 4. Guarded fuzzy match (equipment-compatible + distinguishing-word veto)
  const scored: ExerciseSuggestion[] = [];
  if (opts.fuzzball) {
    for (const ex of opts.catalog) {
      if (!areEquipmentsCompatible(parsed.equipment, ex.equipment)) continue;
      const targetName = normalizeName(ex.display_name_override ?? ex.name);
      const ratio =
        (opts.fuzzball.token_sort_ratio(normalizedName, targetName) * 0.65 +
          opts.fuzzball.token_set_ratio(normalizedName, targetName) * 0.35) /
        100;
      if (ratio >= 0.7) {
        scored.push({ exercise: ex, score: Number(ratio.toFixed(3)) });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const top = scored[0];
  if (top && top.score >= 0.92 && !hasDistinguishingConflict(rawName, top.exercise.display_name_override ?? top.exercise.name)) {
    return {
      rawName,
      normalizedName,
      status: 'auto',
      matchSource: 'fuzzy',
      matchedExercise: top.exercise,
      suggestions: scored.slice(0, 3),
      guessedMuscle: top.exercise.primary_muscle,
      guessedEquipment: top.exercise.equipment,
    };
  }

  if (top && top.score >= 0.7) {
    return {
      rawName,
      normalizedName,
      status: 'needs_review',
      matchSource: 'fuzzy',
      matchedExercise: null,
      suggestions: scored.slice(0, 3),
      guessedMuscle,
      guessedEquipment,
    };
  }

  // 5. Custom exercise fallback
  return {
    rawName,
    normalizedName,
    status: 'custom',
    matchSource: 'custom',
    matchedExercise: null,
    suggestions: [],
    guessedMuscle,
    guessedEquipment,
  };
}
