# GainLine Release Signing & GitHub Distribution

> **Never commit `keystore.properties`, `*.keystore`, or `*.jks` files to git.** Store your keystore **outside** the repository and back it up in at least two secure places (for example, an encrypted cloud vault and an offline USB drive). If you lose your signing keystore, existing users cannot install updates over the previous APK.

## 1. Generate Your Release Keystore (Locally, Once)
Run this outside the repository (e.g. `~/keystores/`):
```bash
mkdir -p ~/keystores
keytool -genkey -v \
  -keystore ~/keystores/gainline-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias gainline
```

## 2. Create `android/keystore.properties` (Gitignored)
Create `/home/yosef/TrackFuel/android/keystore.properties`:
```properties
storeFile=/home/yosef/keystores/gainline-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=gainline
keyPassword=YOUR_KEY_PASSWORD
```

## 3. Build the Signed Release APK
Bump `"version"` in `package.json` if releasing a new version, then run:
```bash
pnpm android:build:release
```
This script:
1. Increments `android/version-code.txt` (`versionCode`).
2. Reads `versionName` from `package.json`.
3. Runs `pnpm cap:sync` and `./gradlew assembleRelease`.
4. Writes `dist-release/gainline.apk`, `dist-release/gainline.apk.sha256`, and updates `static/version.json`.

## 4. Publish on GitHub Releases
Keep the asset filename **`gainline.apk`** fixed so `/download` and `/version.json` always point to:
`https://github.com/yosef/gainline/releases/latest/download/gainline.apk`

### Using GitHub CLI (`gh`):
```bash
gh release create v0.1.0 \
  dist-release/gainline.apk \
  dist-release/gainline.apk.sha256 \
  --title "GainLine v0.1.0" \
  --notes "Release notes here"
```

### Or Manually on GitHub:
1. Open **GitHub → Releases → Draft a new release**.
2. Create tag `v0.1.0`, upload `dist-release/gainline.apk` and `dist-release/gainline.apk.sha256`, and click **Publish release**.
3. Commit and push the updated `static/version.json` so Vercel serves the new checksum and in-app update notice.
