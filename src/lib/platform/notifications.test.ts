import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setPlatform } from './index';
import type { PlatformBridge } from './types';

const scheduled: Array<{ id?: number; title: string; body: string; at: Date; route?: string }> = [];
const cancelled: number[] = [];
let permState: 'granted' | 'denied' | 'default' = 'granted';

function makeMockPlatform(): PlatformBridge {
  return {
    name: 'capacitor-android',
    haptics: { impact: async () => {} },
    camera: {
      isAvailable: () => false,
      scanBarcode: async () => null,
      capturePhoto: async () => ({ status: 'cancelled' }),
    },
    share: { shareText: async () => false },
    files: { saveFile: async () => {}, pickFile: async () => null },
    notifications: {
      checkPermission: async () => permState,
      requestPermission: async () => permState,
      scheduleLocal: async (title, body, at, opts) => {
        scheduled.push({ id: opts?.id, title, body, at, route: opts?.route });
      },
      cancel: async (id) => {
        cancelled.push(id);
      },
    },
    statusBar: { setTheme: async () => {} },
    safeArea: { getInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) },
  };
}

describe('Rest timer & weekly report notifications', () => {
  beforeEach(() => {
    scheduled.length = 0;
    cancelled.length = 0;
    permState = 'granted';
    setPlatform(makeMockPlatform());
  });

  it('schedules rest timer notification immediately with fixed ID and cancels on stop/restart', async () => {
    const { liftingState, REST_TIMER_NOTIF_ID } = await import('#lib/state/lifting.svelte');

    liftingState.startRestTimer(90);
    await new Promise((r) => setTimeout(r, 10));

    expect(scheduled.length).toBe(1);
    expect(scheduled[0].id).toBe(REST_TIMER_NOTIF_ID);
    expect(scheduled[0].route).toBe('/lift');
    expect(scheduled[0].at.getTime()).toBeGreaterThan(Date.now() + 80_000);

    // Adjust reschedules with same ID
    liftingState.adjustRestTimer(30);
    await new Promise((r) => setTimeout(r, 10));
    expect(scheduled.length).toBe(2);
    expect(scheduled[1].id).toBe(REST_TIMER_NOTIF_ID);

    // Explicit stop cancels notification
    liftingState.stopRestTimer();
    expect(cancelled).toContain(REST_TIMER_NOTIF_ID);
  });

  it('respects denied notification permissions without scheduling', async () => {
    const { liftingState } = await import('#lib/state/lifting.svelte');
    permState = 'denied';

    liftingState.startRestTimer(60);
    await new Promise((r) => setTimeout(r, 10));
    expect(scheduled.length).toBe(0);
    liftingState.stopRestTimer();
  });
});
