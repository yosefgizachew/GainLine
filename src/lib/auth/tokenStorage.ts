/**
 * Webview- and Capacitor-safe storage adapter for Supabase PKCE auth.
 * Uses synchronous localStorage on web (avoiding async microtask races during
 * PKCE verifier lookup) and @capacitor/preferences on native Android/iOS.
 */
function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export const webviewStorage = {
  async getItem(key: string): Promise<string | null> {
    if (isNativeCapacitor()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        const { value } = await Preferences.get({ key });
        return value;
      } catch {
        // Fallback to localStorage
      }
    }
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (isNativeCapacitor()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key, value });
        return;
      } catch {
        // Fallback to localStorage
      }
    }
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore quota or privacy mode errors
    }
  },
  async removeItem(key: string): Promise<void> {
    if (isNativeCapacitor()) {
      try {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key });
        return;
      } catch {
        // Fallback to localStorage
      }
    }
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};
