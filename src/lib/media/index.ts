import type { ExerciseMediaItem, ExerciseRecord } from '#lib/exercises/types';

export interface MediaPlaybackPlan {
  mode: 'frames' | 'image' | 'muscle-map';
  frames: string[];
  posterUrl?: string;
  attributionText?: string;
  commercialOk: boolean;
  startPaused: boolean;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isDataSaverEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * Provider-agnostic media resolver. Reads self-hosted Free Exercise DB WebP frames
 * and falls back cleanly to MuscleMap when an exercise has no images.
 */
export function resolveExerciseMedia(
  exercise: Pick<ExerciseRecord, 'media'>,
  options?: { allowUnverified?: boolean },
): MediaPlaybackPlan {
  const allowUnverified = options?.allowUnverified ?? true;
  const candidates: ExerciseMediaItem[] = exercise.media.filter(
    (m) => allowUnverified || m.commercialOk,
  );
  const startPaused = prefersReducedMotion() || isDataSaverEnabled();
  const frames = candidates.map((c) => c.url).filter(Boolean);

  if (frames.length >= 2) {
    return {
      mode: 'frames',
      frames,
      posterUrl: candidates[0]?.posterUrl,
      attributionText: candidates[0]?.attributionText,
      commercialOk: candidates.every((c) => c.commercialOk),
      startPaused,
    };
  }

  if (frames.length === 1) {
    return {
      mode: 'image',
      frames,
      posterUrl: candidates[0]?.posterUrl,
      attributionText: candidates[0]?.attributionText,
      commercialOk: Boolean(candidates[0]?.commercialOk),
      startPaused: true,
    };
  }

  return {
    mode: 'muscle-map',
    frames: [],
    commercialOk: true,
    startPaused: true,
  };
}
