import { describe, expect, it } from 'vitest';
import { isRtlLocale, listAllMessageKeys, t, tp } from './index';
import { detectDefaultRegionSettings, formatLocaleDate, formatLocaleNumber, formatLocaleTime } from './region';

describe('i18n and region formatting', () => {
  it('resolves all English message keys and plural rules', () => {
    const keys = listAllMessageKeys('en');
    expect(keys.length).toBeGreaterThan(15);
    for (const key of keys) {
      if (key === 'foods.resultsCount') {
        expect(tp(key, 1)).toBe('1 food found');
        expect(tp(key, 5)).toBe('5 foods found');
      } else {
        expect(t(key)).not.toBe(key);
      }
    }
  });

  it('detects RTL locales and formats numbers/dates/times with Intl', () => {
    expect(isRtlLocale('ar')).toBe(true);
    expect(isRtlLocale('en-US')).toBe(false);

    const us = detectDefaultRegionSettings('en-US');
    expect(us.countryCode).toBe('US');
    expect(us.firstDayOfWeek).toBe('sunday');
    expect(us.timeFormat).toBe('12h');

    const de = detectDefaultRegionSettings('de-DE');
    expect(de.countryCode).toBe('DE');
    expect(de.firstDayOfWeek).toBe('monday');
    expect(de.timeFormat).toBe('24h');

    expect(formatLocaleNumber(1234.5, 'en-US')).toBe('1,234.5');
    expect(formatLocaleDate('2026-12-20', 'en-US')).toContain('2026');
    expect(formatLocaleTime(new Date('2026-12-20T15:30:00Z'), 'en-GB', '24h')).toMatch(/\d{2}:\d{2}/);
  });
});
