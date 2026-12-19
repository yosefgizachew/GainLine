import { MORE_ETHIOPIAN_PRESETS } from './ethiopianMore';
import type { EthiopianPreset, PresetOverrideMap } from './types';

/**
 * Seed Ethiopian & Eritrean food presets (115 dishes & ingredients) with low / typical / high oil ranges.
 * - Injera & whole staples reference USDA FoodData Central.
 * - Shiro powder references Open Food Facts.
 * - Prepared dishes/stews are marked `estimate`.
 */
const CORE_ETHIOPIAN_PRESETS: EthiopianPreset[] = [
  {
    id: 'eth-injera',
    name: 'Injera (per piece)',
    servingDesc: '1 large piece (~127 g)',
    source: 'usda',
    sourceNote: 'USDA FoodData Central (teff injera)',
    low: { kcal: 110, protein_g: 4.4, carbs_g: 23.2, fat_g: 1.1 },
    typical: { kcal: 120, protein_g: 4.6, carbs_g: 25.0, fat_g: 1.2 },
    high: { kcal: 155, protein_g: 5.5, carbs_g: 31.0, fat_g: 1.8 },
  },
  {
    id: 'eth-shiro',
    name: 'Shiro Wat',
    servingDesc: '1 cup (~220 g)',
    source: 'openfoodfacts',
    sourceNote: 'Open Food Facts (shiro flour base) + oil/kibbeh range',
    low: { kcal: 195, protein_g: 10.5, carbs_g: 24.0, fat_g: 6.5 },
    typical: { kcal: 265, protein_g: 11.0, carbs_g: 25.0, fat_g: 13.5 },
    high: { kcal: 345, protein_g: 11.0, carbs_g: 26.0, fat_g: 22.0 },
  },
  {
    id: 'eth-misir-wat',
    name: 'Misir Wat',
    servingDesc: '1 cup (~220 g)',
    source: 'estimate',
    sourceNote: 'Estimate (spiced red lentils + oil/berbere)',
    low: { kcal: 185, protein_g: 12.0, carbs_g: 30.0, fat_g: 2.5 },
    typical: { kcal: 245, protein_g: 12.0, carbs_g: 31.0, fat_g: 8.5 },
    high: { kcal: 325, protein_g: 12.0, carbs_g: 32.0, fat_g: 17.0 },
  },
  {
    id: 'eth-kik-alicha',
    name: 'Kik Alicha',
    servingDesc: '1 cup (~220 g)',
    source: 'estimate',
    sourceNote: 'Estimate (yellow split peas + turmeric + oil)',
    low: { kcal: 190, protein_g: 11.5, carbs_g: 31.0, fat_g: 2.5 },
    typical: { kcal: 250, protein_g: 11.5, carbs_g: 32.0, fat_g: 8.5 },
    high: { kcal: 330, protein_g: 11.5, carbs_g: 33.0, fat_g: 17.0 },
  },
  {
    id: 'eth-gomen',
    name: 'Gomen',
    servingDesc: '1 cup (~180 g)',
    source: 'estimate',
    sourceNote: 'Estimate (collard greens sautéed with aromatics & oil)',
    low: { kcal: 85, protein_g: 4.0, carbs_g: 9.0, fat_g: 4.0 },
    typical: { kcal: 135, protein_g: 4.0, carbs_g: 9.5, fat_g: 9.5 },
    high: { kcal: 205, protein_g: 4.0, carbs_g: 10.0, fat_g: 17.0 },
  },
  {
    id: 'eth-doro-wat',
    name: 'Doro Wat',
    servingDesc: '1 serving (1–2 chicken pieces + egg + sauce)',
    source: 'estimate',
    sourceNote: 'Estimate (braised chicken, egg, berbere, niter kibbeh)',
    low: { kcal: 340, protein_g: 32.0, carbs_g: 10.0, fat_g: 19.0 },
    typical: { kcal: 460, protein_g: 33.0, carbs_g: 11.0, fat_g: 31.5 },
    high: { kcal: 610, protein_g: 33.0, carbs_g: 12.0, fat_g: 48.0 },
  },
  {
    id: 'eth-tibs',
    name: 'Tibs (Beef/Lamb)',
    servingDesc: '1 serving (~200 g cooked)',
    source: 'estimate',
    sourceNote: 'Estimate (sautéed lean beef/lamb, onions, oil/kibbeh)',
    low: { kcal: 330, protein_g: 38.0, carbs_g: 7.0, fat_g: 16.5 },
    typical: { kcal: 430, protein_g: 38.0, carbs_g: 8.0, fat_g: 27.5 },
    high: { kcal: 560, protein_g: 37.0, carbs_g: 9.0, fat_g: 42.0 },
  },
  {
    id: 'eth-kitfo',
    name: 'Kitfo',
    servingDesc: '1 serving (~180 g)',
    source: 'estimate',
    sourceNote: 'Estimate (minced lean beef + mitmita + niter kibbeh)',
    low: { kcal: 340, protein_g: 36.0, carbs_g: 2.0, fat_g: 21.0 },
    typical: { kcal: 465, protein_g: 35.0, carbs_g: 2.0, fat_g: 35.0 },
    high: { kcal: 620, protein_g: 34.0, carbs_g: 2.5, fat_g: 52.5 },
  },
  {
    id: 'eth-ayib',
    name: 'Ayib',
    servingDesc: '1/2 cup (~110 g)',
    source: 'estimate',
    sourceNote: 'Estimate (fresh Ethiopian cottage cheese)',
    low: { kcal: 110, protein_g: 14.0, carbs_g: 3.5, fat_g: 4.5 },
    typical: { kcal: 145, protein_g: 14.0, carbs_g: 4.0, fat_g: 8.0 },
    high: { kcal: 190, protein_g: 13.5, carbs_g: 4.0, fat_g: 13.0 },
  },
  {
    id: 'eth-firfir',
    name: 'Firfir',
    servingDesc: '1 plate (~280 g)',
    source: 'estimate',
    sourceNote: 'Estimate (shredded injera tossed in berbere sauce & kibbeh/oil)',
    low: { kcal: 310, protein_g: 9.0, carbs_g: 48.0, fat_g: 9.0 },
    typical: { kcal: 410, protein_g: 9.5, carbs_g: 50.0, fat_g: 19.0 },
    high: { kcal: 540, protein_g: 9.5, carbs_g: 52.0, fat_g: 32.5 },
  },
  {
    id: 'eth-dulet',
    name: 'Dulet',
    servingDesc: '1 serving (~180 g)',
    source: 'estimate',
    sourceNote: 'Estimate (minced tripe/liver/beef sautéed with kibbeh & spices)',
    low: { kcal: 275, protein_g: 29.0, carbs_g: 5.0, fat_g: 15.5 },
    typical: { kcal: 365, protein_g: 29.0, carbs_g: 5.5, fat_g: 25.5 },
    high: { kcal: 485, protein_g: 28.0, carbs_g: 6.0, fat_g: 39.0 },
  },
  {
    id: 'eth-beyaynetu',
    name: 'Beyaynetu Platter',
    servingDesc: '1 full platter (~2 injera + assorted fasting stews)',
    source: 'estimate',
    sourceNote: 'Estimate (2 injera + misir, shiro, kik, gomen, salad)',
    low: { kcal: 680, protein_g: 28.0, carbs_g: 112.0, fat_g: 13.5 },
    typical: { kcal: 880, protein_g: 29.0, carbs_g: 116.0, fat_g: 33.0 },
    high: { kcal: 1130, protein_g: 29.5, carbs_g: 120.0, fat_g: 59.0 },
  },
  {
    id: 'eth-sambusa',
    name: 'Sambusa (Lentil)',
    servingDesc: '1 piece (~75 g)',
    source: 'estimate',
    sourceNote: 'Estimate (crispy fried pastry filled with spiced lentils)',
    low: { kcal: 145, protein_g: 5.0, carbs_g: 19.0, fat_g: 5.5 },
    typical: { kcal: 185, protein_g: 5.0, carbs_g: 20.0, fat_g: 9.5 },
    high: { kcal: 235, protein_g: 5.0, carbs_g: 21.0, fat_g: 14.5 },
  },
];

export const DEFAULT_ETHIOPIAN_PRESETS: EthiopianPreset[] = [
  ...CORE_ETHIOPIAN_PRESETS,
  ...MORE_ETHIOPIAN_PRESETS,
];

export function mergePresetOverrides(
  defaults: EthiopianPreset[],
  overrides: PresetOverrideMap,
): EthiopianPreset[] {
  return defaults.map((preset) => {
    const ov = overrides[preset.id];
    if (!ov) return preset;
    return {
      ...preset,
      servingDesc: ov.servingDesc,
      low: { ...ov.low },
      typical: { ...ov.typical },
      high: { ...ov.high },
      isEdited: true,
    };
  });
}
