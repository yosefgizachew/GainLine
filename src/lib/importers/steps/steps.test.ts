import { describe, expect, it } from 'vitest';
import { detectStepsColumns, exportStepsCsv, previewStepsImport, STEPS_TEMPLATE_CSV } from './index';

describe('steps CSV importer/exporter', () => {
  it('parses template CSV and exports clean rows', () => {
    const map = detectStepsColumns(['date', 'steps', 'source']);
    const preview = previewStepsImport(STEPS_TEMPLATE_CSV, map, [], 'skip');
    expect(preview.okCount).toBe(2);
    expect(preview.errorCount).toBe(0);
    expect(preview.rows[0].source).toBe('manual');
    expect(preview.rows[1].source).toBe('health_connect');

    const csv = exportStepsCsv([
      {
        id: '1',
        user_id: 'u1',
        date: '2026-12-20',
        steps: 10200,
        source: 'manual',
        updated_at: '2026-12-20T12:00:00Z',
        deleted_at: null,
      },
    ]);
    expect(csv).toContain('2026-12-20,10200,manual');
  });
});
