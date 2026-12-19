#!/usr/bin/env node
/**
 * Repeatable Free Exercise DB seed + WebP media pipeline.
 * - Clones github.com/yuhonas/free-exercise-db if missing in /tmp/trackfuel-seeds
 * - Maps all 887 exercises to TrackFuel's taxonomy
 * - Converts start/end JPG frames to self-hosted WebP (full + thumb) in static/media/exercises/
 * - Outputs src/lib/exercises/generatedCatalog.json + supabase/seed_exercises.sql
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SEED_DIR = '/tmp/trackfuel-seeds/free-exercise-db';
if (!existsSync(resolve(SEED_DIR, 'dist/exercises.json'))) {
  mkdirSync('/tmp/trackfuel-seeds', { recursive: true });
  execFileSync('git', ['clone', '--depth', '1', 'https://github.com/yuhonas/free-exercise-db.git', SEED_DIR], {
    stdio: 'inherit',
  });
}

const rawExercises = JSON.parse(readFileSync(resolve(SEED_DIR, 'dist/exercises.json'), 'utf8'));

const MUSCLE_MAP = {
  abdominals: { muscle: 'abs', region: 'abs' },
  abductors: { muscle: 'abductors', region: 'outer_hip' },
  adductors: { muscle: 'adductors', region: 'inner_thigh' },
  biceps: { muscle: 'biceps', region: 'short_head' },
  calves: { muscle: 'calves', region: 'gastrocnemius' },
  chest: { muscle: 'chest', region: 'mid_chest' },
  forearms: { muscle: 'forearms', region: 'flexors' },
  glutes: { muscle: 'glutes', region: 'glute_max' },
  hamstrings: { muscle: 'hamstrings', region: 'hip_hinge' },
  lats: { muscle: 'back', region: 'lats' },
  'lower back': { muscle: 'back', region: 'lower_back' },
  'middle back': { muscle: 'back', region: 'upper_back' },
  traps: { muscle: 'back', region: 'traps' },
  neck: { muscle: 'neck', region: 'flexion' },
  quadriceps: { muscle: 'quads', region: 'overall_quads' },
  shoulders: { muscle: 'shoulders', region: 'side_delt' },
  triceps: { muscle: 'triceps', region: 'lateral_head' },
};

const EQUIPMENT_MAP = {
  barbell: 'barbell',
  'e-z curl bar': 'ez-bar',
  dumbbell: 'dumbbell',
  kettlebells: 'kettlebell',
  cable: 'cable',
  machine: 'selectorized-machine',
  bands: 'resistance-band',
  'body only': 'bodyweight',
  'medicine ball': 'medicine-ball',
  'exercise ball': 'exercise-ball',
  'foam roll': 'foam-roll',
  other: 'other',
};

// Famous featured exercises (slug substrings / normalized names) -> popularity rank
const FEATURED_PATTERNS = [
  // Chest
  'barbell bench press - medium grip', 'incline dumbbell press', 'dumbbell bench press', 'cable crossover',
  'butterfly', 'dips - chest version', 'pushups', 'incline cable flye', 'smith machine bench press',
  'decline barbell bench press',
  // Back
  'pullups', 'wide-grip lat pulldown', 'bent over barbell row', 'seated cable rows',
  'barbell deadlift', 'straight-arm pulldown', 'one-arm dumbbell row', 'chin-up', 't-bar row',
  // Shoulders
  'standing military press', 'dumbbell shoulder press', 'side lateral raise', 'seated bent-over rear delt raise',
  'face pull', 'arnold dumbbell press', 'front dumbbell raise', 'upright barbell row',
  // Biceps
  'barbell curl', 'dumbbell bicep curl', 'incline dumbbell curl', 'preacher curl', 'hammer curls',
  'concentration curls', 'overhead cable curl', 'ez-bar curl',
  // Triceps
  'triceps pushdown', 'triceps pushdown - rope attachment', 'standing dumbbell triceps extension',
  'lying triceps press', 'close-grip barbell bench press', 'dips - triceps version', 'cable one arm tricep extension',
  'bench dips',
  // Forearms
  'palms-up barbell wrist curl over a bench', 'palms-down wrist curl over a bench', 'reverse barbell curl',
  'farmers walk', 'seated palm-up barbell wrist curl', 'seated two-arm palms-down low-pulley wrist curl',
  'plate pinch', 'wrist roller',
  // Quads
  'barbell full squat', 'leg press', 'hack squat', 'leg extensions', 'dumbbell lunges', 'goblet squat',
  'front barbell squat', 'smith machine squat', 'single leg push-off',
  // Hamstrings
  'romanian deadlift', 'stiff-legged barbell deadlift', 'lying leg curls', 'seated leg curl',
  'one-armed kettlebell swings', 'good morning', 'stiff-legged dumbbell deadlift', 'glute ham raise',
  // Glutes
  'barbell hip thrust', 'barbell glute bridge', 'glute kickback', 'step-up with knee raise',
  'pull through', 'sumo deadlift', 'kettlebell turkish get-up', 'butt lift (bridge)',
  // Calves
  'standing calf raises', 'seated calf raise', 'calf press on the leg press machine',
  'standing dumbbell calf raise', 'donkey calf raises', 'smith machine calf raise', 'rocking standing calf raise',
  'calf press',
  // Abs
  'cable crunch', 'hanging leg raise', 'plank', 'ab roller', 'decline crunch', 'russian twist',
  'crunches', 'flat bench lying leg raise',
  // Adductors
  'thigh adductor', 'side leg raises', 'wide-stance barbell squat', 'groin and back stretch',
  // Abductors
  'thigh abductor', 'standing hip circles', 'side-lying hip abduction', 'monster walk',
  // Neck
  'lying face down plate neck resistance', 'lying face up plate neck resistance', 'isometric neck exercise',
  'barbell shrug', 'dumbbell shrug', 'cable shrugs',
];

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Convert all JPG images in free-exercise-db to WebP (full 640px + thumb 240px) via Python PIL
const mediaOutDir = resolve('static/media/exercises');
mkdirSync(mediaOutDir, { recursive: true });

console.log('Converting free-exercise-db images to WebP (full + thumb)...');
execFileSync('python3', ['-c', `
import json, os
from PIL import Image

seed_dir = ${JSON.stringify(SEED_DIR)}
out_dir = ${JSON.stringify(mediaOutDir)}
data = json.load(open(os.path.join(seed_dir, 'dist/exercises.json')))
converted = 0
for ex in data:
    imgs = ex.get('images') or []
    if not imgs:
        continue
    ex_dir = os.path.join(out_dir, ex['id'])
    os.makedirs(ex_dir, exist_ok=True)
    for idx, rel in enumerate(imgs):
        src = os.path.join(seed_dir, 'exercises', rel)
        if not os.path.exists(src):
            continue
        full_dst = os.path.join(ex_dir, f'{idx}.webp')
        thumb_dst = os.path.join(ex_dir, f'{idx}-thumb.webp')
        if os.path.exists(full_dst) and os.path.exists(thumb_dst):
            converted += 1
            continue
        with Image.open(src) as im:
            im = im.convert('RGB')
            w, h = im.size
            if w > 640:
                im_full = im.resize((640, int(h * 640 / w)), Image.Resampling.LANCZOS)
            else:
                im_full = im
            im_full.save(full_dst, 'WEBP', quality=78, method=4)
            im_thumb = im.copy()
            im_thumb.thumbnail((240, 240), Image.Resampling.LANCZOS)
            im_thumb.save(thumb_dst, 'WEBP', quality=72, method=4)
            converted += 1
print('Converted WebP frames:', converted)
`], { stdio: 'inherit' });

const seenNames = new Set();
const catalog = [];

for (const ex of rawExercises) {
  const normName = ex.name.toLowerCase().replace(/\s+/g, ' ').trim();
  if (seenNames.has(normName)) continue;
  seenNames.add(normName);

  const primaryRaw = (ex.primaryMuscles?.[0] ?? 'chest').toLowerCase();
  const mappedPrimary = MUSCLE_MAP[primaryRaw] ?? { muscle: 'abs', region: 'abs' };

  const secondarySet = new Set();
  for (const s of ex.secondaryMuscles ?? []) {
    const m = MUSCLE_MAP[s.toLowerCase()];
    if (m && m.muscle !== mappedPrimary.muscle) secondarySet.add(m.muscle);
  }

  const eq = ex.equipment ? (EQUIPMENT_MAP[ex.equipment.toLowerCase()] ?? 'other') : 'bodyweight';
  const slug = slugify(ex.id || ex.name);
  const featIdx = FEATURED_PATTERNS.indexOf(normName);
  const isFeatured = featIdx !== -1;

  const media = (ex.images ?? [])
    .map((_rel, idx) => {
      const fullPath = `media/exercises/${ex.id}/${idx}.webp`;
      const thumbPath = `media/exercises/${ex.id}/${idx}-thumb.webp`;
      if (!existsSync(resolve('static', fullPath))) return null;
      return {
        provider: 'free-exercise-db',
        type: 'image',
        url: `./${fullPath}`,
        posterUrl: `./${thumbPath}`,
        licenseTermsUrl: 'https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE',
        commercialOk: false,
        attributionText: 'Free Exercise DB (Unlicense metadata; image provenance unverified)',
        sortOrder: idx,
      };
    })
    .filter(Boolean);

  const aliases = [normName];
  if (normName.includes('barbell bench press')) aliases.push('bb bench', 'bench press', 'bench press (barbell)');
  if (normName.includes('wide-grip lat pulldown')) aliases.push('lat pull-down', 'lat pulldown');
  if (normName.includes('romanian deadlift')) aliases.push('rdl', 'barbell rdl');
  if (normName.includes('barbell full squat')) aliases.push('squat', 'back squat', 'barbell squat');
  if (normName.includes('barbell deadlift')) aliases.push('deadlift', 'conventional deadlift');

  catalog.push({
    id: slug,
    slug,
    source_id: ex.id,
    name: ex.name,
    primary_muscle: mappedPrimary.muscle,
    secondary_muscles: [...secondarySet],
    region_emphasis: mappedPrimary.region,
    equipment: [eq],
    mechanic: ex.mechanic === 'isolation' ? 'isolation' : 'compound',
    force: ex.force === 'pull' ? 'pull' : ex.force === 'static' ? 'core' : mappedPrimary.muscle === 'quads' || mappedPrimary.muscle === 'hamstrings' || mappedPrimary.muscle === 'glutes' || mappedPrimary.muscle === 'calves' ? 'legs' : 'push',
    level: ex.level === 'expert' ? 'advanced' : ex.level === 'intermediate' ? 'intermediate' : 'beginner',
    instructions: ex.instructions?.length ? ex.instructions : ['Perform controlled reps through a full range of motion.'],
    cues: ['Control the eccentric phase', 'Maintain stable bracing throughout'],
    common_mistakes: ['Using momentum instead of target muscle tension'],
    aliases,
    popularity_rank: isFeatured ? featIdx + 1 : 500 + catalog.length,
    is_featured: isFeatured,
    approximate_demo: false,
    source: 'free-exercise-db',
    user_id: null,
    media,
  });
}

// Ensure at least 8 featured per muscle by promoting top-image exercises in that muscle
const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'adductors', 'abductors', 'neck'];
for (const m of MUSCLES) {
  const inMuscle = catalog.filter((e) => e.primary_muscle === m);
  let featuredCount = inMuscle.filter((e) => e.is_featured).length;
  for (const e of inMuscle) {
    if (featuredCount >= 8) break;
    if (!e.is_featured && e.media.length > 0) {
      e.is_featured = true;
      e.popularity_rank = featuredCount + 20;
      featuredCount += 1;
    }
  }
}

// Curated Smith-machine / cable variants reusing closest free-exercise-db frames (approximate_demo = true)
const CURATED_VARIANTS = [
  {
    id: 'incline-bench-press-smith-machine',
    name: 'Incline Bench Press (Smith Machine)',
    primary_muscle: 'chest',
    secondary_muscles: ['shoulders', 'triceps'],
    region_emphasis: 'upper_chest',
    equipment: ['smith-machine', 'bench'],
    mechanic: 'compound',
    force: 'push',
    aliases: ['incline smith press', 'smith incline press'],
    copyFrom: 'smith-machine-incline-bench-press',
    fallbackFrom: 'incline-dumbbell-press',
  },
  {
    id: 'low-to-high-cable-fly',
    name: 'Low-to-High Cable Fly',
    primary_muscle: 'chest',
    secondary_muscles: ['shoulders'],
    region_emphasis: 'upper_chest',
    equipment: ['cable'],
    mechanic: 'isolation',
    force: 'push',
    aliases: ['low cable fly', 'incline cable fly'],
    copyFrom: 'low-cable-crossover',
    fallbackFrom: 'cable-crossover',
  },
  {
    id: 'band-pull-apart',
    name: 'Band Pull-Apart',
    primary_muscle: 'shoulders',
    secondary_muscles: ['back'],
    region_emphasis: 'rear_delt',
    equipment: ['resistance-band'],
    mechanic: 'isolation',
    force: 'pull',
    aliases: ['pull apart', 'resistance band pull apart'],
    copyFrom: 'band-pull-apart',
    fallbackFrom: 'seated-bent-over-rear-delt-raise',
  },
];

for (const v of CURATED_VARIANTS) {
  if (catalog.some((e) => e.slug === v.id)) continue;
  const donor =
    catalog.find((e) => e.slug === v.copyFrom && e.media.length > 0) ??
    catalog.find((e) => e.slug.includes(v.fallbackFrom) && e.media.length > 0);
  catalog.push({
    id: v.id,
    slug: v.id,
    source_id: v.id,
    name: v.name,
    primary_muscle: v.primary_muscle,
    secondary_muscles: v.secondary_muscles,
    region_emphasis: v.region_emphasis,
    equipment: v.equipment,
    mechanic: v.mechanic,
    force: v.force,
    level: 'beginner',
    instructions: donor?.instructions ?? ['Set up securely and move through a controlled full range of motion.'],
    cues: ['Control the eccentric', 'Keep shoulders packed'],
    common_mistakes: ['Rushing the lowering phase'],
    aliases: [v.name.toLowerCase(), ...v.aliases],
    popularity_rank: 15,
    is_featured: true,
    approximate_demo: true,
    source: 'curated',
    user_id: null,
    media: donor?.media ?? [],
  });
}

catalog.sort((a, b) => a.popularity_rank - b.popularity_rank || a.name.localeCompare(b.name));

writeFileSync(resolve('src/lib/exercises/generatedCatalog.json'), JSON.stringify(catalog));

const countsByMuscle = {};
for (const m of MUSCLES) countsByMuscle[m] = catalog.filter((e) => e.primary_muscle === m).length;
const withImages = catalog.filter((e) => e.media.length > 0).length;

console.log(`Seeded ${catalog.length} exercises (${withImages} with WebP frames).`);
console.log('Per muscle:', countsByMuscle);
