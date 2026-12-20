import enMessages from './messages/en.json';

export type LocaleCode = 'en';

export interface PluralForms {
  zero?: string;
  one: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

type MessageTree = Record<string, unknown>;

const MESSAGES: Record<LocaleCode, MessageTree> = {
  en: enMessages as MessageTree,
};

const RTL_LOCALES = new Set(['ar', 'he', 'fa', 'ur']);

let currentLocale: LocaleCode = 'en';

export function getLocale(): LocaleCode {
  return currentLocale;
}

export function setLocale(locale: LocaleCode): void {
  currentLocale = locale;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  }
}

export function isRtlLocale(locale: string): boolean {
  const base = locale.split('-')[0].toLowerCase();
  return RTL_LOCALES.has(base);
}

function lookup(tree: MessageTree, key: string): unknown {
  const parts = key.split('.');
  let cur: unknown = tree;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`,
  );
}

export function t(key: string, params?: Record<string, string | number>): string {
  const val = lookup(MESSAGES[currentLocale], key) ?? lookup(MESSAGES.en, key);
  if (typeof val !== 'string') return key;
  return interpolate(val, params);
}

export function tp(
  key: string,
  count: number,
  params?: Record<string, string | number>,
): string {
  const raw = lookup(MESSAGES[currentLocale], key) ?? lookup(MESSAGES.en, key);
  if (!raw || typeof raw !== 'object') return key;
  const forms = raw as PluralForms;
  const rule = new Intl.PluralRules(currentLocale).select(count) as keyof PluralForms;
  const template = forms[rule] ?? forms.other;
  return interpolate(template, { count, ...params });
}

export function listAllMessageKeys(locale: LocaleCode = 'en'): string[] {
  const out: string[] = [];
  const walk = (node: unknown, prefix: string) => {
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    if ('one' in obj && 'other' in obj) {
      out.push(prefix);
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'string') out.push(next);
      else walk(v, next);
    }
  };
  walk(MESSAGES[locale], '');
  return out;
}
