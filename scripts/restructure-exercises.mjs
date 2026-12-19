import fs from 'node:fs';

const CATALOG_PATH = 'src/lib/exercises/generatedCatalog.json';
const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

const CANON_EQ_WORDS = new Set([
  'barbell', 'dumbbell', 'cable', 'machine', 'smith', 'kettlebell', 'band',
  'ezbar', 'trapbar', 'bodyweight', 'weighted', 'trx',
]);

const IMPLIED_EQUIPMENT_MOVEMENTS = new Set([
  'tricep pushdown', 'tricep rope pushdown', 'face pull', 'cable crossover',
  'low cable crossover', 'high cable crossover', 'cable fly crossover',
  'low cable fly crossover', 'high cable fly crossover',
]);

const SYNONYMS = [
  [/\btriceps\b/g, 'tricep'],
  [/\bbiceps\b/g, 'bicep'],
  [/\bpull\s+down\b/g, 'pulldown'],
  [/\bcross\s+overs?\b/g, 'crossover'],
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

function norm(s) {
  return s
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u2012-\u2015\u2212]/g, '-').replace(/&/g, ' and ')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function stem(w) {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('es') && w.length > 4 && !w.endsWith('ses')) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}
function applySyn(s) {
  let out = s;
  for (const [re, r] of SYNONYMS) out = out.replace(re, r);
  return out.replace(/\s+/g, ' ').trim();
}
function title(s) {
  return s.split(/\s+/).filter(Boolean).map((w) =>
    ['jm', 'ez', 'trx', 'v'].includes(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)
  ).join(' ');
}
function canonKey(raw, eqFallback) {
  let n = applySyn(norm(raw)).replace(/\bflat\b/g, ' ').replace(/\s+/g, ' ').trim();
  const toks = n.split(' ').filter(Boolean).map(stem);
  const eq = [], mv = [];
  for (const t of toks) (CANON_EQ_WORDS.has(t) ? eq : mv).push(t);
  if (eq.length === 0) {
    if (IMPLIED_EQUIPMENT_MOVEMENTS.has(mv.join(' '))) eq.push('cable');
    else if (eqFallback && eqFallback !== 'bodyweight') eq.push(eqFallback.replace(/-machine|-band/, '').replace('-', ''));
  }
  return [...new Set(eq)].sort().concat(['|'], mv.sort()).join(' ').trim();
}
function parse(raw, fallbackEq = []) {
  let w = raw.trim(), variant = '';
  const pm = w.match(/\(([^)]+)\)\s*$/);
  if (pm) w = w.slice(0, pm.index).trim();
  const ds = w.split(/\s+[-–—]\s+/);
  if (ds.length > 1 && /grip|rope|attachment|stance/i.test(ds[ds.length - 1])) {
    variant = title(norm(ds[ds.length - 1]));
    w = ds.slice(0, -1).join(' - ').trim();
  }
  const wn = applySyn(norm(w));
  const laterality = /\b(one arm|single arm|one leg|single leg|unilateral)\b/.test(wn) ? 'unilateral' : 'bilateral';
  const mvWords = wn.split(' ').filter(Boolean).filter((t) => !CANON_EQ_WORDS.has(t)).map(stem);
  const movement = title(mvWords.join(' ')) || title(wn);
  const implied = IMPLIED_EQUIPMENT_MOVEMENTS.has(mvWords.join(' '));
  return { movement, variant, laterality, implied_equipment: implied, equipment: fallbackEq };
}

const reviewEntries = [];
let restructured = 0;

for (const ex of catalog) {
  const p = parse(ex.name, ex.equipment);
  ex.movement = p.movement;
  ex.variant = p.variant;
  ex.laterality = p.laterality;
  ex.implied_equipment = p.implied_equipment;
  ex.canonical_key = canonKey(ex.name, ex.equipment?.[0]);
  if (!ex.aliases.includes(ex.name)) ex.aliases.push(ex.name);
  restructured++;
  if (!ex.movement || ex.movement.split(' ').length > 6 || ex.equipment.length === 0) {
    reviewEntries.push(`- \`${ex.slug}\` ("${ex.name}") → movement="${ex.movement}", eq=${JSON.stringify(ex.equipment)}`);
  }
}

