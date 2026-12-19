import { describe, expect, it } from 'vitest';
import {
  detectColumnMapping,
  exportNutritionCsv,
  parseCsv,
  previewLiftingImport,
  previewNutritionImport,
  previewWeightImport,
} from './index';

describe('CSV parser & exporter', () => {
  it('parses quoted fields with commas and exports round-trip CSV', () => {
    const csv = 'date,meal,name,kcal,protein,carbs,fat\n2026-12-18,lunch,"Chicken, rice & greens",620,45,60,18\n';
    const parsed = parseCsv(csv);
    expect(parsed.headers).toHaveLength(7);
    expect(parsed.rows[0][2]).toBe('Chicken, rice & greens');

    const exported = exportNutritionCsv([
      {
        id: '1',
        user_id: 'u1',
        date: '2026-12-18',
        meal_slot: 'lunch',
        name: 'Chicken, rice & greens',
        kcal: 620,
        protein_g: 45,
        carbs_g: 60,
        fat_g: 18,
        servings: 1,
        updated_at: '2026-12-18T12:00:00Z',
        deleted_at: null,
        source_food_id: null,
      },
    ]);
    expect(exported).toContain('"Chicken, rice & greens"');
  });
});

describe('Nutrition & Weight CSV importers', () => {
  it('imports nutrition rows, skips duplicates, and reports malformed rows', () => {
    const sample = [
      'Date,Meal,Food,Calories,Protein,Carbs,Fat',
      '2026-12-18,Breakfast,Oats & Whey,420,35,48,9',
      'bad-date,Lunch,,abc,10,10,10',
      '2026-12-18,Breakfast,Oats & Whey,420,35,48,9',
    ].join('\n');

    const { headers } = parseCsv(sample);
    const map = detectColumnMapping(headers, 'nutrition');
    const preview = previewNutritionImport(sample, map, new Set());
    expect(preview.rows).toHaveLength(1);
    expect(preview.duplicatesSkipped).toBe(1);
    expect(preview.issues).toHaveLength(1);
    expect(preview.issues[0].rowNumber).toBe(3);
  });

  it('converts lb weights to kg on import', () => {
    const sample = 'date,weight,note\n2026-12-18,176.4,morning\n2026-12-19,-5,bad\n';
    const { headers } = parseCsv(sample);
    const map = detectColumnMapping(headers, 'weight');
    const preview = previewWeightImport(sample, map, 'lb', new Set());
    expect(preview.rows).toHaveLength(1);
    expect(preview.rows[0].weight_kg).toBeCloseTo(80.0, 1);
    expect(preview.issues).toHaveLength(1);
  });
});

describe('Lifting CSV importer (Hevy/Strong-style presets + alias matching)', () => {
  it('maps Strong/Hevy-style columns, resolves aliases, converts units, and catches malformed rows', () => {
    const sample = [
      'Date,Workout Name,Exercise Name,Set Order,Weight,Reps,RIR',
      '2026-12-18,Push A,BB bench,1,225,5,2',
      '2026-12-18,Pull A,lat pull-down,1,150,10,1',
      '2026-12-18,Pull A,lat pull-down,2,150,bad,1',
    ].join('\n');

    const { headers } = parseCsv(sample);
    const map = detectColumnMapping(headers, 'lifting');
    const preview = previewLiftingImport(sample, map, 'lb', new Set());
    expect(preview.rows).toHaveLength(2);
    expect(preview.rows[0].exerciseId).toBe('barbell-bench-press');
    expect(preview.rows[0].weight_kg).toBeCloseTo(102.06, 1);
    expect(preview.rows[1].exerciseId).toBe('lat-pulldown');
    expect(preview.issues).toHaveLength(1);
  });
});
