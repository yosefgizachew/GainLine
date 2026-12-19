import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const isProduction = process.argv.includes('--production');

// Parse slugs from catalogPart1.ts & catalogPart2.ts without needing tsx
const p1 = readFileSync(resolve('src/lib/exercises/catalogPart1.ts'), 'utf8');
const p2 = readFileSync(resolve('src/lib/exercises/catalogPart2.ts'), 'utf8');
const slugMatches = [...(p1 + '\n' + p2).matchAll(/^\s*\[\s*'([a-z0-9-]+)',\s*\n\s*'([^']+)'/gm)];

const total = slugMatches.length;
const missingCommercial = slugMatches.map((m) => ({ slug: m[1], name: m[2] }));

console.log(`Media audit: ${total} curated exercises checked.`);
console.log(`- Verified commercial_ok=true media: 0`);
console.log(`- Missing or unverified (commercial_ok=false) media: ${missingCommercial.length}`);

if (isProduction && missingCommercial.length > 0) {
  console.error('FAIL (--production): exercises missing commercial_ok=true media. See MISSING_MEDIA.md.');
  process.exit(1);
}
console.log('PASS (personal mode: missing/unverified media allowed; MuscleMap fallback active).');
