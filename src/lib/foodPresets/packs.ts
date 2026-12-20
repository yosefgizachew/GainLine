import { DEFAULT_ETHIOPIAN_PRESETS, mergePresetOverrides } from './ethiopian';
import type { EthiopianPreset, PresetOverrideMap } from './types';

export type CuisinePackId =
  | 'ethiopian_eritrean'
  | 'indian'
  | 'mexican'
  | 'middle_eastern'
  | 'east_asian'
  | 'mediterranean';

export interface CuisinePackMeta {
  id: CuisinePackId;
  name: string;
  regionLabel: string;
  description: string;
  presets: EthiopianPreset[];
}

export const CUISINE_PACKS: CuisinePackMeta[] = [
  {
    id: 'ethiopian_eritrean',
    name: 'Ethiopian & Eritrean',
    regionLabel: 'Horn of Africa',
    description: 'Injera, shiro, misir wat, tibs, kitfo, and traditional dishes with oil ranges.',
    presets: DEFAULT_ETHIOPIAN_PRESETS,
  },
  {
    id: 'indian',
    name: 'Indian & South Asian',
    regionLabel: 'South Asia',
    description: 'Dal, roti, biryani, paneer, and regional home-cooked staples (coming soon).',
    presets: [],
  },
  {
    id: 'mexican',
    name: 'Mexican & Latin American',
    regionLabel: 'Latin America',
    description: 'Corn tortillas, beans, salsas, tacos, and regional dishes (coming soon).',
    presets: [],
  },
  {
    id: 'middle_eastern',
    name: 'Middle Eastern',
    regionLabel: 'MENA',
    description: 'Hummus, falafel, shawarma, tahini, flatbreads, and rice dishes (coming soon).',
    presets: [],
  },
  {
    id: 'east_asian',
    name: 'East & Southeast Asian',
    regionLabel: 'East Asia',
    description: 'Rice bowls, noodles, tofu, stir-fries, and broths (coming soon).',
    presets: [],
  },
  {
    id: 'mediterranean',
    name: 'Mediterranean',
    regionLabel: 'Mediterranean',
    description: 'Olive oil dishes, grilled meats, grains, and mezze staples (coming soon).',
    presets: [],
  },
];

export function getEnabledPackPresets(
  enabledPackIds: CuisinePackId[],
  overrides: PresetOverrideMap = {},
): Array<EthiopianPreset & { packId: CuisinePackId }> {
  if (!enabledPackIds.length) return [];
  const enabled = new Set(enabledPackIds);
  const out: Array<EthiopianPreset & { packId: CuisinePackId }> = [];
  for (const pack of CUISINE_PACKS) {
    if (!enabled.has(pack.id) || pack.presets.length === 0) continue;
    const merged = pack.id === 'ethiopian_eritrean' ? mergePresetOverrides(pack.presets, overrides) : pack.presets;
    for (const p of merged) {
      out.push({ ...p, packId: pack.id });
    }
  }
  return out;
}
