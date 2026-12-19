/**
 * Webview-safe storage adapter for Supabase PKCE auth.
 * Avoids cookie dependency so Capacitor Android/iOS WebViews work identically to web.
 */
export const webviewStorage = {
  getItem(key: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore quota or privacy mode errors
    }
  },
  removeItem(key: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};
