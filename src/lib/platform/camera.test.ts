import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { compressFoodDataUrl } from '#lib/photoPrompt/compress';

const { checkPermissionsMock, requestPermissionsMock, getPhotoMock } = vi.hoisted(() => ({
  checkPermissionsMock: vi.fn(),
  requestPermissionsMock: vi.fn(),
  getPhotoMock: vi.fn(),
}));

vi.mock('@capacitor/camera', () => ({
  Camera: {
    checkPermissions: checkPermissionsMock,
    requestPermissions: requestPermissionsMock,
    getPhoto: getPhotoMock,
  },
  CameraResultType: { DataUrl: 'dataUrl' },
  CameraSource: { Camera: 'CAMERA' },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
}));

vi.mock('@capacitor/app', () => ({ App: {} }));
vi.mock('@capacitor/browser', () => ({ Browser: {} }));
vi.mock('@capacitor/filesystem', () => ({ Directory: {}, Encoding: {}, Filesystem: {} }));
vi.mock('@capacitor/haptics', () => ({ Haptics: {}, ImpactStyle: {}, NotificationType: {} }));
vi.mock('@capacitor/keyboard', () => ({ Keyboard: {}, KeyboardResize: {} }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));
vi.mock('@capacitor/share', () => ({ Share: {} }));
vi.mock('@capacitor/status-bar', () => ({ StatusBar: {}, Style: {} }));

import { createCapacitorPlatform } from './capacitor';

describe('Capacitor camera capture', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('captures photo when camera permission is granted', async () => {
    checkPermissionsMock.mockResolvedValue({ camera: 'granted', photos: 'granted' });
    getPhotoMock.mockResolvedValue({ dataUrl: 'data:image/jpeg;base64,abc123' });

    const platform = createCapacitorPlatform();
    const res = await platform.camera.capturePhoto();

    expect(res).toEqual({ status: 'captured', dataUrl: 'data:image/jpeg;base64,abc123' });
    expect(requestPermissionsMock).not.toHaveBeenCalled();
  });

  it('requests permission and returns permission_denied when user declines', async () => {
    checkPermissionsMock.mockResolvedValue({ camera: 'denied', photos: 'denied' });
    requestPermissionsMock.mockResolvedValue({ camera: 'denied', photos: 'denied' });

    const platform = createCapacitorPlatform();
    const res = await platform.camera.capturePhoto();

    expect(res.status).toBe('permission_denied');
    expect(getPhotoMock).not.toHaveBeenCalled();
  });

  it('returns cancelled without error when user cancels native camera', async () => {
    checkPermissionsMock.mockResolvedValue({ camera: 'granted', photos: 'granted' });
    getPhotoMock.mockRejectedValue(new Error('User cancelled photos app'));

    const platform = createCapacitorPlatform();
    const res = await platform.camera.capturePhoto();

    expect(res).toEqual({ status: 'cancelled' });
  });

  it('returns error when camera throws an unexpected failure', async () => {
    checkPermissionsMock.mockResolvedValue({ camera: 'granted', photos: 'granted' });
    getPhotoMock.mockRejectedValue(new Error('Camera hardware busy'));

    const platform = createCapacitorPlatform();
    const res = await platform.camera.capturePhoto();

    expect(res).toEqual({ status: 'error', message: 'Camera hardware busy' });
  });
});

describe('Food-photo UI provider neutrality', () => {
  it('contains no user-facing mentions of Qwen, Groq, or OpenRouter', () => {
    const photoPage = readFileSync(resolve(process.cwd(), 'src/routes/photo/+page.svelte'), 'utf8');
    const cameraSheet = readFileSync(
      resolve(process.cwd(), 'src/components/FoodCameraSheet.svelte'),
      'utf8',
    );
    for (const content of [photoPage, cameraSheet]) {
      expect(content).not.toMatch(/qwen|groq|openrouter/i);
    }
  });
});

describe('CSP-safe compressFoodDataUrl', () => {
  it('converts data URL to Blob and compresses without calling fetch()', async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error('fetch() must not be called for data URLs');
    });
    vi.stubGlobal('fetch', fetchSpy);
    const closeSpy = vi.fn();
    vi.stubGlobal('createImageBitmap', async (blob: Blob) => {
      expect(blob.type).toBe('image/jpeg');
      expect(blob.size).toBeGreaterThan(0);
      return { width: 1600, height: 1200, close: closeSpy };
    });
    const drawImageSpy = vi.fn();
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: drawImageSpy }),
      toDataURL: () => 'data:image/jpeg;base64,compressedOk',
    };
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag === 'canvas') return fakeCanvas;
        return {};
      },
    });

    const out = await compressFoodDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(out.width).toBe(1024);
    expect(out.height).toBe(768);
    expect(out.dataUrl).toBe('data:image/jpeg;base64,compressedOk');
    expect(closeSpy).toHaveBeenCalledOnce();

    vi.unstubAllGlobals();
  });
});
