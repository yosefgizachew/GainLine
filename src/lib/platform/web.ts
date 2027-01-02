import type { HapticImpact, PlatformBridge } from './types';

function readSafeAreaInset(prop: string): number {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(prop);
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export const webPlatform: PlatformBridge = {
  name: 'web',
  haptics: {
    async impact(style: HapticImpact = 'light') {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      const pattern =
        style === 'success'
          ? [12, 30, 18]
          : style === 'warning'
            ? [18, 40, 18]
            : style === 'error'
              ? [28, 35, 28]
              : style === 'heavy'
                ? 22
                : style === 'medium'
                  ? 14
                  : 8;
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore browsers blocking vibration without gesture
      }
    },
  },
  camera: {
    isAvailable() {
      return typeof navigator !== 'undefined' && 'mediaDevices' in navigator;
    },
    async scanBarcode() {
      // Implemented in Phase 8 (Capacitor barcode plugin / BarcodeDetector lazy module)
      return null;
    },
    async capturePhoto() {
      return {
        status: 'unavailable',
        message: 'Use the web camera sheet or Upload Photo.',
      };
    },
  },
  share: {
    async shareText(title: string, text: string) {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title, text });
          return true;
        } catch {
          return false;
        }
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          return false;
        }
      }
      return false;
    },
  },
  files: {
    async saveFile(filename: string, content: string, mimeType: string) {
      if (typeof document === 'undefined') return;
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    async pickFile(accept = '*/*') {
      if (typeof document === 'undefined') return null;
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept;
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) {
            resolve(null);
            return;
          }
          resolve({ name: file.name, content: await file.text() });
        };
        input.oncancel = () => resolve(null);
        input.click();
      });
    },
  },
  notifications: (() => {
    const timers = new Map<number, ReturnType<typeof setTimeout>>();

    const fire = (title: string, body: string, route?: string) => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const notif = new Notification(title, { body });
      if (route && typeof window !== 'undefined') {
        notif.onclick = () => {
          window.focus();
          window.location.assign(route);
        };
      }
    };

    return {
      async checkPermission() {
        if (typeof Notification === 'undefined') return 'denied';
        return Notification.permission;
      },
      async requestPermission() {
        if (typeof Notification === 'undefined') return 'denied';
        return Notification.requestPermission();
      },
      async scheduleLocal(title: string, body: string, at: Date, opts?: { id?: number; route?: string }) {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
        const id = opts?.id;
        if (id !== undefined) {
          const prev = timers.get(id);
          if (prev) {
            clearTimeout(prev);
            timers.delete(id);
          }
        }
        const delayMs = at.getTime() - Date.now();
        if (delayMs <= 500) {
          fire(title, body, opts?.route);
          return;
        }
        const handle = setTimeout(() => {
          if (id !== undefined) timers.delete(id);
          fire(title, body, opts?.route);
        }, delayMs);
        if (id !== undefined) timers.set(id, handle);
      },
      async cancel(id: number) {
        const prev = timers.get(id);
        if (prev) {
          clearTimeout(prev);
          timers.delete(id);
        }
      },
    };
  })(),
  statusBar: {
    async setTheme(theme: 'dark' | 'light') {
      if (typeof document === 'undefined') return;
      const color = theme === 'dark' ? '#09090b' : '#f6f7f9';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', color);
    },
  },
  safeArea: {
    getInsets() {
      return {
        top: readSafeAreaInset('--sat'),
        right: readSafeAreaInset('--sar'),
        bottom: readSafeAreaInset('--sab'),
        left: readSafeAreaInset('--sal'),
      };
    },
  },
};
