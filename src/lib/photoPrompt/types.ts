export type OilLevel = 'low' | 'typical' | 'high';
export type PhotoConfidence = 'low' | 'medium' | 'high';

export interface PhotoPromptOptions {
  dishNames?: string;
  injeraCount?: number | null;
  oilLevel?: OilLevel;
  roundUpUncertain?: boolean;
}

export interface ParsedPhotoItem {
  name: string;
  portion_description: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: PhotoConfidence;
}

export interface ParsedPhotoMeal {
  items: ParsedPhotoItem[];
  assumptions: string;
}

export type PhotoParseResult = { ok: true; data: ParsedPhotoMeal } | { ok: false; error: string };
