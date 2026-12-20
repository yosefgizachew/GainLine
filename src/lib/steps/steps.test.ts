import { describe, expect, it } from 'vitest';
import type { StepLogRecord } from '#lib/cardio/index';
import { dedupeStepRecords, resolveDailySteps, summarizeWeeklySteps } from './index';

function makeStep(date: string, steps: number, source: StepLogRecord['source'], updated_at: string): StepLogRecord {
  return {
    id: `${date}-${source}-${updated_at}`,
    user_id: 'u1',
    date,
    steps,
    source,
    updated_at,
    deleted_at: null,
  };
}

describe('steps source priority and dedupe', () => {
  it('never sums across sources for the same day and picks highest priority', () => {
    const rows = [
      makeStep('2026-12-20', 6500, 'manual', '2026-12-20T10:00:00Z'),
      makeStep('2026-12-20', 8420, 'health_connect', '2026-12-20T11:00:00Z'),
      makeStep('2026-12-20', 7900, 'garmin', '2026-12-20T11:05:00Z'),
    ];
    const resolved = resolveDailySteps(rows);
    expect(resolved).toHaveLength(1);
    expect(resolved[0].steps).toBe(8420);
    expect(resolved[0].source).toBe('health_connect');

    const manualFirst = resolveDailySteps(rows, ['manual', 'health_connect', 'garmin']);
    expect(manualFirst[0].steps).toBe(6500);
    expect(manualFirst[0].source).toBe('manual');
  });

  it('dedupes identical (date, source) keeping newest updated_at', () => {
    const rows = [
      makeStep('2026-12-19', 4000, 'manual', '2026-12-19T08:00:00Z'),
      makeStep('2026-12-19', 9100, 'manual', '2026-12-19T20:00:00Z'),
    ];
    const deduped = dedupeStepRecords(rows);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].steps).toBe(9100);
  });

  it('summarizes weekly steps accurately', () => {
    const rows = [
      makeStep('2026-12-14', 10000, 'manual', '2026-12-14T20:00:00Z'),
      makeStep('2026-12-15', 8000, 'health_connect', '2026-12-15T20:00:00Z'),
    ];
    const weeks = summarizeWeeklySteps(rows, 2, '2026-12-20');
    expect(weeks).toHaveLength(2);
    expect(weeks[1].totalSteps).toBe(18000);
    expect(weeks[1].avgDailySteps).toBe(9000);
    expect(weeks[1].daysLogged).toBe(2);
  });
});
