import { describe, expect, it } from 'vitest';
import { type CardioLogRecord, type StepLogRecord, summarizeCardioWeeks, sumZoneMinutes } from './index';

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
});
