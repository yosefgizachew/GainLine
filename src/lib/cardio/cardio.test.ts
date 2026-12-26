import { describe, expect, it } from 'vitest';
import { mapHealthWorkoutType, mapVo2MaxOrigin } from '../health/index';
import {
  type CardioLogRecord,
  dedupeCardioSessions,
  type StepLogRecord,
  summarizeCardioWeeks,
  summarizeVo2MaxTrend,
  sumZoneMinutes,
  type Vo2MaxRecord,
} from './index';

describe('Cardio summaries & zone minutes', () => {
  it('sums zone minutes and aggregates weekly cardio + average steps', () => {
    const cardio: CardioLogRecord[] = [
      {
        id: 'c1',
        user_id: 'u1',
        date: '2026-12-18',
        activity_type: 'run',
        duration_min: 40,
        distance_km: 6.5,
        avg_hr: 152,
        max_hr: 171,
        calories: 420,
        rpe: 7,
        zone_minutes: { z2: 20, z3: 15, z4: 5 },
        notes: '',
        updated_at: '2026-12-18T10:00:00Z',
        deleted_at: null,
      },
      {
        id: 'c2',
        user_id: 'u1',
        date: '2026-12-19',
        activity_type: 'cycle',
        duration_min: 30,
        distance_km: 12,
        avg_hr: 135,
        max_hr: 148,
        calories: 280,
        rpe: 6,
        zone_minutes: { z2: 30 },
        notes: '',
        updated_at: '2026-12-19T10:00:00Z',
        deleted_at: null,
      },
    ];
    const steps: StepLogRecord[] = [
      { id: 's1', user_id: 'u1', date: '2026-12-18', steps: 9000, updated_at: '2026-12-18T20:00:00Z', deleted_at: null },
      { id: 's2', user_id: 'u1', date: '2026-12-19', steps: 11000, updated_at: '2026-12-19T20:00:00Z', deleted_at: null },
    ];

    expect(sumZoneMinutes({ z2: 20, z3: 15, z4: 5 })).toBe(40);
    const weeks = summarizeCardioWeeks(cardio, steps, 2, '2026-12-19');
    expect(weeks).toHaveLength(2);
    expect(weeks[1].sessions).toBe(2);
    expect(weeks[1].totalMinutes).toBe(70);
    expect(weeks[1].totalDistanceKm).toBe(18.5);
    expect(weeks[1].totalZoneMinutes).toBe(70);
    expect(weeks[1].avgDailySteps).toBe(10000);
  });

  it('deduplicates imported cardio sessions by external_id without double-counting', () => {
    const base: CardioLogRecord = {
      id: 'c1',
      user_id: 'u1',
      date: '2026-12-20',
      activity_type: 'run',
      duration_min: 35,
      distance_km: 5.5,
      avg_hr: null,
      max_hr: null,
      calories: 350,
      rpe: null,
      zone_minutes: {},
      notes: 'Imported',
      source: 'health_connect',
      external_id: 'hc-123',
      updated_at: '2026-12-20T10:00:00Z',
      deleted_at: null,
    };
    const dup: CardioLogRecord = {
      ...base,
      id: 'c2',
      duration_min: 36,
      updated_at: '2026-12-20T11:00:00Z',
    };
    const deduped = dedupeCardioSessions([base, dup]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].id).toBe('c2');
  });

  it('tracks VO2 max trends without fabricating missing values and maps Health Connect types', () => {
    expect(summarizeVo2MaxTrend([])).toEqual({
      latest: null,
      deltaFromPrevious: null,
      points: [],
    });

    const entries: Vo2MaxRecord[] = [
      {
        id: 'v1',
        user_id: 'u1',
        date: '2026-12-01',
        vo2_max: 44.2,
        origin: 'device_estimated',
        source: 'health_connect',
        external_id: 'vo2-1',
        updated_at: '2026-12-01T08:00:00Z',
        deleted_at: null,
      },
      {
        id: 'v2',
        user_id: 'u1',
        date: '2026-12-15',
        vo2_max: 46.5,
        origin: 'lab_measured',
        source: 'manual',
        updated_at: '2026-12-15T09:00:00Z',
        deleted_at: null,
      },
    ];
    const trend = summarizeVo2MaxTrend(entries);
    expect(trend.latest?.origin).toBe('lab_measured');
    expect(trend.deltaFromPrevious).toBe(2.3);
    expect(trend.points).toHaveLength(2);

    expect(mapHealthWorkoutType('walking')).toBe('walk');
    expect(mapHealthWorkoutType('runningTreadmill')).toBe('run');
    expect(mapHealthWorkoutType('bikingStationary')).toBe('cycle');
    expect(mapHealthWorkoutType('swimmingPool')).toBe('swim');
    expect(mapVo2MaxOrigin(1)).toBe('lab_measured');
    expect(mapVo2MaxOrigin(2)).toBe('device_estimated');
  });
});
