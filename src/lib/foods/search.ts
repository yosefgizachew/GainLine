import { APP_NAME } from '#lib/brand';
import { idbGet, idbPut } from '#lib/db/idb';
import type { CustomFoodRecord } from '#lib/db/types';
import { type CuisinePackId, getEnabledPackPresets } from '#lib/foodPresets/packs';
import type { EthiopianPreset, PresetOverrideMap } from '#lib/foodPresets/types';
import { assertUniqueKeys } from '#lib/utils/keys';

export type FoodSearchSource = 'recent' | 'favorite' | 'custom' | 'cuisine' | 'usda' | 'openfoodfacts';

export interface FoodSearchHit {
  id: string;
  source: FoodSearchSource;
  packId?: CuisinePackId;
  name: string;
  servingDesc: string;
  gramsPerServing: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  barcode?: string;
  isEstimate?: boolean;
}

export type CompactUsdaTuple = [
  id: string,
  source: string,
  name: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  portions: Array<[string, number]>,
];

let usdaCache: CompactUsdaTuple[] | null = null;
let usdaPromise: Promise<CompactUsdaTuple[]> | null = null;

export async function loadUsdaCompactIndex(): Promise<CompactUsdaTuple[]> {
  if (usdaCache) return usdaCache;
  if (!usdaPromise) {
    usdaPromise = fetch('./data/usda-foods-compact.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: CompactUsdaTuple[]) => {
        usdaCache = rows;
        return rows;
      })
      .catch(() => []);
  }
  return usdaPromise;
}

export function rankLocalFoodHits(
  query: string,
  opts: {
    customFoods: CustomFoodRecord[];
    recentFoods?: Array<{ name: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number }>;
    enabledCuisinePacks?: CuisinePackId[];
    presetOverrides?: PresetOverrideMap;
    ethiopianPresets?: EthiopianPreset[];
    usdaRows: CompactUsdaTuple[];
    limit?: number;
  },
): FoodSearchHit[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const limit = opts.limit ?? 30;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matches = (name: string) => {
    const low = name.toLowerCase();
    return tokens.every((t) => low.includes(t));
  };

  // 1. Recents & Favorites
  const recentHits: FoodSearchHit[] = [];
  const seenRecentNames = new Set<string>();
  for (const rf of opts.recentFoods ?? []) {
    const key = rf.name.toLowerCase();
    if (seenRecentNames.has(key) || !matches(rf.name)) continue;
    seenRecentNames.add(key);
    recentHits.push({
      id: `recent-${key}`,
      source: 'recent',
      name: rf.name,
      servingDesc: 'Recent log',
      gramsPerServing: 100,
      kcal: rf.kcal,
      protein_g: rf.protein_g,
      carbs_g: rf.carbs_g,
      fat_g: rf.fat_g,
    });
  }

  const favHits: FoodSearchHit[] = [];
  const customHits: FoodSearchHit[] = [];
  for (const cf of opts.customFoods) {
    if (cf.deleted_at || !matches(cf.name)) continue;
    const hit: FoodSearchHit = {
      id: cf.id,
      source: cf.is_favorite ? 'favorite' : 'custom',
      name: cf.name,
      servingDesc: cf.serving_desc,
      gramsPerServing: 100,
      kcal: cf.kcal,
      protein_g: cf.protein_g,
      carbs_g: cf.carbs_g,
      fat_g: cf.fat_g,
    };
    if (cf.is_favorite) favHits.push(hit);
    else customHits.push(hit);
  }

  // 2. Enabled cuisine packs only (none enabled by default)
  const packItems =
    opts.enabledCuisinePacks && opts.enabledCuisinePacks.length > 0
      ? getEnabledPackPresets(opts.enabledCuisinePacks, opts.presetOverrides)
      : (opts.ethiopianPresets ?? []).map((p) => ({ ...p, packId: 'ethiopian_eritrean' as CuisinePackId }));

  const cuisineHits: FoodSearchHit[] = [];
  for (const ep of packItems) {
    if (!matches(ep.name)) continue;
    cuisineHits.push({
      id: ep.id,
      source: 'cuisine',
      packId: ep.packId,
      name: ep.name,
      servingDesc: ep.servingDesc,
      gramsPerServing: 100,
      kcal: ep.typical.kcal,
      protein_g: ep.typical.protein_g,
      carbs_g: ep.typical.carbs_g,
      fat_g: ep.typical.fat_g,
      isEstimate: ep.source === 'estimate',
    });
  }

  // 3. Global USDA base
  const usdaHits: FoodSearchHit[] = [];
  for (const row of opts.usdaRows) {
    if (!matches(row[2])) continue;
    const firstPortion = row[7]?.[0];
    usdaHits.push({
      id: `usda-${row[0]}`,
      source: 'usda',
      name: row[2],
      servingDesc: firstPortion ? `${firstPortion[0]} (${firstPortion[1]} g)` : '100 g',
      gramsPerServing: firstPortion ? firstPortion[1] : 100,
      kcal: row[3],
      protein_g: row[4],
      carbs_g: row[5],
      fat_g: row[6],
    });
    if (usdaHits.length >= limit) break;
  }

  return assertUniqueKeys(
    [...recentHits, ...favHits, ...customHits, ...cuisineHits, ...usdaHits],
    (h) => `${h.source}:${h.id}`,
    'rankLocalFoodHits',
  ).slice(0, limit);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 8000,
): Promise<Response> {
  const ctrl = new AbortController();
  const externalSignal = init.signal;
  const onAbort = () => ctrl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) ctrl.abort();
    else externalSignal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

