import type { MuscleSlug } from '#lib/exercises/types';
import type { ExperienceLevel, VolumeLandmarkMap } from './types';

/**
 * Starting-point weekly hard-set volume landmarks (MV / MEV / MAV / MRV).
 * Informed by publicly described hypertrophy dose-response principles
 * (e.g., Schoenfeld et al. weekly set dose-response meta-analyses and
 * public MV/MEV/MAV/MRV training-volume frameworks).
 * These are conservative mid-range starting points—not fixed prescriptions—and
 * personalize over time from the user's recovery feedback.
 */
const BASE_INTERMEDIATE: VolumeLandmarkMap = {
  chest: { mv: 6, mev: 10, mav: 16, mrv: 22 },
  back: { mv: 8, mev: 10, mav: 18, mrv: 24 },
  shoulders: { mv: 6, mev: 8, mav: 16, mrv: 22 },
  biceps: { mv: 4, mev: 8, mav: 14, mrv: 20 },
  triceps: { mv: 4, mev: 6, mav: 14, mrv: 18 },
  forearms: { mv: 2, mev: 4, mav: 10, mrv: 16 },
  quads: { mv: 6, mev: 8, mav: 16, mrv: 20 },
  hamstrings: { mv: 4, mev: 6, mav: 12, mrv: 18 },
  glutes: { mv: 4, mev: 6, mav: 14, mrv: 20 },
  calves: { mv: 4, mev: 6, mav: 12, mrv: 18 },
  abs: { mv: 4, mev: 6, mav: 14, mrv: 20 },
  adductors: { mv: 2, mev: 4, mav: 10, mrv: 14 },
  abductors: { mv: 2, mev: 4, mav: 10, mrv: 14 },
  neck: { mv: 2, mev: 4, mav: 8, mrv: 12 },
};

export function getDefaultLandmarks(level: ExperienceLevel): VolumeLandmarkMap {
  const scale = level === 'beginner' ? 0.75 : level === 'advanced' ? 1.15 : 1.0;
  const out = {} as VolumeLandmarkMap;

  for (const muscle of Object.keys(BASE_INTERMEDIATE) as MuscleSlug[]) {
    const base = BASE_INTERMEDIATE[muscle];
    out[muscle] = {
      mv: Math.max(2, Math.round(base.mv * scale)),
      mev: Math.max(3, Math.round(base.mev * scale)),
      mav: Math.max(6, Math.round(base.mav * scale)),
      mrv: Math.max(8, Math.round(base.mrv * scale)),
    };
  }
  return out;
}

/**
 * Personalizes a muscle's MRV/MEV gently based on observed recovery tolerance.
 */
export function personalizeLandmark(
  current: VolumeLandmarkMap[MuscleSlug],
  observedMaxToleratedSets: number,
): VolumeLandmarkMap[MuscleSlug] {
  if (!Number.isFinite(observedMaxToleratedSets) || observedMaxToleratedSets <= 0) return current;
  const nextMrv = Math.max(current.mev + 2, Math.round(current.mrv * 0.6 + observedMaxToleratedSets * 0.4));
  const nextMav = Math.max(current.mev + 1, Math.round((current.mev + nextMrv) / 2));
  return {
    ...current,
    mav: nextMav,
    mrv: nextMrv,
  };
}
