#!/usr/bin/env node
/**
 * Repeatable USDA FoodData Central bulk seeder (Foundation + SR Legacy + FNDDS Survey).
 * Expects downloaded zips in /tmp/trackfuel-seeds/fdc/ (downloads them if absent).
 * Outputs:
 *   - static/data/usda-foods-compact.json (client-side offline/local search fallback)
 *   - supabase/seed_foods_manifest.json (summary counts)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FDC_DIR = '/tmp/trackfuel-seeds/fdc';
mkdirSync(FDC_DIR, { recursive: true });
mkdirSync(resolve('static/data'), { recursive: true });

const DATASETS = [
  {
    key: 'usda_foundation',
    zip: 'foundation.zip',
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_foundation_food_json_2026-10-29.zip',
  },
  {
    key: 'usda_sr_legacy',
    zip: 'sr_legacy.zip',
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip',
  },
  {
    key: 'usda_survey',
    zip: 'survey.zip',
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip',
  },
];

for (const ds of DATASETS) {
  const dst = resolve(FDC_DIR, ds.zip);
  if (!existsSync(dst)) {
    console.log(`Downloading ${ds.zip}...`);
    execFileSync('curl', ['-sL', '-o', dst, ds.url], { stdio: 'inherit' });
  }
}

console.log('Extracting & normalizing USDA FoodData Central datasets...');
execFileSync(
  'python3',
  [
    '-c',
    `
import json, os, zipfile

fdc_dir = ${JSON.stringify(FDC_DIR)}
out_json = ${JSON.stringify(resolve('static/data/usda-foods-compact.json'))}
manifest_out = ${JSON.stringify(resolve('supabase/seed_foods_manifest.json'))}

# Nutrient numbers: 208 (or 957/958) Energy kcal, 203 Protein, 205 Carbs, 204 Fat, 291 Fiber, 269 Sugar, 307 Sodium
def extract_nutrients(food):
    kcal = pro = carb = fat = fib = sug = sod = None
    for fn in food.get('foodNutrients') or []:
        n = fn.get('nutrient') or {}
        num = str(n.get('number') or '')
        unit = (n.get('unitName') or '').lower()
        amt = fn.get('amount')
        if amt is None:
            continue
        if num in ('208', '957', '958') and unit == 'kcal' and kcal is None:
            kcal = float(amt)
        elif num == '203' and pro is None:
            pro = float(amt)
        elif num == '205' and carb is None:
            carb = float(amt)
        elif num == '204' and fat is None:
            fat = float(amt)
        elif num == '291' and fib is None:
            fib = float(amt)
        elif num == '269' and sug is None:
            sug = float(amt)
        elif num == '307' and sod is None:
            sod = float(amt)
    pro = round(pro or 0.0, 1)
    carb = round(carb or 0.0, 1)
    fat = round(fat or 0.0, 1)
    if kcal is None:
        kcal = round(pro * 4 + carb * 4 + fat * 9)
    else:
        kcal = round(kcal)
    return kcal, pro, carb, fat, round(fib, 1) if fib is not None else None, round(sug, 1) if sug is not None else None, round(sod) if sod is not None else None

def extract_portions(food):
    out = []
    for p in food.get('foodPortions') or []:
        gw = p.get('gramWeight') or 0
        if not gw or gw <= 0:
            continue
        mu = (p.get('measureUnit') or {}).get('name') or ''
        mod = p.get('modifier') or p.get('portionDescription') or ''
        label = (f"{p.get('amount') or 1} {mu if mu != 'undetermined' else ''} {mod}").strip()
        if not label or label.lower() == 'quantity not specified':
            label = f"{round(gw)} g"
        out.append([label[:40], round(float(gw), 1)])
        if len(out) >= 4:
            break
    return out

files = [
    ('usda_foundation', 'foundation.zip'),
    ('usda_sr_legacy', 'sr_legacy.zip'),
    ('usda_survey', 'survey.zip'),
]

rows = []
counts = {}
seen = set()

for src_name, zname in files:
    zpath = os.path.join(fdc_dir, zname)
    with zipfile.ZipFile(zpath) as z:
        jname = [n for n in z.namelist() if n.endswith('.json')][0]
        data = json.load(z.open(jname))
        items = data[list(data.keys())[0]]
        c = 0
        for f in items:
            desc = (f.get('description') or '').strip()
            if not desc:
                continue
            key = desc.lower()
            if key in seen:
                continue
            seen.add(key)
            kcal, pro, carb, fat, fib, sug, sod = extract_nutrients(f)
            portions = extract_portions(f)
            # Compact tuple: [id, source, name, kcal, p, c, f, portions]
            rows.append([str(f.get('fdcId') or len(rows)), src_name, desc, kcal, pro, carb, fat, portions])
            c += 1
        counts[src_name] = c

with open(out_json, 'w') as fp:
    json.dump(rows, fp, separators=(',', ':'))

with open(manifest_out, 'w') as fp:
    json.dump({'total': len(rows), 'counts': counts}, fp, indent=2)

print('USDA rows:', len(rows), 'Counts:', counts)
`,
  ],
  { stdio: 'inherit' },
);
