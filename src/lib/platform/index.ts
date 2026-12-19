import type { PlatformBridge } from './types';
import { webPlatform } from './web';

let activePlatform: PlatformBridge = webPlatform;

/**
 * Swap in a Capacitor implementation in Phase 8 without touching app code.
 */
export function setPlatform(bridge: PlatformBridge): void {
  activePlatform = bridge;
}

export function getPlatform(): PlatformBridge {
  return activePlatform;
}

export type * from './types';
