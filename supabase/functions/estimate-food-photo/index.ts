// Supabase Edge Function: estimate-food-photo
// Uses Qwen vision models with Groq as primary and OpenRouter as fallback.
// API keys are stored exclusively in Supabase Edge Function secrets (GROQ_API_KEY, OPENROUTER_API_KEY).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  estimateWithQwenProviders,
  ProviderCallError,
  type QwenProviderConfig,
} from './providers.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MAX_BASE64_BYTES = 2_600_000;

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
    const groqKey = Deno.env.get('GROQ_API_KEY');
    const openrouterKey = Deno.env.get('OPENROUTER_API_KEY');
    const groqModel = Deno.env.get('GROQ_QWEN_MODEL') || 'qwen/qwen3.8-27b';
    const openrouterModel =
      Deno.env.get('OPENROUTER_QWEN_MODEL') || 'qwen/qwen2.5-vl-72b-instruct:free';
    const dailyLimit = Math.max(1, Number(Deno.env.get('QWEN_DAILY_LIMIT') || '20'));

    if (!url || !anonKey || !serviceKey) {
      return jsonResponse({ error: 'Server authentication environment is not configured.' }, 500);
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

    const groqCfg: QwenProviderConfig | null = groqKey
      ? {
          id: 'groq',
          apiKey: groqKey,
          model: groqModel,
          baseUrl: 'https://api.groq.com/openai/v1',
          timeoutMs: 18_000,
        }
      : null;

    const openrouterCfg: QwenProviderConfig | null = openrouterKey
      ? {
          id: 'openrouter',
          apiKey: openrouterKey,
          model: openrouterModel,
          baseUrl: 'https://openrouter.ai/api/v1',
          timeoutMs: 22_000,
        }
      : null;

    const result = await estimateWithQwenProviders(
      { groq: groqCfg, openrouter: openrouterCfg },
      {
        imageBase64,
        dishNames: body.dishNames,
        injeraCount: body.injeraCount,
        oilLevel: body.oilLevel,
        roundUpUncertain: body.roundUpUncertain,
      },
    );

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
      status: result.status,
      items: result.items,
      assumptions: result.assumptions,
      model: result.model,
      provider: result.provider,
      fallbackUsed: result.fallbackUsed,
      usage: { used: nextCount, limit: dailyLimit },
    });
  } catch (err) {
    console.error('[estimate-food-photo] Error:', err instanceof Error ? err.message : err);
    if (err instanceof ProviderCallError) {
      const safeMessage =
        err.status === 429
          ? 'AI Food Estimator is temporarily busy. Please try again in a moment.'
          : err.status === 503
            ? 'AI Food Estimator is temporarily unavailable. Please try again shortly.'
            : 'Could not analyze this photo right now. Please try again.';
      return jsonResponse({ error: safeMessage }, err.status);
    }
    return jsonResponse(
      { error: 'Could not analyze this photo right now. Please try again.' },
      500,
    );
  }
});
