declare const __APP_VERSION__: string | undefined;
declare const __GIT_HASH__: string | undefined;
declare const __BUILD_TIME__: string | undefined;

export const APP_NAME = 'TrackFuel';
export const APP_SLUG = 'gainline';
export const APP_ID = 'com.yosef.gainline';
export const PRODUCTION_WEB_ORIGIN = 'https://trackfuel-fit.vercel.app';
export const GITHUB_RELEASES_BASE = 'https://github.com/yosef/gainline/releases/latest/download';
export const APK_FILENAME = `${APP_SLUG}.apk`;
export const APK_DOWNLOAD_URL = `${GITHUB_RELEASES_BASE}/${APK_FILENAME}`;

export const BUILD_STAMP = {
  version: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.1.0',
  commit: typeof __GIT_HASH__ !== 'undefined' ? __GIT_HASH__ : 'dev',
  builtAt: typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 'dev',
};
