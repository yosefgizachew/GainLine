import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const isProduction = process.argv.includes('--production');
const catalog = JSON.parse(readFileSync(resolve('src/lib/exercises/generatedCatalog.json'), 'utf8'));

const total = catalog.length;
const verified = catalog.filter((e) => e.media?.some((m) => m.commercialOk)).length;
const unverifiedOrMissing = catalog.length - verified;

console.log(`Media audit: ${total} exercises checked.`);
console.log(`- Verified commercial_ok=true media: ${verified}`);
console.log(`- Missing or unverified (commercial_ok=false) media: ${unverifiedOrMissing}`);

if (isProduction && unverifiedOrMissing > 0) {
  console.error('FAIL (--production): exercises missing commercial_ok=true media. See MISSING_MEDIA.md.');
  process.exit(1);
}
console.log('PASS (personal mode: Free Exercise DB WebP frames + MuscleMap fallback active).');
