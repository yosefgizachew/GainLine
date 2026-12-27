import { describe, expect, it } from 'vitest';
import type { BodyMeasurementRecord } from '#lib/db/types';
import {
  buildMeasurementRecord,
  computeMeasurementComparison,
  countCompletedFields,
  findEntryForMonth,
  findPreviousMonthEntry,
  getUserMeasurements,
  shiftMonthKey,
  toMonthKey,
} from './measurements';

function mkEntry(overrides: Partial<BodyMeasurementRecord> = {}): BodyMeasurementRecord {
  return {
    id: 'm1',
    user_id: 'user-a',
    month_key: '2026-11',
    recorded_date: '2026-11-15',
    chest_cm: 100,
    waist_cm: 82,
    shoulders_cm: 118,
    left_arm_cm: 36,
    right_arm_cm: 36.5,
    left_thigh_cm: 58,
    right_thigh_cm: 58.5,
    left_calf_cm: 37,
    right_calf_cm: 37,
    updated_at: '2026-11-15T10:00:00.000Z',
    deleted_at: null,
    ...overrides,
  };
}

describe('Monthly body measurements', () => {
  it('saves a partial entry with its recording date and rejects empty submissions', () => {
    const record = buildMeasurementRecord({
      entries: [],
      userId: 'user-a',
      recordedDate: '2026-12-27',
      values: { chest_cm: 102.5, waist_cm: 80.2 },
      id: 'new-id-1',
      nowIso: '2026-12-27T12:00:00.000Z',
    });

    expect(record.month_key).toBe('2026-12');
    expect(record.recorded_date).toBe('2026-12-27');
    expect(record.chest_cm).toBe(102.5);
    expect(record.waist_cm).toBe(80.2);
    expect(record.shoulders_cm).toBeNull();
    expect(record.left_calf_cm).toBeNull();
    expect(countCompletedFields(record)).toBe(2);

    expect(() =>
      buildMeasurementRecord({
        entries: [],
        userId: 'user-a',
        recordedDate: '2026-12-27',
        values: { chest_cm: null, waist_cm: 0 },
        id: 'new-id-2',
        nowIso: '2026-12-27T12:00:00.000Z',
      }),
    ).toThrow(/at least one measurement/i);
  });

  it('prevents duplicate entries for the same month by reusing the existing record id on edit', () => {
    const existing = mkEntry({
      id: 'existing-dec',
      user_id: 'user-a',
      month_key: '2026-12',
      recorded_date: '2026-12-03',
      chest_cm: 101,
    });

    const updated = buildMeasurementRecord({
      entries: [existing],
      userId: 'user-a',
      recordedDate: '2026-12-27',
      values: { chest_cm: 103, waist_cm: 79.5 },
      id: 'would-be-duplicate-id',
      nowIso: '2026-12-27T12:00:00.000Z',
    });

    expect(updated.id).toBe('existing-dec');
    expect(updated.month_key).toBe('2026-12');
    expect(updated.recorded_date).toBe('2026-12-27');
    expect(updated.chest_cm).toBe(103);
    expect(updated.waist_cm).toBe(79.5);
  });

  it('isolates measurements per user across lookups, edits, and comparisons', () => {
    const userA = mkEntry({ id: 'a-1', user_id: 'user-a', month_key: '2026-11', chest_cm: 100 });
    const userB = mkEntry({ id: 'b-1', user_id: 'user-b', month_key: '2026-12', chest_cm: 115 });

    const listA = getUserMeasurements([userA, userB], 'user-a');
    expect(listA.map((e) => e.id)).toEqual(['a-1']);

    expect(findEntryForMonth([userA, userB], 'user-a', '2026-12')).toBeNull();
    expect(findPreviousMonthEntry([userA, userB], 'user-b', '2026-12')).toBeNull();
  });

  it('computes month-to-month comparisons against the immediately preceding recorded month (even across skipped months)', () => {
    const oct = mkEntry({
      id: 'oct',
      month_key: '2026-10',
      recorded_date: '2026-10-10',
      chest_cm: 100,
      waist_cm: 84,
      left_arm_cm: 36,
      right_arm_cm: null,
    });
    const dec = mkEntry({
      id: 'dec',
      month_key: '2026-12',
      recorded_date: '2026-12-27',
      chest_cm: 104,
      waist_cm: 80,
      left_arm_cm: 36,
      right_arm_cm: 37,
    });

    const prev = findPreviousMonthEntry([oct, dec], 'user-a', '2026-12');
    expect(prev?.id).toBe('oct');

    const cmp = computeMeasurementComparison(dec, prev);
    expect(cmp.hasPrevious).toBe(true);
    expect(cmp.previousMonthKey).toBe('2026-10');

    const chest = cmp.fields.find((f) => f.key === 'chest_cm')!;
    expect(chest.previousCm).toBe(100);
    expect(chest.currentCm).toBe(104);
    expect(chest.deltaCm).toBe(4);
    expect(chest.pctChange).toBe(4);
    expect(chest.direction).toBe('up');

    const waist = cmp.fields.find((f) => f.key === 'waist_cm')!;
    expect(waist.deltaCm).toBe(-4);
    expect(waist.pctChange).toBe(-4.8);
    expect(waist.direction).toBe('down');

    const leftArm = cmp.fields.find((f) => f.key === 'left_arm_cm')!;
    expect(leftArm.deltaCm).toBe(0);
    expect(leftArm.pctChange).toBe(0);
    expect(leftArm.direction).toBe('flat');

    const rightArm = cmp.fields.find((f) => f.key === 'right_arm_cm')!;
    expect(rightArm.currentCm).toBe(37);
    expect(rightArm.previousCm).toBeNull();
    expect(rightArm.deltaCm).toBeNull();
    expect(rightArm.direction).toBe('none');
  });

  it('does not invent comparisons when no previous month entry exists', () => {
    const first = mkEntry({ id: 'first', month_key: '2026-12', chest_cm: 102, waist_cm: 81 });
    const prev = findPreviousMonthEntry([first], 'user-a', '2026-12');
    expect(prev).toBeNull();

    const cmp = computeMeasurementComparison(first, prev);
    expect(cmp.hasPrevious).toBe(false);
    expect(cmp.previousMonthKey).toBeNull();
    const chest = cmp.fields.find((f) => f.key === 'chest_cm')!;
    expect(chest.currentCm).toBe(102);
    expect(chest.previousCm).toBeNull();
    expect(chest.deltaCm).toBeNull();
    expect(chest.pctChange).toBeNull();
    expect(chest.direction).toBe('none');
  });

  it('handles month key transitions across year boundaries', () => {
    expect(toMonthKey('2026-01-05')).toBe('2026-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
  });
});
