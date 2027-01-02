export type PhotoProviderId = 'groq' | 'openrouter';

export interface QwenProviderConfig {
  id: PhotoProviderId;
  apiKey: string;
  model: string;
  baseUrl: string;
  timeoutMs?: number;
}

export interface QwenEstimationInput {
  imageBase64: string;
  dishNames?: string;
  injeraCount?: number | null;
  oilLevel?: 'low' | 'typical' | 'high';
  roundUpUncertain?: boolean;
}

export interface QwenEstimatedItem {
  name: string;
  portion_description: string;
  ingredients: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: 'low' | 'medium' | 'high';
}

export interface QwenEstimationResult {
  items: QwenEstimatedItem[];
  assumptions: string;
  model: string;
  provider: PhotoProviderId;
  fallbackUsed: boolean;
}

export class ProviderCallError extends Error {
  status: number;
  retryable: boolean;
  provider: PhotoProviderId;

  constructor(provider: PhotoProviderId, status: number, message: string, retryable: boolean) {
    super(message);
    this.provider = provider;
    this.status = status;
    this.retryable = retryable;
  }
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function isRetryableProviderStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

function buildSystemPrompt(): string {
  return [
    'You are a nutrition analyst inside TrackFuel.',
    'Identify every food item, key ingredients, and estimated portion size visible in the meal photo.',
    'Return ONLY valid JSON matching this exact schema (no markdown, no extra commentary):',
    '{',
    '  "items": [',
    '    {',
    '      "name": "Concise food name",',
    '      "portion_description": "Estimated portion (e.g. 1 cup / 180g)",',
    '      "ingredients": ["ingredient 1", "ingredient 2"],',
    '      "calories": 0,',
    '      "protein_g": 0,',
    '      "carbs_g": 0,',
    '      "fat_g": 0,',
    '      "confidence": "low" | "medium" | "high"',
    '    }',
    '  ],',
    '  "assumptions": "Brief summary of portion/oil assumptions and uncertainties"',
    '}',
  ].join('\n');
}

function buildUserContext(input: QwenEstimationInput): string {
  const lines: string[] = [];
  if (input.dishNames?.trim()) {
    lines.push(`User dish hint: ${input.dishNames.trim().slice(0, 200)}`);
  }
  if (typeof input.injeraCount === 'number' && input.injeraCount > 0) {
    lines.push(`Injera pieces: ${input.injeraCount}`);
  }
  lines.push(`Cooking oil / butter level: ${input.oilLevel ?? 'typical'}`);
  if (input.roundUpUncertain !== false) {
    lines.push('Round uncertain calorie/fat estimates slightly UP rather than underestimating.');
  }
  return `Analyze this meal photo and return structured nutrition estimates.\n${lines.join('\n')}`;
}

function normalizeItems(rawItems: unknown[]): QwenEstimatedItem[] {
  return rawItems.slice(0, 15).map((entry) => {
    const raw = (entry ?? {}) as Record<string, unknown>;
    return {
      name: String(raw.name ?? 'Estimated food').trim() || 'Estimated food',
      portion_description: String(raw.portion_description ?? '1 serving').trim() || '1 serving',
      ingredients: Array.isArray(raw.ingredients)
        ? raw.ingredients.map((x) => String(x).trim()).filter(Boolean).slice(0, 8)
        : [],
      calories: Math.max(0, Math.round(Number(raw.calories) || 0)),
      protein_g: Math.max(0, Math.round(Number(raw.protein_g) || 0)),
      carbs_g: Math.max(0, Math.round(Number(raw.carbs_g) || 0)),
      fat_g: Math.max(0, Math.round(Number(raw.fat_g) || 0)),
      confidence:
        raw.confidence === 'high' || raw.confidence === 'medium' || raw.confidence === 'low'
          ? raw.confidence
          : 'low',
    };
  });
}

export async function callQwenVisionProvider(
  cfg: QwenProviderConfig,
  input: QwenEstimationInput,
  fetchFn: typeof fetch = fetch,
): Promise<{ items: QwenEstimatedItem[]; assumptions: string; model: string }> {
  const timeoutMs = cfg.timeoutMs ?? 20_000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${cfg.apiKey}`,
    'Content-Type': 'application/json',
  };
  if (cfg.id === 'openrouter') {
    headers['HTTP-Referer'] = 'https://trackfuel-fit.vercel.app';
    headers['X-Title'] = 'TrackFuel';
  }

  let res: Response;
  try {
    res = await fetchFn(`${cfg.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers,
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          {
            role: 'user',
            content: [
              { type: 'text', text: buildUserContext(input) },
              { type: 'image_url', image_url: { url: input.imageBase64 } },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new ProviderCallError(
      cfg.id,
      isAbort ? 408 : 503,
      isAbort
        ? `${cfg.id} request timed out after ${Math.round(timeoutMs / 1000)}s.`
        : `${cfg.id} network error: ${err instanceof Error ? err.message : 'unavailable'}`,
      true,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new ProviderCallError(
      cfg.id,
      res.status,
      `${cfg.id} returned ${res.status}: ${errText.slice(0, 160)}`,
      isRetryableProviderStatus(res.status),
    );
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const rawContent = json.choices?.[0]?.message?.content;
  const textContent = Array.isArray(rawContent)
    ? rawContent.map((c) => c.text ?? '').join('\n')
    : String(rawContent ?? '');

  const parsed = extractJsonObject(textContent);
  if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
    throw new ProviderCallError(
      cfg.id,
      422,
      `${cfg.id} did not return structured food items.`,
      true,
    );
  }

  return {
    items: normalizeItems(parsed.items),
    assumptions: String(parsed.assumptions ?? '').trim(),
    model: cfg.model,
  };
}

/**
 * Estimates meal nutrition using Groq as primary and OpenRouter as fallback
 * on rate limits (429), timeouts, network errors, or temporary provider failures.
 */
export async function estimateWithQwenProviders(
  providers: {
    groq?: QwenProviderConfig | null;
    openrouter?: QwenProviderConfig | null;
  },
  input: QwenEstimationInput,
  fetchFn: typeof fetch = fetch,
): Promise<QwenEstimationResult> {
  const chain: QwenProviderConfig[] = [];
  if (providers.groq?.apiKey) chain.push(providers.groq);
  if (providers.openrouter?.apiKey) chain.push(providers.openrouter);

  if (chain.length === 0) {
    throw new ProviderCallError(
      'groq',
      503,
      'Photo estimation is not configured on the server yet (missing GROQ_API_KEY / OPENROUTER_API_KEY).',
      false,
    );
  }

  let lastErr: ProviderCallError | null = null;
  for (let i = 0; i < chain.length; i++) {
    const cfg = chain[i];
    try {
      const out = await callQwenVisionProvider(cfg, input, fetchFn);
      return {
        ...out,
        provider: cfg.id,
        fallbackUsed: i > 0 || (cfg.id === 'openrouter' && !providers.groq?.apiKey),
      };
    } catch (err) {
      const pErr =
        err instanceof ProviderCallError
          ? err
          : new ProviderCallError(cfg.id, 500, String(err), true);
      lastErr = pErr;
      const hasNext = i + 1 < chain.length;
      if (!hasNext || !pErr.retryable) {
        throw pErr;
      }
    }
  }

  throw lastErr ?? new ProviderCallError('groq', 503, 'All Qwen providers failed.', false);
}
