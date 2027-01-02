import type { CustomFoodRecord } from '#lib/db/types';
import { type EthiopianPreset, getPresetMacros } from '#lib/foodPresets/types';
import type { CompactUsdaTuple } from '#lib/foods/search';
import type { CatalogFoodMatch, OilLevel, ParsedPhotoItem } from './types';

function tokenOverlapScore(query: string, candidate: string): number {
  const qTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (qTokens.length === 0) return 0;
  const low = candidate.toLowerCase();
  let hits = 0;
  for (const t of qTokens) {
    if (low.includes(t)) hits += 1;
  }
  return hits / qTokens.length;
}

export function matchFoodToCatalog(
  itemName: string,
  opts: {
    ethiopianPresets: EthiopianPreset[];
    usdaRows: CompactUsdaTuple[];
    customFoods: CustomFoodRecord[];
    oilLevel?: OilLevel;
  },
): CatalogFoodMatch | null {
  const oil = opts.oilLevel ?? 'typical';

  // 1. Check user's custom foods first
  let bestCustom: { score: number; food: CustomFoodRecord } | null = null;
  for (const cf of opts.customFoods) {
    if (cf.deleted_at) continue;
    const score = tokenOverlapScore(itemName, cf.name);
    if (score >= 0.6 && (!bestCustom || score > bestCustom.score)) {
      bestCustom = { score, food: cf };
    }
  }
  if (bestCustom) {
    return {
      source: 'custom',
      name: bestCustom.food.name,
      servingDesc: bestCustom.food.serving_desc,
      calories: Math.round(bestCustom.food.kcal),
      protein_g: Math.round(bestCustom.food.protein_g),
      carbs_g: Math.round(bestCustom.food.carbs_g),
      fat_g: Math.round(bestCustom.food.fat_g),
    };
  }

  // 2. Check Ethiopian/Eritrean presets (with oil-level calibration)
  let bestEth: { score: number; preset: EthiopianPreset } | null = null;
  for (const p of opts.ethiopianPresets) {
    const score = tokenOverlapScore(itemName, p.name);
    if (score >= 0.5 && (!bestEth || score > bestEth.score)) {
      bestEth = { score, preset: p };
    }
  }
  if (bestEth) {
    const macro = getPresetMacros(bestEth.preset, oil);
    return {
      source: 'ethiopian',
      name: bestEth.preset.name,
      servingDesc: bestEth.preset.servingDesc,
      calories: Math.round(macro.kcal),
      protein_g: Math.round(macro.protein_g),
      carbs_g: Math.round(macro.carbs_g),
      fat_g: Math.round(macro.fat_g),
    };
  }

  // 3. Check USDA compact database
  let bestUsda: { score: number; row: CompactUsdaTuple } | null = null;
  for (const row of opts.usdaRows) {
    const score = tokenOverlapScore(itemName, row[2]);
    if (score >= 0.65 && (!bestUsda || score > bestUsda.score)) {
      bestUsda = { score, row };
    }
  }
  if (bestUsda) {
    const [, , name, kcal, p, c, f, portions] = bestUsda.row;
    const firstPortion = portions?.[0];
    const grams = firstPortion?.[1] ?? 100;
    const scale = grams / 100;
    return {
      source: 'usda',
      name,
      servingDesc: firstPortion ? `${firstPortion[0]} (${grams}g)` : '100g',
      calories: Math.round(kcal * scale),
      protein_g: Math.round(p * scale),
      carbs_g: Math.round(c * scale),
      fat_g: Math.round(f * scale),
    };
  }

  return null;
}

export function attachCatalogMatches(
  items: ParsedPhotoItem[],
  opts: {
    ethiopianPresets: EthiopianPreset[];
    usdaRows: CompactUsdaTuple[];
    customFoods: CustomFoodRecord[];
    oilLevel?: OilLevel;
  },
): ParsedPhotoItem[] {
  return items.map((item) => ({
    ...item,
    catalogMatch: matchFoodToCatalog(item.name, opts),
  }));
}
