// Supabase Edge Function: estimate-food-photo
// Uses Alibaba Qwen vision model (DashScope OpenAI-compatible API) for meal photo estimation.
// API key is stored exclusively in Supabase Edge Function secrets (DASHSCOPE_API_KEY).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_BASE64_BYTES = 2_600_000; // ~2 MB image after client compression

interface EstimateRequest {
  imageBase64?: string;
  dishNames?: string;
  injeraCount?: number | null;
  oilLevel?: 'low' | 'typical' | 'high';
  roundUpUncertain?: boolean;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function extractJson(raw: string): Record<string, unknown> | null {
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Sign in to use in-app photo estimation.' }, 401);
    }

    const url = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const dashscopeKey = Deno.env.get('DASHSCOPE_API_KEY');
    const qwenModel = Deno.env.get('QWEN_MODEL') || 'qwen-vl-plus';
    const dashscopeBase =
      Deno.env.get('DASHSCOPE_BASE_URL') || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1';
    const dailyLimit = Math.max(1, Number(Deno.env.get('QWEN_DAILY_LIMIT') || '20'));

    if (!url || !anonKey || !serviceKey) {
      return jsonResponse({ error: 'Server authentication environment is not configured.' }, 500);
    }
    if (!dashscopeKey) {
      return jsonResponse(
        { error: 'Alibaba Qwen photo estimation is not configured on the server yet (missing DASHSCOPE_API_KEY).' },
        503,
      );
    }

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse({ error: 'Unauthorized session. Please sign in again.' }, 401);
    }
    const userId = userData.user.id;

    let body: EstimateRequest;
    try {
      body = (await req.json()) as EstimateRequest;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const imageBase64 = (body.imageBase64 ?? '').trim();
    if (!imageBase64 || !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(imageBase64)) {
      return jsonResponse({ error: 'Provide a valid compressed JPEG, PNG, or WebP image.' }, 400);
    }
    if (imageBase64.length > MAX_BASE64_BYTES) {
      return jsonResponse({ error: 'Image is too large after compression. Please choose a smaller photo.' }, 413);
    }

    // Enforce per-user daily usage limit
    const admin = createClient(url, serviceKey);
    const today = new Date().toISOString().slice(0, 10);
    const { data: usageRow } = await admin
      .from('photo_estimation_usage')
      .select('id, count')
      .eq('user_id', userId)
      .eq('usage_date', today)
      .maybeSingle();

    const currentCount = Number(usageRow?.count ?? 0);
    if (currentCount >= dailyLimit) {
      return jsonResponse(
        {
          error: `Daily photo estimation limit reached (${dailyLimit}/day). Use the External AI Prompt option or try again tomorrow.`,
          usage: { used: currentCount, limit: dailyLimit },
        },
        429,
      );
    }

    const contextLines: string[] = [];
    if (body.dishNames?.trim()) {
      contextLines.push(`User dish hint: ${body.dishNames.trim().slice(0, 200)}`);
    }
    if (typeof body.injeraCount === 'number' && body.injeraCount > 0) {
      contextLines.push(`Injera pieces: ${body.injeraCount}`);
    }
    contextLines.push(`Cooking oil / butter level: ${body.oilLevel ?? 'typical'}`);
    if (body.roundUpUncertain !== false) {
      contextLines.push('Round uncertain calorie/fat estimates slightly UP rather than underestimating.');
    }

    const systemPrompt = [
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

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25_000);
    let qwenRes: Response;
    try {
      qwenRes = await fetch(`${dashscopeBase.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          Authorization: `Bearer ${dashscopeKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: qwenModel,
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Analyze this meal photo and return structured nutrition estimates.\n${contextLines.join('\n')}`,
                },
                {
                  type: 'image_url',
                  image_url: { url: imageBase64 },
                },
              ],
            },
          ],
        }),
      });
    } finally {
      clearTimeout(timer);
    }

    if (!qwenRes.ok) {
      const errText = await qwenRes.text().catch(() => '');
      return jsonResponse(
        { error: `Qwen estimation failed (${qwenRes.status}). ${errText.slice(0, 160)}` },
        502,
      );
    }

    const qwenJson = (await qwenRes.json()) as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
    };
    const rawContent = qwenJson.choices?.[0]?.message?.content;
    const textContent = Array.isArray(rawContent)
      ? rawContent.map((c) => c.text ?? '').join('\n')
      : String(rawContent ?? '');

    const parsed = extractJson(textContent);
    if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
      return jsonResponse(
        { error: 'Qwen did not return structured food items. Try a clearer photo or add dish hints.' },
        422,
      );
    }

    const items = parsed.items.slice(0, 15).map((raw: Record<string, unknown>) => ({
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
    }));

    const nextCount = currentCount + 1;
    await admin.from('photo_estimation_usage').upsert(
      {
        ...(usageRow?.id ? { id: usageRow.id } : {}),
        user_id: userId,
        usage_date: today,
        count: nextCount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,usage_date' },
    );

    return jsonResponse({
      items,
      assumptions: String(parsed.assumptions ?? '').trim(),
      model: qwenModel,
      usage: { used: nextCount, limit: dailyLimit },
    });
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'Qwen request timed out. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Unexpected error';
    return jsonResponse({ error: msg }, 500);
  }
});
