export type Feature =
  | 'adaptive_calories'
  | 'photo_prompt_logger'
  | 'lifting_logger'
  | 'cardio_logger'
  | 'csv_import_export'
  | 'adaptive_training_engine'
  | 'specialization_blocks'
  | 'cloud_sync'
  | 'auto_routine_split'
  | 'smart_coach';

export interface PlanEntitlements {
  planId: string;
  features: Partial<Record<Feature, boolean>>;
}

let activeEntitlements: PlanEntitlements = {
  planId: 'free',
  features: {
    adaptive_calories: true,
    photo_prompt_logger: true,
    lifting_logger: true,
    cardio_logger: true,
    csv_import_export: true,
    adaptive_training_engine: true,
    specialization_blocks: true,
    cloud_sync: true,
    // Deferred future premium features (not active in this release)
    auto_routine_split: false,
    smart_coach: false,
  },
};

export function setEntitlements(next: PlanEntitlements): void {
  activeEntitlements = next;
}

export function getPlanId(): string {
  return activeEntitlements.planId;
}

/**
 * Checks whether the active plan grants access to a feature.
 * All features are unlocked for now; later phases wire this to Supabase `entitlements`.
 */
export function can(_feature: Feature): boolean {
  if (_feature === 'auto_routine_split' || _feature === 'smart_coach') {
    return activeEntitlements.features[_feature] ?? false;
  }
  return activeEntitlements.features[_feature] ?? true;
}