// Seed overrides for the 40 user exercises + common additions
const USER_40 = [
  ['Lateral Raise (Cable)', 'shoulders', 'side_delt', ['cable'], 'isolation', 'push', null],
  ['Iso-Lateral Low Row', 'back', 'lats', ['plate-loaded-machine'], 'compound', 'pull', null],
  ['Preacher Curl (Barbell)', 'biceps', 'general', ['barbell'], 'isolation', 'pull', 'Preacher Curl'],
  ['Rear Delt Reverse Fly (Machine)', 'shoulders', 'rear_delt', ['selectorized-machine'], 'isolation', 'pull', 'Reverse Machine Flyes'],
  ['Behind the Back Curl (Cable)', 'biceps', 'general', ['cable'], 'isolation', 'pull', null],
  ['Hammer Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', 'Hammer Curls'],
  ['Shrug (Barbell)', 'back', 'traps', ['barbell'], 'isolation', 'pull', 'Barbell Shrug'],
  ['Triceps Pushdown', 'triceps', 'lateral_head', ['cable'], 'isolation', 'push', 'Triceps Pushdown'],
  ['Low Cable Fly Crossovers', 'chest', 'upper_chest', ['cable'], 'isolation', 'push', 'Low Cable Crossover'],
  ['Lying Neck Curls (Weighted)', 'neck', 'general', ['other'], 'isolation', 'pull', null],
  ['Lying Neck Extension (Weighted)', 'neck', 'general', ['other'], 'isolation', 'pull', null],
  ['JM Press (Barbell)', 'triceps', 'long_head_triceps', ['barbell'], 'compound', 'push', 'JM Press'],
  ['Overhead Triceps Extension (Cable)', 'triceps', 'long_head_triceps', ['cable'], 'isolation', 'push', 'Cable Rope Overhead Triceps Extension'],
  ['Iso-Lateral Row (Machine)', 'back', 'upper_back', ['plate-loaded-machine'], 'compound', 'pull', null],
  ['Iso-Lateral Chest Press (Machine)', 'chest', 'mid_chest', ['plate-loaded-machine'], 'compound', 'push', null],
  ['Incline Bench Press (Dumbbell)', 'chest', 'upper_chest', ['dumbbell'], 'compound', 'push', 'Incline Dumbbell Press'],
  ['Lat Pulldown (Cable)', 'back', 'lats', ['cable'], 'compound', 'pull', 'Wide-Grip Lat Pulldown'],
  ['Seated Cable Row - Bar Wide Grip', 'back', 'upper_back', ['cable'], 'compound', 'pull', null],
  ['Incline Bench Press (Smith Machine)', 'chest', 'upper_chest', ['smith-machine'], 'compound', 'push', 'Smith Machine Incline Bench Press'],
  ['Triceps Extension (Cable)', 'triceps', 'general', ['cable'], 'isolation', 'push', null],
  ['Chest Press (Machine)', 'chest', 'mid_chest', ['selectorized-machine'], 'compound', 'push', null],
  ['Chest Fly (Machine)', 'chest', 'mid_chest', ['selectorized-machine'], 'isolation', 'push', null],
  ['Leg Extension (Machine)', 'quads', 'general', ['selectorized-machine'], 'isolation', 'legs', 'Leg Extensions'],
  ['Seated Leg Curl (Machine)', 'hamstrings', 'general', ['selectorized-machine'], 'isolation', 'legs', 'Seated Leg Curl'],
  ['Seated Cable Row - V Grip (Cable)', 'back', 'lats', ['cable'], 'compound', 'pull', null],
  ['Romanian Deadlift (Barbell)', 'hamstrings', 'general', ['barbell'], 'compound', 'legs', 'Romanian Deadlift'],
  ['Cable Fly Crossovers', 'chest', 'mid_chest', ['cable'], 'isolation', 'push', 'Cable Crossover'],
  ['Seated Overhead Press (Dumbbell)', 'shoulders', 'front_delt', ['dumbbell'], 'compound', 'push', 'Seated Dumbbell Press'],
  ['Chest Supported Y Raise (Dumbbell)', 'shoulders', 'rear_delt', ['dumbbell'], 'isolation', 'pull', null],
  ['Hip Adduction (Machine)', 'adductors', 'general', ['selectorized-machine'], 'isolation', 'legs', null],
  ['Bent Over Row (Smith Machine)', 'back', 'upper_back', ['smith-machine'], 'compound', 'pull', 'Smith Machine Bent Over Row'],
  ['Leg Press (Machine)', 'quads', 'general', ['selectorized-machine'], 'compound', 'legs', 'Leg Press'],
  ['Triceps Kickback (Cable)', 'triceps', 'lateral_head', ['cable'], 'isolation', 'push', null],
  ['Squat (Smith Machine)', 'quads', 'general', ['smith-machine'], 'compound', 'legs', 'Smith Machine Squat'],
  ['Hip Abduction (Machine)', 'abductors', 'general', ['selectorized-machine'], 'isolation', 'legs', 'Thigh Abductor'],
  ['Standing Calf Raise (Smith)', 'calves', 'general', ['smith-machine'], 'isolation', 'legs', 'Smith Machine Calf Raise'],
  ['Straight Arm Lat Pulldown (Cable)', 'back', 'lats', ['cable'], 'isolation', 'pull', 'Straight-Arm Pulldown'],
  ['Standing Calf Raise (Barbell)', 'calves', 'general', ['barbell'], 'isolation', 'legs', 'Standing Barbell Calf Raise'],
  ['Landmine Row', 'back', 'lats', ['barbell'], 'compound', 'pull', null],
  ['Preacher Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', null],
];

