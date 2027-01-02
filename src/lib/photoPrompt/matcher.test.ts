import { describe, expect, it } from 'vitest';
import { DEFAULT_ETHIOPIAN_PRESETS } from '#lib/foodPresets/ethiopian';
import type { CompactUsdaTuple } from '#lib/foods/search';
import { attachCatalogMatches, matchFoodToCatalog } from './matcher';

const sampleUsda: CompactUsdaTuple[] = [
  [
    'usda-1',
    'usda',
    'Chicken breast, grilled',
    165,
    31,
    0,
    3.6,
    [['1 breast (120g)', 120]],
  ],
];

describe('Qwen photo food catalog matcher', () => {
  it('matches Ethiopian/Eritrean presets and respects oil level', () => {
    const low = matchFoodToCatalog('Shiro Wat', {
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
      customFoods: [],
      oilLevel: 'low',
    });
    const high = matchFoodToCatalog('Shiro Wat', {
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
      customFoods: [],
      oilLevel: 'high',
    });

    expect(low?.source).toBe('ethiopian');
    expect(high?.source).toBe('ethiopian');
    expect(high!.calories).toBeGreaterThan(low!.calories);
  });

  it('matches USDA foods when no Ethiopian or custom match exists', () => {
    const match = matchFoodToCatalog('Grilled Chicken Breast', {
      ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
      usdaRows: sampleUsda,
      customFoods: [],
    });

    expect(match?.source).toBe('usda');
    expect(match?.calories).toBe(Math.round(165 * 1.2));
    expect(match?.protein_g).toBe(Math.round(31 * 1.2));
  });

  it('attaches catalogMatch while preserving uncertain estimates for user review', () => {
    const res = attachCatalogMatches(
      [
        {
          name: 'Injera',
          portion_description: '1 piece',
          calories: 190,
          protein_g: 5,
          carbs_g: 38,
          fat_g: 1,
          confidence: 'medium',
        },
        {
          name: 'Unknown Mystery Sauce',
          portion_description: '2 tbsp',
          calories: 120,
          protein_g: 1,
          carbs_g: 4,
          fat_g: 11,
          confidence: 'low',
        },
      ],
      {
        ethiopianPresets: DEFAULT_ETHIOPIAN_PRESETS,
        usdaRows: sampleUsda,
        customFoods: [],
      },
    );

    expect(res[0].catalogMatch?.source).toBe('ethiopian');
    expect(res[1].catalogMatch).toBeNull();
  });
});
