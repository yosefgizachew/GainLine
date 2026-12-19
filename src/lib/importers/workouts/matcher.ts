import type { EquipmentSlug, ExerciseRecord, MuscleSlug } from '#lib/exercises/types';

export type CanonicalEquipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'smith'
  | 'kettlebell'
  | 'band'
  | 'ez-bar'
  | 'bodyweight'
  | 'weighted';

export interface ExerciseSuggestion {
  exercise: ExerciseRecord;
  score: number;
}

export interface ExerciseMatchResult {
  rawName: string;
  normalizedName: string;
  status: 'auto' | 'needs_review' | 'custom';
  matchSource: 'saved_alias' | 'curated_seed' | 'canonical_key' | 'fuzzy' | 'custom';
  matchedExercise: ExerciseRecord | null;
  suggestions: ExerciseSuggestion[];
  guessedMuscle: MuscleSlug;
  guessedEquipment: EquipmentSlug[];
}

export const CURATED_HEVY_SEED_MAP: Record<string, string> = {
  'Preacher Curl (Barbell)': 'Preacher Curl',
  'Rear Delt Reverse Fly (Machine)': 'Reverse Machine Flyes',
  'Hammer Curl (Dumbbell)': 'Hammer Curls',
  'Shrug (Barbell)': 'Barbell Shrug',
  'Triceps Pushdown': 'Triceps Pushdown',
  'Low Cable Fly Crossovers': 'Low Cable Crossover',
  'Cable Fly Crossovers': 'Cable Crossover',
  'JM Press (Barbell)': 'JM Press',
  'Overhead Triceps Extension (Cable)': 'Cable Rope Overhead Triceps Extension',
  'Incline Bench Press (Dumbbell)': 'Incline Dumbbell Press',
  'Lat Pulldown (Cable)': 'Wide-Grip Lat Pulldown',
  'Incline Bench Press (Smith Machine)': 'Smith Machine Incline Bench Press',
  'Leg Extension (Machine)': 'Leg Extensions',
  'Seated Leg Curl (Machine)': 'Seated Leg Curl',
  'Romanian Deadlift (Barbell)': 'Romanian Deadlift',
  'Seated Overhead Press (Dumbbell)': 'Seated Dumbbell Press',
  'Bent Over Row (Smith Machine)': 'Smith Machine Bent Over Row',
  'Leg Press (Machine)': 'Leg Press',
  'Hip Abduction (Machine)': 'Thigh Abductor',
  'Standing Calf Raise (Smith)': 'Smith Machine Calf Raise',
  'Straight Arm Lat Pulldown (Cable)': 'Straight-Arm Pulldown',
};

/**
 * Exercises that must remain custom by default unless the user explicitly maps them in import_aliases.
 */
const FORCE_CUSTOM_NORMALIZED = new Set<string>([
  'chest press machine',
  'lateral raise cable',
  'iso lateral low row',
  'iso lateral row machine',
  'iso lateral chest press machine',
  'behind the back curl cable',
  'lying neck curls weighted',
  'lying neck extension weighted',
  'triceps extension cable',
  'triceps kickback cable',
  'chest fly machine',
  'hip adduction machine',
  'chest supported y raise dumbbell',
  'squat smith machine',
  'standing calf raise barbell',
  'landmine row',
  'preacher curl dumbbell',
  'seated cable row bar wide grip',
  'seated cable row v grip cable',
]);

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

const SYNONYM_PAIRS: Array<[RegExp, string]> = [
  [/\btriceps\b/g, 'tricep'],
  [/\bpull\s+down\b/g, 'pulldown'],
  [/\bcross\s+overs?\b/g, 'crossover'],
  [/\bcrossovers\b/g, 'crossover'],
  [/\bflyes\b/g, 'fly'],
  [/\bflies\b/g, 'fly'],
  [/\bdb\b/g, 'dumbbell'],
  [/\bbb\b/g, 'barbell'],
  [/\be[\s-]*z\s*(?:curl\s*)?bar\b/g, 'ezbar'],
  [/\bsmith\s+machine\b/g, 'smith'],
  [/\biso[\s-]+lateral\b/g, 'isolateral'],
  [/\bcurls\b/g, 'curl'],
  [/\braises\b/g, 'raise'],
  [/\brows\b/g, 'row'],
  [/\bextensions\b/g, 'extension'],
  [/\bshrugs\b/g, 'shrug'],
];

/**
 * Normalizes exercise names: NFKC, casefold, strip emoji & zero-width chars,
 * unify dashes/apostrophes, '&' -> 'and', strip punctuation, collapse spaces.
 */
