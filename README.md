# TrackFuel

Modern, fast, adaptive nutrition, lifting, cardio, and training engine built with SvelteKit 3 + Svelte 5 runes, Tailwind CSS v4, Valibot, LayerChart v2, and Supabase.

> **Disclaimer:** TrackFuel is a personal nutrition and training tracking tool, not medical advice.

## Development

```bash
pnpm install
pnpm dev          # Start dev server
pnpm check        # SvelteKit sync + svelte-check (TypeScript 7)
pnpm test         # Vitest unit tests (adaptive expenditure engine)
pnpm lint         # Biome check
pnpm build        # Pure static PWA build -> ./build
pnpm media:audit  # Audit exercise media licenses (pass `--production` before commercial launch)
```

## Launch Checklist
- [ ] Run `pnpm test`, `pnpm check`, `pnpm build`
- [ ] Pass `pnpm media:audit --production` (or replace unverified media with commercial-licensed/in-house assets)
- [ ] Apply all SQL migrations in `supabase/migrations/` and verify RLS policies

## Supabase Setup (Phase 1)

1. Copy `.env.example` to `.env` and fill in your Supabase project values:
   ```bash
   PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
2. Run [`supabase/migrations/0001_phase1_schema.sql`](supabase/migrations/0001_phase1_schema.sql) in the Supabase SQL Editor (or via Supabase CLI `supabase db push`).
   - Creates `plans`, `entitlements`, `profiles`, `weight_logs`, `custom_foods`, `saved_meals`, `food_logs`, `weekly_checkins`.
   - Adds `(user_id, date)` indexes on every log table and `(user_id, updated_at)` indexes for last-write-wins sync.
   - Enables Row Level Security (`auth.uid() = user_id`) on every user table.
   - Preserves history via soft deletes (`deleted_at`); hard deletion only occurs through the explicit `delete_my_account()` RPC in Settings.

> If `.env` values are not set yet, TrackFuel runs in local IndexedDB preview mode so you can test every Phase 1 screen immediately.

## Architecture

- `src/lib/adaptive/` — Pure adaptive expenditure engine (Mifflin-St Jeor, EMA trend weight, rolling 14–28d TDEE, early blending, smoothing, clamping) + Vitest tests.
- `src/lib/auth/` — Email + password via Supabase PKCE with webview-safe storage (`tokenStorage.ts`) and a provider-agnostic `AuthProvider` interface for adding Google OAuth + account linking later.
- `src/lib/db/` — Supabase client, zero-dependency typed IndexedDB cache, offline outbox, and simple last-write-wins sync (`updated_at`).
- `src/lib/entitlements/` — `can(feature)` plan gate (all features unlocked for now; backed by `plans` + `entitlements` tables).
- `src/lib/platform/` — Native-ready abstraction for haptics, camera/barcode, share, file pick/save, notifications, status bar, and safe areas (web implementation today; Capacitor plugs in during Phase 8).
- `src/components/charts/Chart.svelte` — Thin wrapper around LayerChart v2 so ECharts can be swapped in later in a single file.

## Adding Capacitor Later (Android & iOS)

TrackFuel is already configured for Capacitor: pure static output (`build/`), relative asset paths, safe-area CSS (`env(safe-area-inset-*)`), PKCE auth with non-cookie storage, and all device APIs behind `src/lib/platform`.

1. Install Capacitor packages:
   ```bash
   pnpm add @capacitor/core
   pnpm add -D @capacitor/cli @capacitor/android @capacitor/ios
   ```
2. Initialize Capacitor pointing at `build`:
   ```bash
   npx cap init TrackFuel app.trackfuel.mobile --web-dir build
   ```
3. Build static assets and add native platforms:
   ```bash
   pnpm build
   npx cap add android
   npx cap add ios
   npx cap sync
   ```
4. Implement a `capacitorPlatform: PlatformBridge` in `src/lib/platform/capacitor.ts` using `@capacitor/haptics`, `@capacitor/share`, `@capacitor/filesystem`, `@capacitor/local-notifications`, `@capacitor/status-bar`, and a barcode plugin, then call `setPlatform(capacitorPlatform)` during app boot when `Capacitor.isNativePlatform()`.
5. Build native binaries:
   - **Android (debug APK):** `npx cap open android` (or `cd android && ./gradlew assembleDebug`)
   - **iOS:** `npx cap open ios` (requires macOS + Xcode)

## Camera Barcode Scanning & Media Audit

- **HTTPS requirement:** Camera access (`navigator.mediaDevices.getUserMedia`) for food barcode scanning requires a secure context (`https://` or `http://localhost` / `127.0.0.1`). Manual barcode entry works everywhere.
- **Launch checklist (`media:audit`):** Run `pnpm media:audit` (and `pnpm media:audit --production` before commercial release) to verify all exercise demonstration assets have verified commercial licenses (`commercial_ok = true`).
