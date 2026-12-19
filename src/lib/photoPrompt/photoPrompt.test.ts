import { describe, expect, it } from 'vitest';
import { buildPhotoPrompt, parsePhotoJson } from './index';

describe('buildPhotoPrompt', () => {
  it('includes optional dish names, injera count, oil level, and round-up rule', () => {
    const prompt = buildPhotoPrompt({
      dishNames: 'Shiro, Misir Wat, Gomen',
      injeraCount: 2,
      oilLevel: 'high',
      roundUpUncertain: true,
    });

    expect(prompt).toContain('Dish names: Shiro, Misir Wat, Gomen');
    expect(prompt).toContain('Number of injera pieces: 2');
    expect(prompt).toContain('high oil / generous niter kibbeh');
    expect(prompt).toContain('round uncertain amounts UP');
    expect(prompt).toContain('"assumptions"');
    expect(prompt).toContain('Return ONLY valid JSON');
  });

  it('omits dish names and injera count when not provided and respects roundUpUncertain=false', () => {
    const prompt = buildPhotoPrompt({
      oilLevel: 'low',
      roundUpUncertain: false,
    });

    expect(prompt).not.toContain('Dish names:');
    expect(prompt).not.toContain('Number of injera pieces:');
    expect(prompt).toContain('low oil / minimal niter kibbeh');
    expect(prompt).not.toContain('round uncertain amounts UP');
  });
});

describe('parsePhotoJson', () => {
  const validPayload = {
    items: [
      {
        name: 'Injera',
        portion_description: '1.5 large pieces',
        calories: 210,
        protein_g: 7.5,
        carbs_g: 42,
        fat_g: 1.5,
        confidence: 'medium',
      },
      {
        name: 'Shiro Wat',
        portion_description: '1 cup (~220g)',
        calories: 280,
        protein_g: 11,
        carbs_g: 26,
        fat_g: 14,
        confidence: 'low',
      },
    ],
    assumptions: 'Assumed typical restaurant oil level and standard 12-inch teff injera.',
  };

  it('parses clean JSON strictly', () => {
    const res = parsePhotoJson(JSON.stringify(validPayload));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.items).toHaveLength(2);
      expect(res.data.items[0].name).toBe('Injera');
      expect(res.data.assumptions).toContain('typical restaurant oil');
    }
  });

  it('tolerates markdown ```json code fences and prose wrappers', () => {
    const fenced = `Here is the meal estimate:\n\`\`\`json\n${JSON.stringify(validPayload, null, 2)}\n\`\`\`\nHope this helps!`;
    const res = parsePhotoJson(fenced);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.items).toHaveLength(2);
    }
  });

  it('tolerates plain ``` code fences', () => {
    const fenced = `\`\`\`\n${JSON.stringify(validPayload)}\n\`\`\``;
    const res = parsePhotoJson(fenced);
    expect(res.ok).toBe(true);
  });

  it('returns friendly errors for empty input, invalid JSON, negative numbers, and bad confidence', () => {
    expect(parsePhotoJson('   ').ok).toBe(false);

    const badJson = parsePhotoJson('{ items: [not valid] }');
    expect(badJson.ok).toBe(false);

    const negKcal = parsePhotoJson(
      JSON.stringify({
        items: [
          {
            name: 'Shiro',
            portion_description: '1 cup',
            calories: -50,
            protein_g: 10,
            carbs_g: 20,
            fat_g: 8,
            confidence: 'high',
          },
        ],
        assumptions: 'test',
      }),
    );
    expect(negKcal.ok).toBe(false);

    const badConfidence = parsePhotoJson(
      JSON.stringify({
        items: [
          {
            name: 'Shiro',
            portion_description: '1 cup',
            calories: 200,
            protein_g: 10,
            carbs_g: 20,
            fat_g: 8,
            confidence: 'certain',
          },
        ],
        assumptions: 'test',
      }),
    );
    expect(badConfidence.ok).toBe(false);

    const emptyItems = parsePhotoJson(JSON.stringify({ items: [], assumptions: 'none' }));
    expect(emptyItems.ok).toBe(false);
  });
});
