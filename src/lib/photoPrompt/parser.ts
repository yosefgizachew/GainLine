import {
  array,
  literal,
  minLength,
  minValue,
  number,
  object,
  pipe,
  safeParse,
  string,
  trim,
  union,
} from 'valibot';
import type { PhotoParseResult } from './types';

const PhotoItemSchema = object({
  name: pipe(string(), trim(), minLength(1, 'Each item must have a name.')),
  portion_description: pipe(
    string(),
    trim(),
    minLength(1, 'Each item must have a portion_description.'),
  ),
  calories: pipe(number(), minValue(0, 'Calories cannot be negative.')),
  protein_g: pipe(number(), minValue(0, 'protein_g cannot be negative.')),
  carbs_g: pipe(number(), minValue(0, 'carbs_g cannot be negative.')),
  fat_g: pipe(number(), minValue(0, 'fat_g cannot be negative.')),
  confidence: union([literal('low'), literal('medium'), literal('high')]),
});

const PhotoMealSchema = object({
  items: pipe(
    array(PhotoItemSchema),
    minLength(1, 'Response must include at least one food item.'),
  ),
  assumptions: string(),
});

/**
 * Extracts JSON even if the AI wrapped it in ```json ... ``` markdown fences
 * or added brief leading/trailing text.
 */
function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

function tryParseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return { ok: true, value: JSON.parse(text.slice(start, end + 1)) };
      } catch {
        return { ok: false };
      }
    }
    return { ok: false };
  }
}

export function parsePhotoJson(rawInput: string): PhotoParseResult {
  const cleaned = stripCodeFences(rawInput);
  if (!cleaned) {
    return { ok: false, error: 'Paste the JSON response from your AI chat.' };
  }

  const parsedJson = tryParseJson(cleaned);
  if (!parsedJson.ok) {
    return {
      ok: false,
      error:
        'Could not parse JSON. Make sure you copied the full { "items": [...], "assumptions": "..." } response.',
    };
  }

  const validated = safeParse(PhotoMealSchema, parsedJson.value);
  if (!validated.success) {
    const first = validated.issues[0];
    const path =
      first?.path
        ?.map((p) => p.key)
        .filter((k) => k !== undefined)
        .join('.') ?? '';
    const detail = first?.message ?? 'Invalid schema.';
    return {
      ok: false,
      error: path ? `Invalid field "${path}": ${detail}` : detail,
    };
  }

  return {
    ok: true,
    data: {
      items: validated.output.items.map((item) => ({
        ...item,
        calories: Math.round(item.calories),
        protein_g: Math.round(item.protein_g * 10) / 10,
        carbs_g: Math.round(item.carbs_g * 10) / 10,
        fat_g: Math.round(item.fat_g * 10) / 10,
      })),
      assumptions: validated.output.assumptions.trim(),
    },
  };
}
