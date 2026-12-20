import { describe, expect, it } from 'vitest';
import { ACTIVITY_LABELS } from '#lib/adaptive/index';
import { BUILTIN_EXERCISES } from '#lib/exercises/catalog';
import { MUSCLE_GROUPS } from '#lib/exercises/types';
import { DEFAULT_ETHIOPIAN_PRESETS } from '#lib/foodPresets/ethiopian';
import { CUISINE_PACKS } from '#lib/foodPresets/packs';
import { rankLocalFoodHits } from '#lib/foods/search';
import { COUNTRY_OPTIONS } from '#lib/i18n/region';
import { DEFAULT_HOME_CARDS } from '#lib/lifting/summaries';
import { assertUniqueKeys } from './keys';

describe('keyed #each uniqueness & data integrity', () => {
  it('assertUniqueKeys removes duplicates and empty keys while preserving priority', () => {
    const res = assertUniqueKeys(
      [
        { id: 'a', v: 1 },
        { id: 'a', v: 2 },
        { id: '', v: 3 },
        { id: 'b', v: 4 },
      ],
      (x) => x.id,
      'test',
    );
    expect(res).toEqual([
      { id: 'a', v: 1 },
      { id: 'b', v: 4 },
    ]);
  });

  it('has zero duplicate keys across all static seed lists', () => {
    expect(assertUniqueKeys(MUSCLE_GROUPS, (m) => m.slug, 'MUSCLE_GROUPS')).toHaveLength(MUSCLE_GROUPS.length);
    expect(assertUniqueKeys(CUISINE_PACKS, (p) => p.id, 'CUISINE_PACKS')).toHaveLength(CUISINE_PACKS.length);
    expect(assertUniqueKeys(BUILTIN_EXERCISES, (e) => e.id, 'BUILTIN_EXERCISES')).toHaveLength(BUILTIN_EXERCISES.length);
    expect(assertUniqueKeys(DEFAULT_ETHIOPIAN_PRESETS, (p) => p.id, 'DEFAULT_ETHIOPIAN_PRESETS')).toHaveLength(DEFAULT_ETHIOPIAN_PRESETS.length);
    expect(assertUniqueKeys(DEFAULT_HOME_CARDS, (c) => c.id, 'DEFAULT_HOME_CARDS')).toHaveLength(DEFAULT_HOME_CARDS.length);
    expect(assertUniqueKeys(COUNTRY_OPTIONS, (c) => c.code, 'COUNTRY_OPTIONS')).toHaveLength(COUNTRY_OPTIONS.length);
    expect(Object.keys(ACTIVITY_LABELS).length).toBeGreaterThan(0);
  });

  it('rankLocalFoodHits never emits duplicate source:id keys even with duplicate custom foods', () => {
    const dupCustom = [
      {
        id: 'cf-dup',
        user_id: 'u1',
        name: 'Chicken Bowl',
        serving_desc: '1 bowl',
        kcal: 500,
        protein_g: 40,
        carbs_g: 50,
        fat_g: 12,
        is_favorite: true,
        updated_at: '2026-01-01T00:00:00Z',
        deleted_at: null,
      },
      {
        id: 'cf-dup',
        user_id: 'u1',
        name: 'Chicken Bowl',
        serving_desc: '1 bowl',
        kcal: 500,
        protein_g: 40,
        carbs_g: 50,
        fat_g: 12,
        is_favorite: true,
        updated_at: '2026-01-01T00:00:00Z',
        deleted_at: null,
      },
    ];
    const hits = rankLocalFoodHits('chicken', {
      customFoods: dupCustom,
      recentFoods: [{ name: 'Chicken Bowl', kcal: 500, protein_g: 40, carbs_g: 50, fat_g: 12 }],
      enabledCuisinePacks: ['ethiopian_eritrean'],
      usdaRows: [],
    });
    const keys = hits.map((h) => `${h.source}:${h.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
