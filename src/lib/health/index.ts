import type { CardioActivityType, Vo2MaxOrigin } from '#lib/cardio/index';
import type { StepSourceKind } from '#lib/steps/index';

export interface ImportedStepDay {
  date: string;
  steps: number;
  source: StepSourceKind;
}

export interface ImportedActivitySession {
  date: string;
  activity_type: CardioActivityType;
  duration_min: number;
  distance_km: number | null;
  source: StepSourceKind;
  external_id: string;
  notes: string;
}

export interface ImportedVo2MaxSample {
  date: string;
  vo2_max: number;
  origin: Vo2MaxOrigin;
  source: StepSourceKind;
  source_name: string | null;
  external_id: string;
}

export interface HealthImportSnapshot {
  steps: ImportedStepDay[];
  activities: ImportedActivitySession[];
  vo2Max: ImportedVo2MaxSample[];
}

export interface HealthAvailability {
  available: boolean;
  platform: 'android' | 'ios' | 'web';
  reason?: string;
}

export interface HealthProvider {
  readonly source: StepSourceKind;
  isAvailable(): Promise<HealthAvailability>;
  checkAuthorized(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  openSettings(): Promise<void>;
  fetchSnapshot(startIso: string, endIso: string): Promise<HealthImportSnapshot>;
}

const WORKOUT_TYPE_MAP: Record<string, CardioActivityType> = {
  walking: 'walk',
  wheelchairWalkPace: 'walk',
  running: 'run',
  runningTreadmill: 'run',
  wheelchairRunPace: 'run',
  cycling: 'cycle',
  bikingStationary: 'cycle',
  handCycling: 'cycle',
  swimming: 'swim',
  swimmingPool: 'swim',
  swimmingOpenWater: 'swim',
  rowing: 'row',
  rowingMachine: 'row',
  stairClimbing: 'stairs',
  stairClimbingMachine: 'stairs',
  stairs: 'stairs',
};

export function mapHealthWorkoutType(raw: string): CardioActivityType {
  return WORKOUT_TYPE_MAP[raw] ?? 'other';
}

/**
 * Android Health Connect measurementMethod enum:
 * 1 = METABOLIC_CART (lab-measured); 0/2/3/4+ = device/field estimate.
 */
export function mapVo2MaxOrigin(measurementMethod?: number): Vo2MaxOrigin {
  return measurementMethod === 1 ? 'lab_measured' : 'device_estimated';
}

export const HEALTH_READ_SCOPES = ['steps', 'workouts', 'vo2Max', 'distance'] as const;

export const androidHealthConnectProvider: HealthProvider = {
  source: 'health_connect',
  async isAvailable(): Promise<HealthAvailability> {
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
        return {
          available: false,
          platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'web',
          reason: 'Health Connect is available on Android devices.',
        };
      }
      const { Health } = await import('@capgo/capacitor-health');
      const res = await Health.isAvailable();
      return {
        available: res.available,
        platform: 'android',
        reason: res.reason,
      };
    } catch (err) {
      return {
        available: false,
        platform: 'web',
        reason: err instanceof Error ? err.message : 'Health Connect unavailable.',
      };
    }
  },
  async checkAuthorized(): Promise<boolean> {
    try {
      const { Health } = await import('@capgo/capacitor-health');
      const res = await Health.checkAuthorization({ read: [...HEALTH_READ_SCOPES] });
      return res.readAuthorized.includes('steps') || res.readAuthorized.includes('workouts');
    } catch {
      return false;
    }
  },
  async requestPermissions(): Promise<boolean> {
    const { Health } = await import('@capgo/capacitor-health');
    const res = await Health.requestAuthorization({ read: [...HEALTH_READ_SCOPES] });
    return res.readAuthorized.length > 0;
  },
  async openSettings(): Promise<void> {
    const { Health } = await import('@capgo/capacitor-health');
    await Health.openHealthConnectSettings();
  },
  async fetchSnapshot(startIso: string, endIso: string): Promise<HealthImportSnapshot> {
    const { Health } = await import('@capgo/capacitor-health');
    const startDate = `${startIso}T00:00:00.000Z`;
    const endDate = `${endIso}T23:59:59.999Z`;

    const [stepsRes, workoutsRes, vo2Res] = await Promise.allSettled([
      Health.queryAggregated({
        dataType: 'steps',
        startDate,
        endDate,
        bucket: 'day',
        aggregation: 'sum',
      }),
      Health.queryWorkouts({ startDate, endDate, limit: 100 }),
      Health.readSamples({ dataType: 'vo2Max', startDate, endDate, limit: 100 }),
    ]);

    const steps: ImportedStepDay[] =
      stepsRes.status === 'fulfilled'
        ? stepsRes.value.samples
            .filter((s) => Number.isFinite(s.value) && s.value >= 0)
            .map((s) => ({
              date: s.startDate.slice(0, 10),
              steps: Math.round(s.value),
              source: 'health_connect' as const,
            }))
        : [];

    const activities: ImportedActivitySession[] =
      workoutsRes.status === 'fulfilled'
        ? workoutsRes.value.workouts
            .filter((w) => Number.isFinite(w.duration) && w.duration > 0)
            .map((w) => {
              const date = w.startDate.slice(0, 10);
              const durationMin = Math.max(1, Math.round(w.duration / 60));
              const distanceKm =
                typeof w.totalDistance === 'number' && w.totalDistance > 0
                  ? Number((w.totalDistance / 1000).toFixed(2))
                  : null;
              const externalId =
                w.platformId || `${w.startDate}::${w.workoutType}::${Math.round(w.duration)}`;
              return {
                date,
                activity_type: mapHealthWorkoutType(w.workoutType),
                duration_min: durationMin,
                distance_km: distanceKm,
                source: 'health_connect' as const,
                external_id: externalId,
                notes: w.sourceName ? `Imported from ${w.sourceName}` : 'Imported from Health Connect',
              };
            })
        : [];

    const vo2Max: ImportedVo2MaxSample[] =
      vo2Res.status === 'fulfilled'
        ? vo2Res.value.samples
            .filter((s) => Number.isFinite(s.value) && s.value > 0)
            .map((s) => ({
              date: s.startDate.slice(0, 10),
              vo2_max: Number(s.value.toFixed(1)),
              origin: mapVo2MaxOrigin(s.measurementMethod),
              source: 'health_connect' as const,
              source_name: s.sourceName ?? null,
              external_id: s.platformId || `${s.startDate}::${s.value}`,
            }))
        : [];

    return { steps, activities, vo2Max };
  },
};

/**
 * Future iOS HealthKit provider placeholder (not implemented yet).
 * Keeps the data & UI layer ready for Apple Health integration.
 */
export const iosHealthKitStubProvider: HealthProvider = {
  source: 'healthkit',
  async isAvailable(): Promise<HealthAvailability> {
    return { available: false, platform: 'ios', reason: 'Apple HealthKit sync is planned for a future iOS release.' };
  },
  async checkAuthorized(): Promise<boolean> {
    return false;
  },
  async requestPermissions(): Promise<boolean> {
    return false;
  },
  async openSettings(): Promise<void> {},
  async fetchSnapshot(): Promise<HealthImportSnapshot> {
    return { steps: [], activities: [], vo2Max: [] };
  },
};

export async function getActiveHealthProvider(): Promise<HealthProvider> {
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.getPlatform() === 'ios') return iosHealthKitStubProvider;
  } catch {
    // Web fallback
  }
  return androidHealthConnectProvider;
}
