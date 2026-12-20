# GainLine Android (Capacitor) Guide

- **App Name:** GainLine
- **Application ID:** `com.yosef.gainline`
- **Web Dir:** `build` (SvelteKit `adapter-static`)

> **iOS note:** The `ios/` Xcode project is generated and synced via `pnpm cap:sync`, but building/archiving iOS requires **macOS with Xcode**.

## 1. Install the Android Toolchain on Arch Linux
1. Install JDK 17 and Android command-line tools (or Android Studio):
   ```bash
   sudo pacman -S jdk17-openjdk android-tools
   sudo archlinux-java set java-17-openjdk
   ```
   Install Android Studio or `android-sdk-cmdline-tools-latest` (AUR) and install:
   - **Android SDK Platform 35** (or latest required by Capacitor 9)
   - **Android SDK Build-Tools 35.x**
   - **Android SDK Platform-Tools** (`adb`)
2. Set environment variables in `~/.bashrc` or `~/.zshrc`:
   ```bash
   export ANDROID_HOME="$HOME/Android/Sdk"
   export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
   ```

## 2. Build & Install a Debug APK
```bash
pnpm cap:sync
pnpm android:build:debug
```
The debug APK is written to:
`android/app/build/outputs/apk/debug/app-debug.apk`

Install over USB debugging:
```bash
adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```
Or copy `app-debug.apk` to your phone and open it with your file manager.

## 3. Native Google Sign-In (SHA-1 + Client ID)
GainLine uses `@capgo/capacitor-social-login` (`MPL-2.0`) for native Google Sign-In with Supabase `signInWithIdToken`, falling back to `@capacitor/browser` system-browser OAuth (`com.yosef.gainline://auth/callback`) — never an embedded WebView.
1. Get your debug/release **SHA-1** fingerprint:
   ```bash
   cd android && ./gradlew signingReport
   ```
2. In **Google Cloud Console → Credentials → Create OAuth client ID → Android**:
   - Package name: `com.yosef.gainline`
   - SHA-1: paste the SHA-1 from `signingReport` (and repeat for your release keystore SHA-1).
3. In `.env`, set `PUBLIC_GOOGLE_WEB_CLIENT_ID` to your **Web application** OAuth Client ID (the same one configured in Supabase Google Provider).
4. In **Supabase → Authentication → URL Configuration → Redirect URLs**, add:
   - `com.yosef.gainline://auth/callback`

## 4. Troubleshooting
- **JAVA_HOME / wrong JDK:** Ensure `java -version` prints `17.x`.
- **SDK license error:** Run `yes | sdkmanager --licenses`.
- **Gradle daemon out of memory:** Increase `org.gradle.jvmargs=-Xmx2048m` in `android/gradle.properties`.
