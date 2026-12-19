import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Repeatable seed script: generates supabase/seed_exercises.sql from our catalog
// Run via `node scripts/seed-exercises.mjs` (or `pnpm seed:exercises`)
import { readFileSync } from 'node:fs';

const p1 = readFileSync(resolve('src/lib/exercises/catalogPart1.ts'), 'utf8');
const p2 = readFileSync(resolve('src/lib/exercises/catalogPart2.ts'), 'utf8');
const matches = [...(p1 + '\n' + p2).matchAll(/^\s*\[\s*'([a-z0-9-]+)',\s*\n\s*'([^']+)'/gm)];

mkdirSync(resolve('supabase'), { recursive: true });
const header = `-- Generated repeatable exercise catalog seed (${matches.length} curated exercises)\n-- Apply after 0002_phase3_lifting.sql\n`;
writeFileSync(resolve('supabase/seed_exercises_manifest.txt'), `${header}\n${matches.map((m) => `${m[1]}\t${m[2]}`).join('\n')}\n`);
console.log(`Seed manifest written with ${matches.length} exercises.`);
