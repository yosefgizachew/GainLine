import type { ParsedPhotoItem } from './types';

export const NO_FOOD_MESSAGE =
  "We couldn't identify any food in this image. Please upload or take a clear photo of your food.";

export const UNCLEAR_IMAGE_MESSAGE =
  "We couldn't identify the food clearly. Try another photo with better lighting and the food visible.";

export const GENERIC_ESTIMATOR_ERROR =
  "We couldn't analyze this photo right now. Please try again.";

export interface EstimatorPayload {
  status?: 'ok' | 'no_food' | 'unclear';
  error?: string;
  items?: ParsedPhotoItem[];
  assumptions?: string;
  usage?: { used: number; limit: number };
}

export type ResolvedEstimatorResult =
  | {
      ok: true;
      items: ParsedPhotoItem[];
      assumptions: string;
      usage?: { used: number; limit: number };
    }
  | {
      ok: false;
      reason: 'no_food' | 'unclear' | 'error';
      message: string;
      usage?: { used: number; limit: number };
    };

function containsTechnicalDetails(msg: string): boolean {
  const low = msg.toLowerCase();
  return (
    low.includes('qwen') ||
    low.includes('groq') ||
    low.includes('openrouter') ||
    low.includes('edge function') ||
    low.includes('non-2xx') ||
    low.includes('json') ||
    low.includes('syntaxerror') ||
    low.includes('typeerror') ||
    low.includes('422') ||
    low.includes('500') ||
    low.includes('502') ||
    low.includes('503') ||
    msg.includes('{')
  );
}

export function sanitizeEstimatorError(rawMessage?: string | null): string {
  const msg = (rawMessage ?? '').trim();
  if (!msg) return GENERIC_ESTIMATOR_ERROR;
  const low = msg.toLowerCase();

  if (low.includes('daily photo estimation limit reached')) {
    return msg;
  }
  if (low.includes('too large')) {
    return 'This photo is too large. Please choose a smaller image.';
  }
  if (low.includes('sign in') || low.includes('unauthorized') || low.includes('jwt')) {
    return 'Please sign in again to use AI Food Estimator.';
  }
  if (low.includes('offline') || low.includes('failed to fetch') || low.includes('network')) {
    return 'Network unavailable. Reconnect or switch to External AI Prompt.';
  }
  if (low.includes('429') || low.includes('rate limit') || low.includes('temporarily busy')) {
    return 'AI Food Estimator is temporarily busy. Please try again in a moment.';
  }
  if (containsTechnicalDetails(msg)) {
    return GENERIC_ESTIMATOR_ERROR;
  }
  return msg;
}

export function resolveEstimatorResponse(
  data: unknown,
  fnErr?: { message?: string } | null,
): ResolvedEstimatorResult {
  const payload = (data ?? null) as EstimatorPayload | null;
  const usage = payload?.usage;

  if (fnErr) {
    return {
      ok: false,
      reason: 'error',
      message: sanitizeEstimatorError(payload?.error ?? fnErr.message),
      usage,
    };
  }

  if (!payload) {
    return {
      ok: false,
      reason: 'error',
      message: GENERIC_ESTIMATOR_ERROR,
    };
  }

  if (payload.status === 'no_food') {
    return {
      ok: false,
      reason: 'no_food',
      message: NO_FOOD_MESSAGE,
      usage,
    };
  }

  if (payload.status === 'unclear') {
    return {
      ok: false,
      reason: 'unclear',
      message: UNCLEAR_IMAGE_MESSAGE,
      usage,
    };
  }

  if (payload.error) {
    return {
      ok: false,
      reason: 'error',
      message: sanitizeEstimatorError(payload.error),
      usage,
    };
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return {
      ok: false,
      reason: 'no_food',
      message: NO_FOOD_MESSAGE,
      usage,
    };
  }

  return {
    ok: true,
    items: payload.items,
    assumptions: payload.assumptions ?? '',
    usage,
  };
}
