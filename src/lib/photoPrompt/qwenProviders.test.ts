import { describe, expect, it, vi } from 'vitest';
import {
  estimateWithQwenProviders,
  ProviderCallError,
  type QwenProviderConfig,
} from '../../../supabase/functions/estimate-food-photo/providers';

const groqCfg: QwenProviderConfig = {
  id: 'groq',
  apiKey: 'groq-test-key',
  model: 'qwen/qwen3.8-27b',
  baseUrl: 'https://api.groq.com/openai/v1',
  timeoutMs: 200,
};

const openrouterCfg: QwenProviderConfig = {
  id: 'openrouter',
  apiKey: 'or-test-key',
  model: 'qwen/qwen2.5-vl-72b-instruct:free',
  baseUrl: 'https://openrouter.ai/api/v1',
  timeoutMs: 200,
};

const sampleInput = {
  imageBase64: 'data:image/jpeg;base64,/9j/4AAQ',
  oilLevel: 'typical' as const,
};

function okResponse(payload: unknown) {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: JSON.stringify(payload) } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

describe('Groq + OpenRouter Qwen photo provider orchestration', () => {
  it('uses Groq as primary when available and succeeds without calling OpenRouter', async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
      okResponse({
        items: [
          {
            name: 'Shiro Wat',
            portion_description: '1 cup',
            ingredients: ['chickpea flour', 'berbere'],
            calories: 280,
            protein_g: 12,
            carbs_g: 30,
            fat_g: 12,
            confidence: 'medium',
          },
        ],
        assumptions: 'Typical oil level assumed',
      }),
    );

    const res = await estimateWithQwenProviders(
      { groq: groqCfg, openrouter: openrouterCfg },
      sampleInput,
      fetchMock as unknown as typeof fetch,
    );

    expect(res.provider).toBe('groq');
    expect(res.model).toBe('qwen/qwen3.8-27b');
    expect(res.fallbackUsed).toBe(false);
    expect(res.items[0].name).toBe('Shiro Wat');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('api.groq.com');
    const groqBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(groqBody.model).toBe('qwen/qwen3.8-27b');
    expect(groqBody.response_format).toEqual({ type: 'json_object' });
    expect(groqBody.messages[1].content[1]).toEqual({
      type: 'image_url',
      image_url: { url: sampleInput.imageBase64 },
    });
  });

  it('falls back to OpenRouter when Groq returns 429 rate limit or 503 temporary failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(
        okResponse({
          items: [
            {
              name: 'Grilled Chicken',
              portion_description: '150g',
              ingredients: ['chicken breast'],
              calories: 245,
              protein_g: 46,
              carbs_g: 0,
              fat_g: 5,
              confidence: 'high',
            },
          ],
          assumptions: 'No added sauce',
        }),
      );

    const res = await estimateWithQwenProviders(
      { groq: groqCfg, openrouter: openrouterCfg },
      sampleInput,
      fetchMock as unknown as typeof fetch,
    );

    expect(res.provider).toBe('openrouter');
    expect(res.model).toBe('qwen/qwen2.5-vl-72b-instruct:free');
    expect(res.fallbackUsed).toBe(true);
    expect(res.items[0].name).toBe('Grilled Chicken');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('api.groq.com');
    expect(String(fetchMock.mock.calls[1][0])).toContain('openrouter.ai');
    const orBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(orBody.model).toBe('qwen/qwen2.5-vl-72b-instruct:free');
    expect(orBody.response_format).toEqual({ type: 'json_object' });
    expect(orBody.messages[1].content[1]).toEqual({
      type: 'image_url',
      image_url: { url: sampleInput.imageBase64 },
    });
  });

  it('falls back to OpenRouter when Groq times out (AbortError)', async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url).includes('api.groq.com')) {
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      }
      return okResponse({
        items: [
          {
            name: 'Injera',
            portion_description: '1 piece',
            ingredients: ['teff'],
            calories: 190,
            protein_g: 5,
            carbs_g: 38,
            fat_g: 1,
            confidence: 'medium',
          },
        ],
        assumptions: 'Standard teff injera',
      });
    });

    const res = await estimateWithQwenProviders(
      { groq: { ...groqCfg, timeoutMs: 20 }, openrouter: openrouterCfg },
      sampleInput,
      fetchMock as unknown as typeof fetch,
    );

    expect(res.provider).toBe('openrouter');
    expect(res.fallbackUsed).toBe(true);
    expect(res.items[0].name).toBe('Injera');
  });

  it('throws 503 when neither GROQ_API_KEY nor OPENROUTER_API_KEY is configured', async () => {
    await expect(
      estimateWithQwenProviders({ groq: null, openrouter: null }, sampleInput),
    ).rejects.toMatchObject({ status: 503 } satisfies Partial<ProviderCallError>);
  });
});
