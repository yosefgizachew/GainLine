import { describe, expect, it } from 'vitest';
import {
  BUILTIN_EXERCISES,
  canonicalKey,
  filterExercises,
  findExerciseByAlias,
  formatExerciseName,
  generateAliases,
  parseExerciseName,
} from './index';

describe('Exercise name engine (parse, format, canonicalKey, aliases)', () => {
  it('produces identical canonical keys for all equivalent exercise forms', () => {
    const groups = [
      [
        'Lateral Raise (Cable)',
        'Cable Lateral Raise',
        'Cable Lateral Raises',
        'lateral raise - cable',
        'LATERAL  RAISE (CABLE) ',
      ],
      [
        'Leg Extension (Machine)',
        'Machine Leg Extension',
        'Leg Extensions',
        'Leg Extension - Machine',
      ],
      [
        'Incline Bench Press (Dumbbell)',
        'Dumbbell Incline Bench Press',
        'Incline Dumbbell Press',
      ],
      [
        'Triceps Pushdown',
        'Triceps Pushdown (Cable)',
        'Cable Triceps Pushdown',
      ],
      [
        'Seated Cable Row - V Grip (Cable)',
        'V Grip Seated Cable Row',
      ],
      [
        'Bench Press (Barbell)',
        'Barbell Bench Press',
        'Flat Barbell Bench Press',
      ],
    ];

    for (const g of groups) {
      const keys = g.map((name) => canonicalKey(name));
      for (const k of keys) {
        expect(k).toBe(keys[0]);
      }
    }
  });

  it('formats Style A, B, C, bodyweight, implied equipment, and user My Name', () => {
    const parsed = parseExerciseName('Lateral Raise (Cable)');
    expect(parsed.movement).toBe('Lateral Raise');
    expect(parsed.equipment).toEqual(['cable']);

    const base = {
      name: 'Lateral Raise (Cable)',
      movement: 'Lateral Raise',
      equipment: ['cable' as const],
      variant: '',
      implied_equipment: false,
      display_name_override: null,
    };
    expect(formatExerciseName(base, 'movement_paren')).toBe('Lateral Raise (Cable)');
    expect(formatExerciseName(base, 'equipment_first')).toBe('Cable Lateral Raise');
    expect(formatExerciseName(base, 'movement_dash')).toBe('Lateral Raise - Cable');
    expect(formatExerciseName(base, 'equipment_first', 'My Cable Laterals')).toBe('My Cable Laterals');

    const pushup = {
      name: 'Push Up',
      movement: 'Push Up',
      equipment: ['bodyweight' as const],
      variant: '',
      implied_equipment: false,
      display_name_override: null,
    };
    expect(formatExerciseName(pushup, 'movement_paren')).toBe('Push Up');

    const aliases = generateAliases({ ...base, aliases: [] });
    expect(aliases).toContain('Lateral Raise (Cable)');
    expect(aliases).toContain('Cable Lateral Raise');
    expect(aliases).toContain('Lateral Raise - Cable');
  });

  it('returns the right exercise first for every search variant', () => {
    const queries = [
      ['cable lateral raise', 'Lateral Raise (Cable)'],
      ['lateral raise cable', 'Lateral Raise (Cable)'],
      ['lateral raise (cable)', 'Lateral Raise (Cable)'],
      ['Cable Lateral Raises', 'Lateral Raise (Cable)'],
      ['Incline Dumbbell Press', 'Incline Bench Press (Dumbbell)'],
      ['Barbell Bench Press', 'Bench Press (Barbell)'],
    ];
    for (const [q, expected] of queries) {
      const hits = filterExercises(BUILTIN_EXERCISES, { search: q });
      expect(hits.length).toBeGreaterThan(0);
      const top = hits[0];
      expect(formatExerciseName(top, 'movement_paren')).toBe(expected);
      expect(findExerciseByAlias(q)).not.toBeNull();
    }
  });
});