export async function lookupOpenFoodFactsBarcode(
  barcode: string,
  signal?: AbortSignal,
): Promise<FoodSearchHit | null> {
  const clean = barcode.trim();
  if (!clean) return null;

  const cacheKey = `off_barcode_${clean}`;
  const cached = await idbGet<{ key: string; value: FoodSearchHit }>('meta', cacheKey);
  if (cached?.value) return cached.value;

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json`;
  let res: Response;
  try {
    res = await fetchWithTimeout(url, {
      signal,
      headers: { 'User-Agent': `${APP_NAME}/1.0 (https://gainline.app)` },
    });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const data = (await res.json()) as {
    status?: number;
    product?: {
      product_name?: string;
      serving_size?: string;
      nutriments?: Record<string, number>;
    };
  };
  if (data.status !== 1 || !data.product?.product_name) return null;

  const n = data.product.nutriments ?? {};
  const kcal = Math.round(Number(n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0));
  const hit: FoodSearchHit = {
    id: `off-${clean}`,
    source: 'openfoodfacts',
    name: data.product.product_name,
    servingDesc: data.product.serving_size || '100 g',
    gramsPerServing: 100,
    kcal,
    protein_g: Number((n.proteins_100g ?? 0).toFixed(1)),
    carbs_g: Number((n.carbohydrates_100g ?? 0).toFixed(1)),
    fat_g: Number((n.fat_100g ?? 0).toFixed(1)),
    barcode: clean,
  };
  await idbPut('meta', { key: cacheKey, value: hit });
  return hit;
}

export async function searchOpenFoodFactsText(
  query: string,
  signal?: AbortSignal,
  countryCode?: string,
): Promise<FoodSearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const cc = (countryCode || 'world').toLowerCase();
  const cacheKey = `off_search_${cc}_${q.toLowerCase()}`;
  const cached = await idbGet<{ key: string; value: FoodSearchHit[] }>('meta', cacheKey);
  if (cached?.value) return cached.value;

  const ccParam = countryCode ? `&cc=${encodeURIComponent(countryCode.toLowerCase())}` : '';
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=10${ccParam}`;
  let res: Response;
  try {
    res = await fetchWithTimeout(url, {
      signal,
      headers: { 'User-Agent': `${APP_NAME}/1.0 (https://gainline.app)` },
    });
  } catch {
    return [];
  }
  if (!res.ok) return [];
  const data = (await res.json()) as {
    products?: Array<{
      code?: string;
      product_name?: string;
      serving_size?: string;
      nutriments?: Record<string, number>;
    }>;
  };
  const hits: FoodSearchHit[] = (data.products ?? [])
    .filter((p) => p.product_name)
    .map((p, idx) => {
      const n = p.nutriments ?? {};
      return {
        id: `off-${p.code || `${idx}-${p.product_name}`}`,
        source: 'openfoodfacts' as const,
        name: p.product_name!,
        servingDesc: p.serving_size || '100 g',
        gramsPerServing: 100,
        kcal: Math.round(Number(n['energy-kcal_100g'] ?? 0)),
        protein_g: Number((n.proteins_100g ?? 0).toFixed(1)),
        carbs_g: Number((n.carbohydrates_100g ?? 0).toFixed(1)),
        fat_g: Number((n.fat_100g ?? 0).toFixed(1)),
        barcode: p.code,
      };
    });
  await idbPut('meta', { key: cacheKey, value: hits });
  return hits;
}
