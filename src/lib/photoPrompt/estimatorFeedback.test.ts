import { describe, expect, it } from 'vitest';
import {
  GENERIC_ESTIMATOR_ERROR,
  NO_FOOD_MESSAGE,
  resolveEstimatorResponse,
  sanitizeEstimatorError,
  UNCLEAR_IMAGE_MESSAGE,
} from './estimatorFeedback';

describe('AI Food Estimator user-facing error handling', () => {
  it('shows polite non-food message when status is no_food or items are empty', () => {
    const noFood = resolveEstimatorResponse({
      status: 'no_food',
      items: [],
      assumptions: 'No recognizable food in image',
      usage: { used: 1, limit: 20 },
    });
    expect(noFood).toEqual({
      ok: false,
      reason: 'no_food',
      message: NO_FOOD_MESSAGE,
      usage: { used: 1, limit: 20 },
    });

    const emptyItems = resolveEstimatorResponse({ items: [] });
    expect(emptyItems.ok).toBe(false);
    if (!emptyItems.ok) {
      expect(emptyItems.message).toBe(NO_FOOD_MESSAGE);
    }
  });

  it('shows polite unclear-image message when image is blurry, dark, or unrecognizable', () => {
    const unclear = resolveEstimatorResponse({
      status: 'unclear',
      items: [],
      assumptions: 'Image too dark',
    });
    expect(unclear).toEqual({
      ok: false,
      reason: 'unclear',
      message: UNCLEAR_IMAGE_MESSAGE,
      usage: undefined,
    });
  });

  it('hides raw API, JSON, provider names, and technical HTTP errors', () => {
    const fnErrRes = resolveEstimatorResponse(null, {
      message: 'Edge Function returned a non-2xx status code',
    });
    expect(fnErrRes.ok).toBe(false);
    if (!fnErrRes.ok) {
      expect(fnErrRes.message).toBe(GENERIC_ESTIMATOR_ERROR);
      expect(fnErrRes.message).not.toMatch(/edge function|non-2xx|qwen|groq|openrouter/i);
    }

    expect(sanitizeEstimatorError('groq returned 422: {"error":"SyntaxError: Unexpected token"}')).toBe(
      GENERIC_ESTIMATOR_ERROR,
    );
    expect(sanitizeEstimatorError('OpenRouter 503 service unavailable')).toBe(
      GENERIC_ESTIMATOR_ERROR,
    );
  });

  it('preserves quota limit and offline messages cleanly', () => {
    expect(
      sanitizeEstimatorError(
        'Daily photo estimation limit reached (20/day). Use the External AI Prompt option or try again tomorrow.',
      ),
    ).toContain('Daily photo estimation limit reached');

    expect(sanitizeEstimatorError('Failed to fetch')).toContain('Network unavailable');
  });
});
