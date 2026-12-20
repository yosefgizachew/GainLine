/**
 * Deduplicate an array by key, preserving first occurrence (highest priority).
 */
export function dedupeByKey<T>(list: readonly T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of list) {
    const key = getKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Dev-only guard that checks a list for duplicate or empty keys, logs the label and
 * duplicated key in development, and returns the deduplicated list so Svelte {#each}
 * never crashes with each_key_duplicate.
 */
export function assertUniqueKeys<T>(
  list: readonly T[],
  getKey: (item: T) => string,
  label: string,
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  const isDev = typeof import.meta !== 'undefined' && Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);

  for (const item of list) {
    const key = getKey(item);
    if (!key) {
      if (isDev) console.error(`[assertUniqueKeys:${label}] Empty/null key detected`);
      continue;
    }
    if (seen.has(key)) {
      if (isDev) console.error(`[assertUniqueKeys:${label}] Duplicate key "${key}"`);
      continue;
    }
    seen.add(key);
    out.push(item);
  }
  return out;
}
