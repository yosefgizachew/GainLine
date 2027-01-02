export type HapticImpact = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

export interface PlatformHaptics {
  impact(style?: HapticImpact): Promise<void>;
}

export type CapturedPhotoResult =
  | { status: 'captured'; dataUrl: string }
  | { status: 'cancelled' }
  | { status: 'permission_denied'; message: string }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string };

export interface PlatformCamera {
  isAvailable(): boolean;
  scanBarcode(): Promise<string | null>;
  capturePhoto(): Promise<CapturedPhotoResult>;
}

export interface PlatformShare {
  shareText(title: string, text: string): Promise<boolean>;
}

export interface PlatformFiles {
  saveFile(filename: string, content: string, mimeType: string): Promise<void>;
  pickFile(accept?: string): Promise<{ name: string; content: string } | null>;
}

export interface ScheduleNotificationOptions {
  id?: number;
  route?: string;
}

export interface PlatformNotifications {
  checkPermission(): Promise<'granted' | 'denied' | 'default'>;
  requestPermission(): Promise<'granted' | 'denied' | 'default'>;
  scheduleLocal(
    title: string,
    body: string,
    at: Date,
    opts?: ScheduleNotificationOptions,
  ): Promise<void>;
  cancel(id: number): Promise<void>;
}

export interface PlatformStatusBar {
  setTheme(theme: 'dark' | 'light'): Promise<void>;
}

export interface PlatformSafeArea {
  getInsets(): { top: number; right: number; bottom: number; left: number };
}

export interface PlatformBridge {
  readonly name: 'web' | 'capacitor-ios' | 'capacitor-android';
  readonly haptics: PlatformHaptics;
  readonly camera: PlatformCamera;
  readonly share: PlatformShare;
  readonly files: PlatformFiles;
  readonly notifications: PlatformNotifications;
  readonly statusBar: PlatformStatusBar;
  readonly safeArea: PlatformSafeArea;
}
