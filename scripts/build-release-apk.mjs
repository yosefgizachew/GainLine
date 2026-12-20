import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const keystorePath = resolve(root, 'android/keystore.properties');

if (!existsSync(keystorePath)) {
  console.error('Missing android/keystore.properties. Follow /docs/RELEASE.md to create your local keystore first.');
  process.exit(1);
}

const versionCodeFile = resolve(root, 'android/version-code.txt');
const currentCode = existsSync(versionCodeFile) ? Number.parseInt(readFileSync(versionCodeFile, 'utf8').trim(), 10) || 0 : 0;
const nextCode = currentCode + 1;
writeFileSync(versionCodeFile, `${nextCode}\n`);

execSync('pnpm cap:sync', { stdio: 'inherit', cwd: root });
execSync('./gradlew assembleRelease', { stdio: 'inherit', cwd: resolve(root, 'android') });

const builtApk = resolve(root, 'android/app/build/outputs/apk/release/app-release.apk');
if (!existsSync(builtApk)) {
  console.error('Release APK not found at', builtApk);
  process.exit(1);
}

const outDir = resolve(root, 'dist-release');
mkdirSync(outDir, { recursive: true });
const outApk = resolve(outDir, 'gainline.apk');
copyFileSync(builtApk, outApk);

const buf = readFileSync(outApk);
const sha256 = createHash('sha256').update(buf).digest('hex');
writeFileSync(resolve(outDir, 'gainline.apk.sha256'), `${sha256}  gainline.apk\n`);

const sizeBytes = statSync(outApk).size;
const versionJsonPath = resolve(root, 'static/version.json');
const prevMeta = existsSync(versionJsonPath) ? JSON.parse(readFileSync(versionJsonPath, 'utf8')) : {};
const nextMeta = {
  latestVersion: pkg.version,
  minSupportedVersion: prevMeta.minSupportedVersion ?? pkg.version,
  versionCode: nextCode,
  downloadUrl: 'https://github.com/yosef/gainline/releases/latest/download/gainline.apk',
  sha256,
  sizeBytes,
  releaseNotes: prevMeta.releaseNotes ?? `GainLine v${pkg.version}`,
};
writeFileSync(versionJsonPath, `${JSON.stringify(nextMeta, null, 2)}\n`);

console.log(`Built ${outApk} (${sizeBytes} bytes, versionCode ${nextCode})`);
console.log(`SHA-256: ${sha256}`);
