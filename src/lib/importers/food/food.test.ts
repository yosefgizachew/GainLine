import { describe, expect, it } from 'vitest';
import csv from '../../../../tests/fixtures/food/sample.csv?raw';
import { parseCsv } from '../shared/csv';
import { detectFoodColumns, exportFoodCsv, previewFoodImport } from './index';

describe('Food CSV importer & exporter', () => {
  it('parses fixture, skips duplicates, catches malformed rows, and round-trips cleanly', () => {
    const { headers } = parseCsv(csv);
    const map = detectFoodColumns(headers);
    const preview = previewFoodImport(csv, map, new Set(), 'skip');

    expect(preview.rows).toHaveLength(2);
    expect(preview.skippedDuplicates).toBe(1);
    expect(preview.issues).toHaveLength(1);

    const exported = exportFoodCsv(
      preview.rows.map((r, i) => ({
        id: `f-${i}`,
        user_id: 'u1',
        date: r.date,
        meal_slot: r.meal_slot,
        name: r.name,
        kcal: r.kcal,
        protein_g: r.protein_g,
        carbs_g: r.carbs_g,
        fat_g: r.fat_g,
        servings: r.servings,
        source_food_id: null,
        updated_at: '2026-12-18T12:00:00Z',
        deleted_at: null,
      })),
    );
    const reimport = previewFoodImport(exported, detectFoodColumns(parseCsv(exported).headers), new Set());
    expect(reimport.rows).toHaveLength(2);
    expect(reimport.rows[0].name).toBe('Oats, Whey & Berries');
    expect(reimport.rows[0].kcal).toBe(460);
  });
});
