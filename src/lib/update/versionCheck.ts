export const CURRENT_APP_VERSION = '0.1.0';

export interface VersionManifest {
  latestVersion: string;
  minSupportedVersion: string;
  versionCode?: number;
  downloadUrl: string;
  sha256?: string;
  sizeBytes?: number;
  releaseNotes?: string;
}

export interface UpdateCheckResult {
  updateAvailable: boolean;
  forceUpdate: boolean;
  latestVersion: string;
  releaseNotes: string;
  downloadUrl: string;
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkAppUpdate(currentVersion = CURRENT_APP_VERSION): Promise<UpdateCheckResult | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as VersionManifest;
    if (!data?.latestVersion) return null;
    const updateAvailable = compareSemver(data.latestVersion, currentVersion) > 0;
    const forceUpdate = compareSemver(data.minSupportedVersion ?? currentVersion, currentVersion) > 0;
    return {
      updateAvailable,
      forceUpdate,
      latestVersion: data.latestVersion,
      releaseNotes: data.releaseNotes ?? '',
      downloadUrl: data.downloadUrl ?? '/download',
    };
  } catch {
    return null;
  }
}
