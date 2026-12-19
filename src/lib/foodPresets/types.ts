import type { OilLevel } from '#lib/photoPrompt/types';

export type PresetSource = 'usda' | 'openfoodfacts' | 'estimate';

export interface MacroRange {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface EthiopianPreset {
  id: string;
  name: string;
  servingDesc: string;
  source: PresetSource;
  sourceNote: string;
  low: MacroRange;
  typical: MacroRange;
  high: MacroRange;
  isEdited?: boolean;
}

export type PresetOverrideMap = Record<
  string,
  Pick<EthiopianPreset, 'servingDesc' | 'low' | 'typical' | 'high'>
>;

export function getPresetMacros(preset: EthiopianPreset, oilLevel: OilLevel): MacroRange {
  return preset[oilLevel];
}
