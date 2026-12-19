import { describe, expect, it } from 'vitest';
import { DEFAULT_ETHIOPIAN_PRESETS } from '#lib/foodPresets/ethiopian';
import { type CompactUsdaTuple, rankLocalFoodHits } from './search';

const sampleUsda: CompactUsdaTuple[] = [
  ['usda_1', 'usda_sr_legacy', 'Chicken, broilers or fryers, breast, meat only, cooked, roasted', 165, 31, 0, 3.6, [['100 g', 100]]],
  ['usda_2', 'usda_sr_legacy', 'Oats, regular and quick, dry', 379, 13.2, 67.7, 6.5, [['1 cup', 81]]],
];

describe('food search ranking', () => {
  it('ranks favorites and custom foods before ethiopian and usda', () => {
    const hits = rankLocalFoodHits('chicken', {
      customFoods: [
        {
          id: 'c1',
          user_id: 'u1',
          name: 'Grilled Chicken Bowl',
          serving_desc: '1 bowl',
          kcal: 420,
          protein_g: 42,
          carbs_g: 40,
          fat_g: 9,
          is_favorite: true,
          updated_at: '',
          deleted_at: null,
        },
      ],
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
    });
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits[0]?.source).toBe('favorite');
    expect(hits.some((h) => h.source === 'usda' && h.name.toLowerCase().includes('chicken'))).toBe(true);
  });

  it('finds injera and shiro in Ethiopian presets', () => {
    const injera = rankLocalFoodHits('injera', {
      customFoods: [],
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
    });
    expect(injera.length).toBeGreaterThan(0);
    expect(injera[0]?.source).toBe('ethiopian');

    const shiro = rankLocalFoodHits('shiro', {
      customFoods: [],
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
    });
    expect(shiro.length).toBeGreaterThan(0);
    expect(shiro[0]?.source).toBe('ethiopian');
  });
});
