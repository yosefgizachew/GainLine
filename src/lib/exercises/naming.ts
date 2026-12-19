import type { EquipmentSlug, ExerciseNameStyle, ExerciseRecord, Laterality } from './types';

export interface ParsedExerciseName {
  movement: string;
  equipment: EquipmentSlug[];
  variant: string;
  laterality: Laterality;
  implied_equipment: boolean;
}

const DISPLAY_EQUIPMENT_LABELS: Record<EquipmentSlug, string> = {
  barbell: 'Barbell',
  'ez-bar': 'EZ Bar',
  'trap-bar': 'Trap Bar',
  dumbbell: 'Dumbbell',
  kettlebell: 'Kettlebell',
  cable: 'Cable',
  'selectorized-machine': 'Machine',
  'plate-loaded-machine': 'Machine',
  'smith-machine': 'Smith Machine',
  'resistance-band': 'Band',
  bodyweight: 'Bodyweight',
  trx: 'TRX',
  'medicine-ball': 'Medicine Ball',
  'exercise-ball': 'Exercise Ball',
  'foam-roll': 'Foam Roll',
  bench: 'Bench',
  'pull-up-bar': 'Pull-up Bar',
  'dip-station': 'Dip Station',
  other: 'Weighted',
};

const CANON_EQ_WORDS = new Set([
  'barbell',
  'dumbbell',
  'cable',
  'machine',
  'smith',
  'kettlebell',
  'band',
  'ezbar',
  'trapbar',
  'bodyweight',
  'weighted',
  'trx',
]);

const IMPLIED_EQUIPMENT_MOVEMENTS = new Set([
  'tricep pushdown',
  'tricep rope pushdown',
  'face pull',
  'cable crossover',
  'low cable crossover',
  'high cable crossover',
  'cable fly crossover',
  'low cable fly crossover',
  'high cable fly crossover',
]);

const IMPLIED_MACHINE_MOVEMENTS = new Set(['leg extension']);

const CURATED_KEY_EQUIVALENCES: Array<[string, string]> = [
  ['incline dumbbell press', 'incline bench press dumbbell'],
  ['overhead press', 'shoulder press barbell'],
  ['standing military press', 'overhead press barbell'],
  ['lat pulldown', 'wide grip lat pulldown'],
  ['flat barbell bench press', 'barbell bench press'],
  ['flat bench press barbell', 'barbell bench press'],
  ['barbell bench press medium grip', 'barbell bench press'],
];

const SYNONYM_REGEXES: Array<[RegExp, string]> = [
  [/\btriceps\b/g, 'tricep'],
  [/\bbiceps\b/g, 'bicep'],
  [/\bpull\s+down\b/g, 'pulldown'],
  [/\bcross\s+overs?\b/g, 'crossover'],
  [/\bcrossovers\b/g, 'crossover'],
  [/\bflyes\b/g, 'fly'],
  [/\bflies\b/g, 'fly'],
  [/\bcurls\b/g, 'curl'],
  [/\braises\b/g, 'raise'],
  [/\brows\b/g, 'row'],
  [/\bextensions\b/g, 'extension'],
  [/\bshrugs\b/g, 'shrug'],
  [/\bpresses\b/g, 'press'],
  [/\bdb\b|\bdumbbells\b/g, 'dumbbell'],
  [/\bbb\b|\bbarbells\b/g, 'barbell'],
  [/\bkb\b|\bkettlebells\b/g, 'kettlebell'],
  [/\be[\s-]*z\s*(?:curl\s*)?bar\b/g, 'ezbar'],
  [/\btrap\s+bar\b/g, 'trapbar'],
  [/\bsmith\s+machine\b/g, 'smith'],
  [/\bsmith\b/g, 'smith'],
  [/\bselectorized\b|\bplate[\s-]+loaded\b|\bleverage\b|\blever\b/g, 'machine'],
  [/\bresistance\s+band\b|\bbands\b|\bbanded\b/g, 'band'],
  [/\bcables\b|\bpulley\b/g, 'cable'],
  [/\bbw\b|\bbody\s+only\b/g, 'bodyweight'],
  [/\biso[\s-]+lateral\b/g, 'isolateral'],
  [/\bpush[\s-]+ups?\b/g, 'push up'],
  [/\bpull[\s-]+ups?\b/g, 'pull up'],
  [/\bchin[\s-]+ups?\b/g, 'chin up'],
  [/\bt[\s-]+bar\b/g, 't bar'],
];

