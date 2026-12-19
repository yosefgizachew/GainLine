import { describe, expect, it } from 'vitest';
import csv from '../../../../tests/fixtures/weight/sample.csv?raw';
import { parseCsv } from '../shared/csv';
import { detectWeightColumns, exportWeightCsv, previewWeightImport } from './index';

describe('Weight CSV importer & exporter', () => {
  it('converts lb->kg, handles duplicates & malformed rows, and round-trips', () => {
    const { headers } = parseCsv(csv);
    const preview = previewWeightImport(csv, detectWeightColumns(headers), 'lb', new Set(), 'skip');

    expect(preview.rows).toHaveLength(1);
    expect(preview.skippedDuplicates).toBe(1);
    expect(preview.issues).toHaveLength(1);
    expect(preview.rows[0].weight_kg).toBeCloseTo(80.01, 1);

    const exported = exportWeightCsv(
      preview.rows.map((r, i) => ({
        id: `w-${i}`,
        user_id: 'u1',
        date: r.date,
        weight_kg: r.weight_kg,
        note: r.note,
        updated_at: '2026-12-18T12:00:00Z',
        deleted_at: null,
      })),
      { unit: 'kg' },
    );
    const reimport = previewWeightImport(
      exported,
      detectWeightColumns(parseCsv(exported).headers),
      'kg',
      new Set(),
    );
    expect(reimport.rows).toHaveLength(1);
    expect(reimport.rows[0].weight_kg).toBeCloseTo(80.01, 1);
  });
});