const COMMON_ADDITIONS = [
  ['Bench Press (Barbell)', 'chest', 'mid_chest', ['barbell'], 'compound', 'push', 'Barbell Bench Press - Medium Grip'],
  ['Incline Bench Press (Barbell)', 'chest', 'upper_chest', ['barbell'], 'compound', 'push', 'Barbell Incline Bench Press - Medium Grip'],
  ['Decline Bench Press (Barbell)', 'chest', 'lower_chest', ['barbell'], 'compound', 'push', 'Decline Barbell Bench Press'],
  ['Bench Press (Dumbbell)', 'chest', 'mid_chest', ['dumbbell'], 'compound', 'push', 'Dumbbell Bench Press'],
  ['Decline Bench Press (Dumbbell)', 'chest', 'lower_chest', ['dumbbell'], 'compound', 'push', 'Decline Dumbbell Bench Press'],
  ['Bench Press (Smith Machine)', 'chest', 'mid_chest', ['smith-machine'], 'compound', 'push', 'Smith Machine Bench Press'],
  ['Incline Chest Press (Machine)', 'chest', 'upper_chest', ['selectorized-machine'], 'compound', 'push', null],
  ['Chest Fly (Dumbbell)', 'chest', 'mid_chest', ['dumbbell'], 'isolation', 'push', 'Dumbbell Flyes'],
  ['Incline Chest Fly (Dumbbell)', 'chest', 'upper_chest', ['dumbbell'], 'isolation', 'push', 'Incline Dumbbell Flyes'],
  ['High Cable Fly Crossovers', 'chest', 'lower_chest', ['cable'], 'isolation', 'push', null],
  ['Push Up', 'chest', 'mid_chest', ['bodyweight'], 'compound', 'push', 'Pushups'],
  ['Chest Dip', 'chest', 'lower_chest', ['bodyweight'], 'compound', 'push', 'Dips - Chest Version'],
  ['Pull Up', 'back', 'lats', ['bodyweight'], 'compound', 'pull', 'Pullups'],
  ['Chin Up', 'back', 'lats', ['bodyweight'], 'compound', 'pull', 'Chin-Up'],
  ['Lat Pulldown - Close Grip (Cable)', 'back', 'lats', ['cable'], 'compound', 'pull', 'Close-Grip Front Lat Pulldown'],
  ['Bent Over Row (Barbell)', 'back', 'upper_back', ['barbell'], 'compound', 'pull', 'Bent Over Barbell Row'],
  ['Bent Over Row (Dumbbell)', 'back', 'upper_back', ['dumbbell'], 'compound', 'pull', 'Bent Over Two-Dumbbell Row'],
  ['T Bar Row', 'back', 'upper_back', ['barbell'], 'compound', 'pull', 'T-Bar Row with Handle'],
  ['Chest Supported Row (Machine)', 'back', 'upper_back', ['selectorized-machine'], 'compound', 'pull', null],
  ['Chest Supported Incline Row (Dumbbell)', 'back', 'upper_back', ['dumbbell'], 'compound', 'pull', null],
  ['Dumbbell Row', 'back', 'lats', ['dumbbell'], 'compound', 'pull', 'One-Arm Dumbbell Row'],
  ['Deadlift (Barbell)', 'back', 'lower_back', ['barbell'], 'compound', 'pull', 'Barbell Deadlift'],
  ['Rack Pull (Barbell)', 'back', 'lower_back', ['barbell'], 'compound', 'pull', 'Rack Pulls'],
  ['Back Extension', 'back', 'lower_back', ['bodyweight'], 'isolation', 'pull', 'Hyperextensions (Back Extensions)'],
  ['Shrug (Dumbbell)', 'back', 'traps', ['dumbbell'], 'isolation', 'pull', 'Dumbbell Shrug'],
  ['Overhead Press (Barbell)', 'shoulders', 'front_delt', ['barbell'], 'compound', 'push', 'Standing Military Press'],
  ['Shoulder Press (Machine)', 'shoulders', 'front_delt', ['selectorized-machine'], 'compound', 'push', 'Machine Shoulder (Military) Press'],
  ['Shoulder Press (Dumbbell)', 'shoulders', 'front_delt', ['dumbbell'], 'compound', 'push', 'Dumbbell Shoulder Press'],
  ['Arnold Press (Dumbbell)', 'shoulders', 'front_delt', ['dumbbell'], 'compound', 'push', 'Arnold Dumbbell Press'],
  ['Lateral Raise (Dumbbell)', 'shoulders', 'side_delt', ['dumbbell'], 'isolation', 'push', 'Side Lateral Raise'],
  ['Lateral Raise (Machine)', 'shoulders', 'side_delt', ['selectorized-machine'], 'isolation', 'push', null],
  ['Front Raise (Dumbbell)', 'shoulders', 'front_delt', ['dumbbell'], 'isolation', 'push', 'Front Dumbbell Raise'],
  ['Rear Delt Reverse Fly (Dumbbell)', 'shoulders', 'rear_delt', ['dumbbell'], 'isolation', 'pull', 'Bent Over Dumbbell Rear Delt Raise With Head On Bench'],
  ['Rear Delt Reverse Fly (Cable)', 'shoulders', 'rear_delt', ['cable'], 'isolation', 'pull', null],
  ['Face Pull', 'shoulders', 'rear_delt', ['cable'], 'isolation', 'pull', 'Face Pull'],
  ['Upright Row (Barbell)', 'shoulders', 'side_delt', ['barbell'], 'compound', 'pull', 'Upright Barbell Row'],
  ['Bicep Curl (Barbell)', 'biceps', 'general', ['barbell'], 'isolation', 'pull', 'Barbell Curl'],
  ['Bicep Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', 'Dumbbell Bicep Curl'],
  ['Bicep Curl (Cable)', 'biceps', 'general', ['cable'], 'isolation', 'pull', 'Standing Biceps Cable Curl'],
  ['Incline Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', 'Incline Dumbbell Curl'],
  ['Hammer Curl (Cable)', 'biceps', 'general', ['cable'], 'isolation', 'pull', 'Cable Hammer Curls - Rope Attachment'],
  ['Preacher Curl (Machine)', 'biceps', 'general', ['selectorized-machine'], 'isolation', 'pull', 'Machine Preacher Curls'],
  ['Concentration Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', 'Concentration Curls'],
  ['Spider Curl (Dumbbell)', 'biceps', 'general', ['dumbbell'], 'isolation', 'pull', 'Spider Curl'],
  ['Triceps Rope Pushdown', 'triceps', 'lateral_head', ['cable'], 'isolation', 'push', 'Triceps Pushdown - Rope Attachment'],
  ['Overhead Triceps Extension (Dumbbell)', 'triceps', 'long_head_triceps', ['dumbbell'], 'isolation', 'push', 'Standing Dumbbell Triceps Extension'],
  ['Skullcrusher (Barbell)', 'triceps', 'long_head_triceps', ['barbell'], 'isolation', 'push', 'Lying Triceps Press'],
  ['Skullcrusher (Dumbbell)', 'triceps', 'long_head_triceps', ['dumbbell'], 'isolation', 'push', 'Decline Dumbbell Triceps Extension'],
  ['Close Grip Bench Press (Barbell)', 'triceps', 'general', ['barbell'], 'compound', 'push', 'Close-Grip Barbell Bench Press'],
  ['Triceps Dip', 'triceps', 'general', ['bodyweight'], 'compound', 'push', 'Dips - Triceps Version'],
  ['Triceps Kickback (Dumbbell)', 'triceps', 'lateral_head', ['dumbbell'], 'isolation', 'push', 'Tricep Dumbbell Kickback'],
  ['Triceps Extension (Machine)', 'triceps', 'general', ['selectorized-machine'], 'isolation', 'push', null],
  ['Squat (Barbell)', 'quads', 'general', ['barbell'], 'compound', 'legs', 'Barbell Full Squat'],
  ['Front Squat (Barbell)', 'quads', 'general', ['barbell'], 'compound', 'legs', 'Front Barbell Squat'],
  ['Hack Squat (Machine)', 'quads', 'general', ['plate-loaded-machine'], 'compound', 'legs', 'Hack Squat'],
  ['Lying Leg Curl (Machine)', 'hamstrings', 'general', ['selectorized-machine'], 'isolation', 'legs', 'Lying Leg Curls'],
  ['Romanian Deadlift (Dumbbell)', 'hamstrings', 'general', ['dumbbell'], 'compound', 'legs', 'Stiff-Legged Dumbbell Deadlift'],
  ['Bulgarian Split Squat', 'quads', 'general', ['dumbbell'], 'compound', 'legs', 'Single Leg Squat'],
  ['Lunge (Dumbbell)', 'quads', 'general', ['dumbbell'], 'compound', 'legs', 'Dumbbell Lunges'],
  ['Walking Lunge (Dumbbell)', 'quads', 'general', ['dumbbell'], 'compound', 'legs', 'Dumbbell Walking Lunge'],
  ['Goblet Squat (Kettlebell)', 'quads', 'general', ['kettlebell'], 'compound', 'legs', 'Goblet Squat'],
  ['Hip Thrust (Barbell)', 'glutes', 'general', ['barbell'], 'compound', 'legs', 'Barbell Hip Thrust'],
  ['Glute Bridge', 'glutes', 'general', ['bodyweight'], 'compound', 'legs', 'Barbell Glute Bridge'],
  ['Standing Calf Raise (Machine)', 'calves', 'general', ['selectorized-machine'], 'isolation', 'legs', 'Standing Calf Raises'],
  ['Seated Calf Raise (Machine)', 'calves', 'general', ['plate-loaded-machine'], 'isolation', 'legs', 'Seated Calf Raise'],
  ['Cable Crunch', 'abs', 'abs', ['cable'], 'isolation', 'pull', 'Cable Crunch'],
  ['Crunch (Machine)', 'abs', 'abs', ['selectorized-machine'], 'isolation', 'pull', 'Ab Crunch Machine'],
  ['Hanging Leg Raise', 'abs', 'abs', ['pull-up-bar'], 'isolation', 'pull', 'Hanging Leg Raise'],
  ['Plank', 'abs', 'abs', ['bodyweight'], 'isolation', 'legs', 'Plank'],
  ['Ab Wheel', 'abs', 'abs', ['other'], 'isolation', 'pull', 'Ab Roller'],
  ['Kettlebell Swing', 'glutes', 'general', ['kettlebell'], 'compound', 'legs', 'One-Arm Kettlebell Swings'],
  ['Turkish Get Up (Kettlebell)', 'shoulders', 'general', ['kettlebell'], 'compound', 'push', null],
  ['Pull Apart (Band)', 'shoulders', 'rear_delt', ['resistance-band'], 'isolation', 'pull', 'Band Pull Apart'],
  ['Row (Band)', 'back', 'upper_back', ['resistance-band'], 'compound', 'pull', null],
  ['Face Pull (Band)', 'shoulders', 'rear_delt', ['resistance-band'], 'isolation', 'pull', null],
];

