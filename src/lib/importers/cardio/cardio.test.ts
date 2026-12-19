import { describe, expect, it } from 'vitest';
import csv from '../../../../tests/fixtures/cardio/sample.csv?raw';
import { parseCsv } from '../shared/csv';
import { detectCardioColumns, exportCardioCsv, previewCardioImport } from './index';

describe('Cardio CSV importer & exporter', () => {
  it('converts mi->km, skips malformed rows, and round-trips cleanly', () => {
    const { headers } = parseCsv(csv);
    const preview = previewCardioImport(csv, detectCardioColumns(headers), 'mi', new Set(), 'skip');

    expect(preview.rows).toHaveLength(2);
    expect(preview.issues).toHaveLength(1);
    expect(preview.rows[0].distance_km).toBeCloseTo(6.437, 2);

    const exported = exportCardioCsv(
      preview.rows.map((r, i) => ({
        id: `c-${i}`,
        user_id: 'u1',
        date: r.date,
        activity_type: r.activity_type,
        duration_min: r.duration_min,
        distance_km: r.distance_km,
        avg_hr: r.avg_hr,
        max_hr: null,
        calories: r.calories,
        rpe: null,
        zone_minutes: {},
        notes: r.notes,
        updated_at: '2026-12-18T12:00:00Z',
        deleted_at: null,
      })),
      { distanceUnit: 'km' },
    );

    const reimport = previewCardioImport(
      exported,
      detectCardioColumns(parseCsv(exported).headers),
      'km',
      new Set(),
    );
    expect(reimport.rows).toHaveLength(2);
    expect(reimport.rows[0].distance_km).toBeCloseTo(6.437, 2);
  });
});
