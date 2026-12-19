import type { ExerciseMediaItem, ExerciseRecord } from '#lib/exercises/types';

export interface MediaPlaybackPlan {
  mode: 'video' | 'frames' | 'image' | 'muscle-map';
  primaryUrl?: string;
  posterUrl?: string;
  endFrameUrl?: string;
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
 * Provider-agnostic media resolver. All UI components read media strictly through `/lib/media`.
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

  const video = candidates.find((m) => m.type === 'mp4' || m.type === 'webm');
  if (video && !isDataSaverEnabled()) {
    return {
      mode: 'video',
      primaryUrl: video.url,
      posterUrl: video.posterUrl,
      attributionText: video.attributionText,
      commercialOk: video.commercialOk,
      startPaused,
    };
  }

  const image = candidates.find((m) => m.type === 'image' || m.type === 'gif');
  if (image) {
    return {
      mode: image.endFrameUrl ? 'frames' : 'image',
      primaryUrl: image.url,
      endFrameUrl: image.endFrameUrl,
      attributionText: image.attributionText,
      commercialOk: image.commercialOk,
      startPaused,
    };
  }

  return {
    mode: 'muscle-map',
    commercialOk: true,
    startPaused: true,
  };
}
