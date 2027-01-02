export type OilLevel = 'low' | 'typical' | 'high';
export type PhotoConfidence = 'low' | 'medium' | 'high';

export interface PhotoPromptOptions {
  dishNames?: string;
  injeraCount?: number | null;
  oilLevel?: OilLevel;
  roundUpUncertain?: boolean;
}

export interface CatalogFoodMatch {
  source: 'ethiopian' | 'usda' | 'custom';
  name: string;
  servingDesc: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface ParsedPhotoItem {
  name: string;
  portion_description: string;
  ingredients?: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: PhotoConfidence;
  catalogMatch?: CatalogFoodMatch | null;
}

export interface ParsedPhotoMeal {
  items: ParsedPhotoItem[];
  assumptions: string;
}

export type PhotoParseResult = { ok: true; data: ParsedPhotoMeal } | { ok: false; error: string };