export function normalizeExerciseText(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[\u2012-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/&/g, ' and ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stemToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('es') && token.length > 4 && !token.endsWith('ses')) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function applySynonyms(norm: string): string {
  let out = norm;
  for (const [re, rep] of SYNONYM_PAIRS) {
    out = out.replace(re, rep);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function extractEquipmentTokens(raw: string): {
  equipment: CanonicalEquipment[];
  remainingWords: string[];
} {
  let working = raw;
  const eq = new Set<CanonicalEquipment>();

  const parenMatch = working.match(/\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const inside = normalizeExerciseText(parenMatch[1]);
    addEquipmentFromText(inside, eq);
    working = working.slice(0, parenMatch.index).trim();
  }

  const norm = applySynonyms(normalizeExerciseText(working));
  addEquipmentFromText(norm, eq);

  const eqWords = new Set([
    'barbell',
    'dumbbell',
    'cable',
    'machine',
    'smith',
    'kettlebell',
    'band',
    'resistance',
    'ezbar',
    'bodyweight',
    'weighted',
  ]);

  const remainingWords = norm
    .split(' ')
    .filter(Boolean)
    .filter((w) => !eqWords.has(w))
    .map(stemToken);

  return { equipment: [...eq].sort(), remainingWords };
}

function addEquipmentFromText(norm: string, eq: Set<CanonicalEquipment>) {
  if (/\bbarbell\b|\bbb\b/.test(norm)) eq.add('barbell');
  if (/\bdumbbell\b|\bdb\b/.test(norm)) eq.add('dumbbell');
  if (/\bcable\b/.test(norm)) eq.add('cable');
  if (/\bsmith\b/.test(norm)) eq.add('smith');
  if (/\bmachine\b/.test(norm) && !/\bsmith\b/.test(norm)) eq.add('machine');
  if (/\bkettlebell\b|\bkb\b/.test(norm)) eq.add('kettlebell');
  if (/\bband\b/.test(norm)) eq.add('band');
  if (/\bezbar\b|\bez\b/.test(norm)) eq.add('ez-bar');
  if (/\bbodyweight\b|\bbody only\b/.test(norm)) eq.add('bodyweight');
  if (/\bweighted\b/.test(norm)) eq.add('weighted');
}

/**
 * Produces an order-independent canonical key for O(1) Map lookup.
 */
export function canonicalExerciseKey(raw: string): string {
  const { equipment, remainingWords } = extractEquipmentTokens(raw);
  const words = [...remainingWords].sort();
  return [...equipment, '|', ...words].join(' ').trim();
}

export function hasDistinguishingConflict(aRaw: string, bRaw: string): boolean {
  const a = ` ${applySynonyms(normalizeExerciseText(aRaw))} `;
  const b = ` ${applySynonyms(normalizeExerciseText(bRaw))} `;
  for (const phrase of DISTINGUISHING_PHRASES) {
    const p = ` ${phrase} `;
    if (a.includes(p) !== b.includes(p)) return true;
  }
  return false;
}

export function areEquipmentsCompatible(
  aEq: CanonicalEquipment[],
  bEq: CanonicalEquipment[],
): boolean {
  if (aEq.length === 0 || bEq.length === 0) return true;
  return aEq.some((e) => bEq.includes(e));
}

export function guessMuscleAndEquipment(rawName: string): {
  primaryMuscle: MuscleSlug;
  equipment: EquipmentSlug[];
} {
  const n = normalizeExerciseText(rawName);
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

  const { equipment: ceq } = extractEquipmentTokens(rawName);
  const equipment: EquipmentSlug[] = ceq.map((c) => {
    if (c === 'smith') return 'smith-machine';
    if (c === 'machine') return 'selectorized-machine';
    if (c === 'band') return 'resistance-band';
    if (c === 'weighted') return 'other';
    return c as EquipmentSlug;
  });

  return {
    primaryMuscle,
    equipment: equipment.length > 0 ? equipment : ['other'],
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
    add(canonicalExerciseKey(ex.name), ex);
    for (const alias of ex.aliases) {
      add(canonicalExerciseKey(alias), ex);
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
  const normalizedName = normalizeExerciseText(rawName);
  const { primaryMuscle: guessedMuscle, equipment: guessedEquipment } = guessMuscleAndEquipment(rawName);

  // 1. Saved mappings (import_aliases)
  const savedKey = `${opts.source}:${normalizedName}`;
  const savedId = opts.savedAliases?.get(savedKey);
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

  // 2. Curated seed mapping (exact key lookup, verified against catalog)
  const seedTarget = CURATED_HEVY_SEED_MAP[rawName.trim()];
  if (seedTarget) {
    const ex = opts.catalog.find((c) => c.name.toLowerCase() === seedTarget.toLowerCase()) ?? null;
    if (ex) {
      return {
        rawName,
        normalizedName,
        status: 'auto',
        matchSource: 'curated_seed',
        matchedExercise: ex,
        suggestions: [],
        guessedMuscle: ex.primary_muscle,
        guessedEquipment: ex.equipment,
      };
    }
  }

  if (FORCE_CUSTOM_NORMALIZED.has(normalizedName)) {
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

  // 3. Canonical key match (exact O(1)) + direct alias check
  const key = canonicalExerciseKey(rawName);
  const keyHits = opts.canonicalIndex.get(key) ?? [];
  const safeKeyHit = keyHits.find((ex) => !hasDistinguishingConflict(rawName, ex.name));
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
  const directAliasHit = opts.catalog.find((ex) =>
    ex.aliases.some((a) => normalizeExerciseText(a) === normalizedName),
  );
  if (directAliasHit) {
    return {
      rawName,
      normalizedName,
      status: 'auto',
      matchSource: 'canonical_key',
      matchedExercise: directAliasHit,
      suggestions: [],
      guessedMuscle: directAliasHit.primary_muscle,
      guessedEquipment: directAliasHit.equipment,
    };
  }

  // 4. Guarded fuzzy match (if fuzzball is loaded)
  const { equipment: rawEq } = extractEquipmentTokens(rawName);
  const scored: ExerciseSuggestion[] = [];
  if (opts.fuzzball) {
    for (const ex of opts.catalog) {
      const exEq = extractEquipmentTokens(ex.name).equipment;
      if (!areEquipmentsCompatible(rawEq, exEq)) continue;
      const ratio =
        (opts.fuzzball.token_sort_ratio(normalizedName, normalizeExerciseText(ex.name)) * 0.65 +
          opts.fuzzball.token_set_ratio(normalizedName, normalizeExerciseText(ex.name)) * 0.35) /
        100;
      if (ratio >= 0.7) {
        scored.push({ exercise: ex, score: Number(ratio.toFixed(3)) });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const top = scored[0];
  if (top && top.score >= 0.92 && !hasDistinguishingConflict(rawName, top.exercise.name)) {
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
