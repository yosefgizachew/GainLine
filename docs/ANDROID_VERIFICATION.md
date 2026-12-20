# Android Developer Verification (`developer.android.com/developer-verification`)

> **Manual step required before sharing the APK widely.**

## 1. What the Requirement Is
Google's **Android Developer Verification** program links every Android app on certified Android devices to a verified real-world developer identity. Developers must verify their identity and register their **package name** (`com.yosef.gainline`) along with the **SHA-256 signing key fingerprint** of their release keystore.

## 2. Timeline & Countries
- **June – August 2026:** Core verification services, Android Developer Console API, and free Limited Distribution accounts rolled out.
- **September 30, 2026:** Enforcement began for major storefronts in the initial 4 countries: **Brazil, Indonesia, Singapore, and Thailand**.
- **2027:** Enforcement expands globally across certified Android devices and direct/web sideloading channels.

## 3. Account Types
- **Free Limited Distribution Account:** Designed for students/hobbyists; no $25 fee, allows sharing with up to ~50 devices.
- **Full Android Developer Console / Play Console Account ($25 one-time):** Required for unrestricted public distribution outside Play Store.

## 4. How to Register `com.yosef.gainline`
1. Build your signed release APK locally (`pnpm android:build:release`).
2. Sign in to the **Android Developer Console** (via Google Play Console / Android Developer Verification portal) and complete identity verification (government ID).
3. Register package name **`com.yosef.gainline`** and upload your signed **`gainline.apk`** (or its signing certificate SHA-256) to prove ownership.

## 5. What Unregistered Users Experience
If `com.yosef.gainline` is not registered when enforcement applies in a user's region/device:
- Standard tap-to-install is blocked or gated behind an **advanced sideloading flow** (or requires installing via `adb install`).
- Completing registration above removes that block for users installing your signed `gainline.apk`.