const byNameLower = new Map(catalog.map((e) => [e.name.toLowerCase(), e]));
const byKey = new Map();
for (const e of catalog) {
  if (!byKey.has(e.canonical_key)) byKey.set(e.canonical_key, e);
}

let renamed = 0;
let created = 0;

function ensureCurated(row, isExactOverride) {
  const [dispName, muscle, region, eq, mechanic, force, matchName] = row;
  const key = canonKey(dispName, eq[0]);
  let existing =
    (matchName ? byNameLower.get(matchName.toLowerCase()) : null) ??
    byNameLower.get(dispName.toLowerCase()) ??
    byKey.get(key);

  if (existing) {
    if (!existing.aliases.includes(dispName)) existing.aliases.push(dispName);
    if (!existing.aliases.includes(existing.name)) existing.aliases.push(existing.name);
    if (isExactOverride || dispName === 'Bench Press (Barbell)') {
      existing.display_name_override = dispName;
      renamed++;
    }
    existing.is_featured = true;
    return;
  }

  const slug = dispName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const p = parse(dispName, eq);
  const entry = {
    id: slug,
    slug,
    name: dispName,
    movement: p.movement,
    variant: p.variant,
    laterality: p.laterality,
    implied_equipment: p.implied_equipment,
    display_name_override: isExactOverride ? dispName : null,
    canonical_key: key,
    primary_muscle: muscle,
    secondary_muscles: [],
    region_emphasis: region,
    equipment: eq,
    mechanic,
    force,
    level: 'intermediate',
    instructions: [`Perform ${dispName} with controlled tempo and full range of motion.`],
    cues: ['Brace core', 'Control the eccentric'],
    common_mistakes: ['Using momentum instead of target muscle tension'],
    aliases: [dispName],
    popularity_rank: isExactOverride ? 5 : 15,
    is_featured: true,
    approximate_demo: false,
    source: 'curated',
    user_id: null,
    media: [],
  };
  catalog.push(entry);
  byNameLower.set(dispName.toLowerCase(), entry);
  byKey.set(key, entry);
  created++;
}

for (const row of USER_40) ensureCurated(row, true);
for (const row of COMMON_ADDITIONS) ensureCurated(row, false);

fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog));
fs.writeFileSync(
  'NAMING_REVIEW.md',
  [
    '# Exercise Naming Review',
    '',
    `- Total exercises restructured: **${restructured}**`,
    `- Curated overrides applied (User 40): **${renamed}**`,
    `- New curated entries added: **${created}**`,
    `- Total catalog size: **${catalog.length}**`,
    `- Ambiguous/long names flagged for review: **${reviewEntries.length}**`,
    '',
    ...reviewEntries.slice(0, 60),
  ].join('\n') + '\n',
);
console.log({ restructured, renamed, created, total: catalog.length, flagged: reviewEntries.length });
