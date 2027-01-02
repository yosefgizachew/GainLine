import type { PlatformBridge } from './types';
import { webPlatform } from './web';

let activePlatform: PlatformBridge = webPlatform;
let initialized = false;

/**
 * Swap in a Capacitor implementation when running inside a native container.
 */
export function setPlatform(bridge: PlatformBridge): void {
  activePlatform = bridge;
}

export function getPlatform(): PlatformBridge {
  return activePlatform;
}

export async function initPlatform(
  onDeepLinkUrl?: (url: string) => void,
  onNotificationRoute?: (route: string) => void,
): Promise<PlatformBridge> {
  if (initialized) return activePlatform;
  initialized = true;
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      const mod = await import('./capacitor');
      activePlatform = mod.createCapacitorPlatform();
      await mod.wireCapacitorRuntime(onDeepLinkUrl, onNotificationRoute);
    }
  } catch {
    // Web fallback
  }
  return activePlatform;
}

export type * from './types';
