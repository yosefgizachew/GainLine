import { describe, expect, it } from 'vitest';
import { DEFAULT_ETHIOPIAN_PRESETS, getPresetMacros, mergePresetOverrides } from './index';

describe('Ethiopian food presets', () => {
  it('includes all 13 required dishes', () => {
    const names = DEFAULT_ETHIOPIAN_PRESETS.map((p) => p.name.toLowerCase());
    const required = [
      'injera',
      'shiro',
      'misir wat',
      'kik alicha',
      'gomen',
      'doro wat',
      'tibs',
      'kitfo',
      'ayib',
      'firfir',
      'dulet',
      'beyaynetu platter',
      'sambusa',
    ];
    for (const r of required) {
      expect(names.some((n) => n.includes(r))).toBe(true);
    }
    expect(DEFAULT_ETHIOPIAN_PRESETS.length).toBeGreaterThanOrEqual(100);
  });

  it('has monotonically increasing low <= typical <= high calories and fat', () => {
    for (const preset of DEFAULT_ETHIOPIAN_PRESETS) {
      expect(['usda', 'openfoodfacts', 'estimate']).toContain(preset.source);
      expect(preset.low.kcal).toBeGreaterThan(0);
      expect(preset.low.kcal).toBeLessThanOrEqual(preset.typical.kcal);
      expect(preset.typical.kcal).toBeLessThanOrEqual(preset.high.kcal);
      expect(preset.low.fat_g).toBeLessThanOrEqual(preset.typical.fat_g);
      expect(preset.typical.fat_g).toBeLessThanOrEqual(preset.high.fat_g);
    }
  });

  it('supports editing presets via overrides and resetting back to defaults', () => {
    const shiro = DEFAULT_ETHIOPIAN_PRESETS.find((p) => p.id === 'eth-shiro');
    expect(shiro).toBeDefined();
    if (!shiro) return;

    const merged = mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, {
      'eth-shiro': {
        servingDesc: '1 large bowl (300 g)',
        low: { kcal: 240, protein_g: 14, carbs_g: 30, fat_g: 7 },
        typical: { kcal: 320, protein_g: 14, carbs_g: 31, fat_g: 15 },
        high: { kcal: 410, protein_g: 14, carbs_g: 32, fat_g: 25 },
      },
    });

    const editedShiro = merged.find((p) => p.id === 'eth-shiro');
    expect(editedShiro?.isEdited).toBe(true);
    expect(getPresetMacros(editedShiro!, 'typical').kcal).toBe(320);

    const reset = mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, {});
    const defaultShiro = reset.find((p) => p.id === 'eth-shiro');
    expect(defaultShiro?.isEdited).toBeUndefined();
    expect(getPresetMacros(defaultShiro!, 'typical').kcal).toBe(shiro.typical.kcal);
  });
});
