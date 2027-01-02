import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { HapticImpact, PlatformBridge } from './types';

function readCssInset(name: string): number {
  if (typeof getComputedStyle === 'undefined') return 0;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name);
  const parsed = Number.parseFloat(val);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function createCapacitorPlatform(): PlatformBridge {
  const platformName = Capacitor.getPlatform() === 'ios' ? 'capacitor-ios' : 'capacitor-android';

  return {
    name: platformName,
    haptics: {
      async impact(style: HapticImpact = 'light') {
        try {
          if (style === 'success' || style === 'warning' || style === 'error') {
            const type =
              style === 'success'
                ? NotificationType.Success
                : style === 'warning'
                  ? NotificationType.Warning
                  : NotificationType.Error;
            await Haptics.notification({ type });
          } else {
            const impactStyle =
              style === 'heavy'
                ? ImpactStyle.Heavy
                : style === 'medium'
                  ? ImpactStyle.Medium
                  : ImpactStyle.Light;
            await Haptics.impact({ style: impactStyle });
          }
        } catch {
          // Ignore on devices without vibrator
        }
      },
    },
    camera: {
      isAvailable() {
        return true;
      },
      async scanBarcode() {
        return null;
      },
      async capturePhoto() {
        try {
          const perm = await Camera.checkPermissions();
          if (perm.camera !== 'granted' && perm.camera !== 'limited') {
            const requested = await Camera.requestPermissions({ permissions: ['camera'] });
            if (requested.camera !== 'granted' && requested.camera !== 'limited') {
              return {
                status: 'permission_denied',
                message: 'Camera permission is required to take a photo. Allow access in settings or use Upload Photo.',
              };
            }
          }

          const photo = await Camera.getPhoto({
            quality: 90,
            allowEditing: false,
            resultType: CameraResultType.DataUrl,
            source: CameraSource.Camera,
            correctOrientation: true,
          });

          if (!photo.dataUrl) {
            return { status: 'error', message: 'No photo data was returned by the camera.' };
          }
          return { status: 'captured', dataUrl: photo.dataUrl };
        } catch (err) {
          const raw = err instanceof Error ? err.message : String(err ?? '');
          const lower = raw.toLowerCase();
          if (lower.includes('cancel')) {
            return { status: 'cancelled' };
          }
          if (lower.includes('permission') || lower.includes('denied')) {
            return {
              status: 'permission_denied',
              message: 'Camera permission was denied. Allow access in settings or use Upload Photo.',
            };
          }
          if (lower.includes('unavailable') || lower.includes('no camera')) {
            return {
              status: 'unavailable',
              message: 'Camera is unavailable on this device. Use Upload Photo instead.',
            };
          }
          return { status: 'error', message: raw || 'Could not capture photo.' };
        }
      },
    },
    share: {
      async shareText(title: string, text: string) {
        try {
          await Share.share({ title, text });
          return true;
        } catch {
          return false;
        }
      },
    },
    files: {
      async saveFile(filename: string, content: string, _mimeType: string) {
        const res = await Filesystem.writeFile({
          path: filename,
          data: content,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });
        await Share.share({
          title: filename,
          url: res.uri,
        });
      },
      async pickFile(accept = '.csv,.json,text/csv,application/json') {
        return new Promise((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = accept;
          input.onchange = async () => {
            const file = input.files?.[0];
            if (!file) return resolve(null);
            resolve({ name: file.name, content: await file.text() });
          };
          input.click();
        });
      },
    },
    notifications: {
      async checkPermission() {
        const res = await LocalNotifications.checkPermissions();
        return res.display === 'granted' ? 'granted' : res.display === 'denied' ? 'denied' : 'default';
      },
      async requestPermission() {
        const res = await LocalNotifications.requestPermissions();
        return res.display === 'granted' ? 'granted' : res.display === 'denied' ? 'denied' : 'default';
      },
      async scheduleLocal(title: string, body: string, at: Date, opts?: { id?: number; route?: string }) {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') return;
        const id = opts?.id ?? Math.floor(Date.now() % 2147483647);
        await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
        const scheduleAt = at.getTime() > Date.now() + 250 ? at : new Date(Date.now() + 250);
        await LocalNotifications.schedule({
          notifications: [
            {
              id,
              title,
              body,
              schedule: { at: scheduleAt, allowWhileIdle: true },
              extra: opts?.route ? { route: opts.route } : undefined,
            },
          ],
        });
      },
      async cancel(id: number) {
        await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
      },
    },
    statusBar: {
      async setTheme(theme: 'dark' | 'light') {
        try {
          await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
          await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#09090b' : '#f8fafc' });
        } catch {
          // Ignore on unsupported devices
        }
      },
    },
    safeArea: {
      getInsets() {
        return {
          top: readCssInset('--sat'),
          right: readCssInset('--sar'),
          bottom: readCssInset('--sab'),
          left: readCssInset('--sal'),
        };
      },
    },
  };
}

let listenersWired = false;

export async function wireCapacitorRuntime(
  onDeepLinkUrl?: (url: string) => void,
  onNotificationRoute?: (route: string) => void,
): Promise<void> {
  if (listenersWired || !Capacitor.isNativePlatform()) return;
  listenersWired = true;

  try {
    await Keyboard.setResizeMode({ mode: KeyboardResize.Body });
  } catch {
    // Ignore on desktop/unsupported
  }

  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const route = (event.notification?.extra as { route?: unknown } | undefined)?.route;
    if (typeof route === 'string' && route.startsWith('/')) {
      onNotificationRoute?.(route);
    }
  });

  void App.addListener('backButton', ({ canGoBack }) => {
    if (typeof document !== 'undefined') {
      const openDialog = document.querySelector('[role="dialog"]');
      if (openDialog) {
        const closeBtn = openDialog.querySelector<HTMLElement>('[aria-label="Close"]');
        if (closeBtn) {
          closeBtn.click();
        } else {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        return;
      }
    }
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (canGoBack && path !== '/' && window.history.length > 1) {
        window.history.back();
        return;
      }
      if (path !== '/') {
        window.history.replaceState({}, '', '/');
        window.dispatchEvent(new PopStateEvent('popstate'));
        return;
      }
    }
    void App.exitApp();
  });

  void App.addListener('appUrlOpen', ({ url }) => {
    void Browser.close().catch(() => {});
    onDeepLinkUrl?.(url);
  });
}

export async function nativeGoogleIdToken(webClientId?: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform() || !webClientId) return null;
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  await SocialLogin.initialize({
    google: {
      webClientId,
      mode: 'online',
    },
  });
  const res = await SocialLogin.login({
    provider: 'google',
    options: { scopes: ['email', 'profile'] },
  });
  const result = res.result as { idToken?: string | null };
  return result?.idToken ?? null;
}

export async function openSystemBrowser(url: string): Promise<void> {
  await Browser.open({ url });
}
