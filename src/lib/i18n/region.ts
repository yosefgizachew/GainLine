export type FirstDayOfWeek = 'monday' | 'sunday' | 'saturday';
export type TimeFormatMode = '12h' | '24h';

export interface RegionSettings {
  countryCode: string; // ISO 3166-1 alpha-2, e.g. 'US', 'GB', 'DE', 'ET'
  locale: string; // BCP 47, e.g. 'en-US'
  firstDayOfWeek: FirstDayOfWeek;
  timeFormat: TimeFormatMode;
}

export const COUNTRY_OPTIONS: Array<{ code: string; name: string; defaultFirstDay: FirstDayOfWeek; defaultUnits: 'kg' | 'lb' }> = [
  { code: 'US', name: 'United States', defaultFirstDay: 'sunday', defaultUnits: 'lb' },
  { code: 'GB', name: 'United Kingdom', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'CA', name: 'Canada', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'AU', name: 'Australia', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'DE', name: 'Germany', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'FR', name: 'France', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'ES', name: 'Spain', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'IT', name: 'Italy', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'NL', name: 'Netherlands', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'SE', name: 'Sweden', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'BR', name: 'Brazil', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'MX', name: 'Mexico', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'IN', name: 'India', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'JP', name: 'Japan', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'KR', name: 'South Korea', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'SG', name: 'Singapore', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'AE', name: 'United Arab Emirates', defaultFirstDay: 'saturday', defaultUnits: 'kg' },
  { code: 'SA', name: 'Saudi Arabia', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
  { code: 'ET', name: 'Ethiopia', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'KE', name: 'Kenya', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'NG', name: 'Nigeria', defaultFirstDay: 'monday', defaultUnits: 'kg' },
  { code: 'ZA', name: 'South Africa', defaultFirstDay: 'sunday', defaultUnits: 'kg' },
];

export function extractCountryFromLocale(locale: string): string {
  const parts = locale.replace('_', '-').split('-');
  for (let i = 1; i < parts.length; i++) {
    if (/^[A-Za-z]{2}$/.test(parts[i])) {
      return parts[i].toUpperCase();
    }
  }
  return 'US';
}

export function detectDefaultRegionSettings(rawLocale?: string): RegionSettings {
  const locale =
    rawLocale ||
    (typeof navigator !== 'undefined' && navigator.language) ||
    (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().locale) ||
    'en-US';
  const countryCode = extractCountryFromLocale(locale);
  const match = COUNTRY_OPTIONS.find((c) => c.code === countryCode);
  const is12h = countryCode === 'US' || countryCode === 'CA' || countryCode === 'AU';
  return {
    countryCode,
    locale,
    firstDayOfWeek: match?.defaultFirstDay ?? 'monday',
    timeFormat: is12h ? '12h' : '24h',
  };
}

export function formatLocaleNumber(
  value: number,
  locale = 'en-US',
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatLocaleDate(
  isoOrDate: string | Date,
  locale = 'en-US',
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
): string {
  const dt = typeof isoOrDate === 'string' ? new Date(`${isoOrDate.slice(0, 10)}T12:00:00Z`) : isoOrDate;
  if (Number.isNaN(dt.getTime())) return String(isoOrDate);
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(dt);
}

export function formatLocaleTime(
  date: Date,
  locale = 'en-US',
  mode: TimeFormatMode = '24h',
): string {
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: mode === '12h',
  }).format(date);
}