/**
 * Unicode NFKC, de-accent, strip emoji/zero-width, unify dashes/apostrophes, '&' -> 'and', casefold.
 */
export function normalizeName(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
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

function stemWord(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('es') && w.length > 4 && !w.endsWith('ses')) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

function applySynonyms(norm: string): string {
  let out = norm;
  for (const [re, rep] of SYNONYM_REGEXES) {
    out = out.replace(re, rep);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function toTitleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (w === 'jm' || w === 'ez' || w === 'trx' || w === 'v') return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function detectEquipmentsInText(norm: string): EquipmentSlug[] {
  const eq: EquipmentSlug[] = [];
  if (/\bsmith\b/.test(norm)) eq.push('smith-machine');
  if (/\bbarbell\b/.test(norm)) eq.push('barbell');
  if (/\bdumbbell\b/.test(norm)) eq.push('dumbbell');
  if (/\bcable\b/.test(norm)) eq.push('cable');
  if (/\bmachine\b/.test(norm) && !/\bsmith\b/.test(norm)) eq.push('selectorized-machine');
  if (/\bkettlebell\b/.test(norm)) eq.push('kettlebell');
  if (/\bband\b/.test(norm)) eq.push('resistance-band');
  if (/\bezbar\b/.test(norm)) eq.push('ez-bar');
  if (/\btrapbar\b/.test(norm)) eq.push('trap-bar');
  if (/\bbodyweight\b/.test(norm)) eq.push('bodyweight');
  if (/\bweighted\b/.test(norm)) eq.push('other');
  if (/\btrx\b/.test(norm)) eq.push('trx');
  return eq;
}

/**
 * Parses an exercise name into structured movement, equipment[], variant, and laterality.
 */
export function parseExerciseName(raw: string): ParsedExerciseName {
  let working = raw.trim();
  const eqFound: EquipmentSlug[] = [];
  let variant = '';

  const parenMatch = working.match(/\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const insideNorm = applySynonyms(normalizeName(parenMatch[1]));
    for (const eq of detectEquipmentsInText(insideNorm)) {
      if (!eqFound.includes(eq)) eqFound.push(eq);
    }
    working = working.slice(0, parenMatch.index).trim();
  }

  const dashSplit = working.split(/\s+[-–—]\s+/);
  if (dashSplit.length > 1) {
    const tail = dashSplit[dashSplit.length - 1];
    const tailNorm = applySynonyms(normalizeName(tail));
    const tailEq = detectEquipmentsInText(tailNorm);
    const tailWords = tailNorm.split(' ').filter(Boolean);
    if (tailEq.length > 0 && tailWords.every((w) => CANON_EQ_WORDS.has(w))) {
      for (const eq of tailEq) if (!eqFound.includes(eq)) eqFound.push(eq);
      working = dashSplit.slice(0, -1).join(' - ').trim();
    } else if (/grip|rope|attachment|stance/i.test(tail)) {
      variant = toTitleCase(normalizeName(tail));
      working = dashSplit.slice(0, -1).join(' - ').trim();
    }
  }

  const workNorm = applySynonyms(normalizeName(working));
  for (const eq of detectEquipmentsInText(workNorm)) {
    if (!eqFound.includes(eq)) eqFound.push(eq);
  }

  const laterality: Laterality = /\b(one arm|single arm|one leg|single leg|unilateral)\b/.test(workNorm)
    ? 'unilateral'
    : 'bilateral';

  const moveWords = workNorm
    .split(' ')
    .filter(Boolean)
    .filter((w) => !CANON_EQ_WORDS.has(w))
    .map(stemWord);

  const movement = toTitleCase(moveWords.join(' ')) || toTitleCase(workNorm);
  const implied = IMPLIED_EQUIPMENT_MOVEMENTS.has(moveWords.join(' '));

  return {
    movement,
    equipment: eqFound.length > 0 ? eqFound : ['bodyweight'],
    variant,
    laterality,
    implied_equipment: implied,
  };
}

/**
 * Formats an exercise using Style A ("Movement (Equipment)"), B ("Equipment Movement"), or C ("Movement - Equipment").
 */
export function formatExerciseName(
  exercise: Pick<
    ExerciseRecord,
    'name' | 'movement' | 'equipment' | 'variant' | 'implied_equipment' | 'display_name_override'
  >,
  style: ExerciseNameStyle = 'movement_paren',
  userCustomName?: string,
): string {
  if (userCustomName?.trim()) return userCustomName.trim();
  if (exercise.display_name_override) return exercise.display_name_override;

  const movement = exercise.movement || parseExerciseName(exercise.name).movement;
  const primaryEq = exercise.equipment[0];
  const eqLabel = primaryEq ? DISPLAY_EQUIPMENT_LABELS[primaryEq] : '';
  const variant = exercise.variant?.trim();
  const baseWithVariant = variant ? `${movement} - ${variant}` : movement;

  if (!eqLabel || primaryEq === 'bodyweight' || exercise.implied_equipment) {
    return baseWithVariant;
  }

  if (style === 'equipment_first') {
    return `${eqLabel} ${baseWithVariant}`;
  }
  if (style === 'movement_dash') {
    return `${baseWithVariant} - ${eqLabel}`;
  }
  return `${baseWithVariant} (${eqLabel})`;
}

/**
 * Produces an order-insensitive, case-insensitive canonical key for O(1) lookup.
 */
export function canonicalKey(raw: string, impliedEquipment?: EquipmentSlug): string {
  let norm = applySynonyms(normalizeName(raw));
  for (const [from, to] of CURATED_KEY_EQUIVALENCES) {
    if (norm === from) {
      norm = to;
      break;
    }
  }
  // Drop purely cosmetic "flat" on barbell bench press
  norm = norm.replace(/\bflat\b/g, ' ').replace(/\s+/g, ' ').trim();

  const tokens = norm.split(' ').filter(Boolean).map(stemWord);
  const eqTokens: string[] = [];
  const moveTokens: string[] = [];

  for (const t of tokens) {
    if (CANON_EQ_WORDS.has(t)) {
      if (!eqTokens.includes(t)) eqTokens.push(t);
    } else {
      moveTokens.push(t);
    }
  }

  if (eqTokens.length === 0) {
    const moveStr = moveTokens.join(' ');
    if (IMPLIED_EQUIPMENT_MOVEMENTS.has(moveStr)) {
      eqTokens.push('cable');
    } else if (IMPLIED_MACHINE_MOVEMENTS.has(moveStr)) {
      eqTokens.push('machine');
    } else if (impliedEquipment && impliedEquipment !== 'bodyweight') {
      const mapped = DISPLAY_EQUIPMENT_LABELS[impliedEquipment]?.toLowerCase().replace(/\s+/g, '');
      if (mapped) eqTokens.push(mapped);
    }
  }

  eqTokens.sort();
  moveTokens.sort();
  return [...eqTokens, '|', ...moveTokens].join(' ').trim();
}

/**
 * Generates searchable aliases across Styles A/B/C, plurals, punctuation-free, and comma forms.
 */
export function generateAliases(
  exercise: Pick<
    ExerciseRecord,
    'name' | 'movement' | 'equipment' | 'variant' | 'implied_equipment' | 'display_name_override' | 'aliases'
  >,
): string[] {
  const set = new Set<string>(exercise.aliases ?? []);
  set.add(exercise.name);
  if (exercise.display_name_override) set.add(exercise.display_name_override);

  const a = formatExerciseName({ ...exercise, display_name_override: null }, 'movement_paren');
  const b = formatExerciseName({ ...exercise, display_name_override: null }, 'equipment_first');
  const c = formatExerciseName({ ...exercise, display_name_override: null }, 'movement_dash');
  set.add(a);
  set.add(b);
  set.add(c);
  set.add(normalizeName(a));
  set.add(normalizeName(b));

  const movement = exercise.movement || parseExerciseName(exercise.name).movement;
  const primaryEq = exercise.equipment[0];
  const eqLabel = primaryEq ? DISPLAY_EQUIPMENT_LABELS[primaryEq] : '';
  if (eqLabel && primaryEq !== 'bodyweight') {
    set.add(`${movement} ${eqLabel}`);
    set.add(`${eqLabel}, ${movement}`);
  }
  // Simple plural variant
  if (!movement.endsWith('s')) {
    set.add(`${movement}s`);
    if (eqLabel) set.add(`${eqLabel} ${movement}s`);
  }

  return [...set].filter(Boolean);
}
