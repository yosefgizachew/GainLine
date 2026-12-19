import type { PhotoPromptOptions } from './types';

const OIL_NOTES = {
  low: 'low oil / minimal niter kibbeh (light home-style or fasting prep)',
  typical: 'typical restaurant/home oil and niter kibbeh',
  high: 'high oil / generous niter kibbeh (rich restaurant-style prep)',
} as const;

export function buildPhotoPrompt(options: PhotoPromptOptions = {}): string {
  const dishNames = options.dishNames?.trim();
  const injeraCount =
    options.injeraCount !== null &&
    options.injeraCount !== undefined &&
    Number.isFinite(options.injeraCount) &&
    options.injeraCount >= 0
      ? options.injeraCount
      : null;
  const oilLevel = options.oilLevel ?? 'typical';
  const roundUp = options.roundUpUncertain ?? true;

  const contextLines: string[] = [];
  if (dishNames) {
    contextLines.push(`- Dish names: ${dishNames}`);
  }
  if (injeraCount !== null) {
    contextLines.push(`- Number of injera pieces: ${injeraCount}`);
  }
  contextLines.push(`- Cooking oil / niter kibbeh level: ${OIL_NOTES[oilLevel]}`);
  if (roundUp) {
    contextLines.push(
      '- Portion rule: round uncertain amounts UP (especially cooking oil, butter/niter kibbeh, sauces, and dense carbs).',
    );
  }

  return [
    'Analyze the meal in this photo and estimate its nutrition.',
    '',
    'Context:',
    ...contextLines,
    '',
    'Return ONLY valid JSON with no markdown, no code fences, and no extra commentary. Use this exact schema:',
    '{',
    '  "items": [',
    '    {',
    '      "name": "string",',
    '      "portion_description": "string",',
    '      "calories": number,',
    '      "protein_g": number,',
    '      "carbs_g": number,',
    '      "fat_g": number,',
    '      "confidence": "low" | "medium" | "high"',
    '    }',
    '  ],',
    '  "assumptions": "string"',
    '}',
  ].join('\n');
}
