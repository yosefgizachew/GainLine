# TrackFuel — Phase Report (Phases 1–7, excluding Phase 8)

## Build & Test Status (after `fix-routines-history`)
- **`pnpm test` (Vitest 5.1.2):** **54 / 54 passed** across **13 test files** (`1.92 s`)
  - `src/lib/adaptive/expenditure.test.ts` (11)
  - `src/lib/photoPrompt/photoPrompt.test.ts` (6)
  - `src/lib/foodPresets/presets.test.ts` (3)
  - `src/lib/foods/search.test.ts` (2)
  - `src/lib/exercises/naming.test.ts` (3 — equivalence keys, Styles A/B/C, bodyweight/implied equipment, My Name, search ranking)
  - `src/lib/lifting/lifting.test.ts` (8, including 2,000-set PR perf test < 25ms)
  - `src/lib/lifting/history.test.ts` (2 — reverse-chronological sorting, month grouping, pagination, header stats, filtering)
  - `src/lib/cardio/cardio.test.ts` (1)
  - `src/lib/importers/food/food.test.ts` (1)
  - `src/lib/importers/workouts/workouts.test.ts` (6, including real 606-row Hevy fixture: 31 workouts, 239 blocks, 40 exercises -> **40 auto-matched / 0 needs review / 0 custom / 0 dropped rows**)
  - `src/lib/importers/cardio/cardio.test.ts` (1)
  - `src/lib/importers/weight/weight.test.ts` (1)
  - `src/lib/training/training.test.ts` (9, including hard-set counting, equipment rounding, over-MRV safety, and Chest 4w/5d/2-session acceptance test)
- **`pnpm check` (`svelte-check` + TS 7.1.2):** **0 errors** (1 a11y warning in `PickerSheet.svelte`)
- **`pnpm build` (Vite 8.4.4 + `adapter-static` + `@vite-pwa/sveltekit`):** **PASS** (16 prerendered routes + SPA fallback `404.html` for `/exercises/[slug]`, `/workout/routines/[id]`, `/workout/history/[id]`, 134 PWA precache entries / 3,284.87 KiB)
- **`pnpm media:audit`:** **PASS (personal mode)** — 889+ exercises audited (`0` verified `commercial_ok=true`, `875` with Free Exercise DB WebP frames, `40` using `MuscleMap` fallback; `--production` exits 1 until commercial media is verified).

## Routines & History Fix (`fix-routines-history`) Summary
- **Root Causes Diagnosed:**
  - **Routines:** Sub-nav `Routines` link in `/lift` pointed back to `/lift` (dead link with no `/workout/routines` or `/workout/routines/[id]` routes), and `workout_routines` lacked `routine_exercises`/`routine_sets`/folder/archive columns.
  - **History:** Sub-nav `History` link in `/lift` also pointed back to `/lift` (truncated `slice(0, 20)` with no `/workout/history` or `/workout/history/[id]` routes, no month grouping, pagination, filters, calendar, or 30-day trash restore).
- **Implemented:**
  - `WorkoutSubNav.svelte` (`Start` `/lift`, `Routines` `/workout/routines`, `Blocks` `/training`, `History` `/workout/history`, `Exercises` `/exercises`).
  - `/workout/routines` + `/workout/routines/[id]` (folders, search, Blocks section, duplicate/rename/move/archive/delete+Undo/reorder, multi-add exercise picker, sets/reps/weight/set_type/rest/supersets/drag-reorder, unsaved-changes guard, autosave draft, Start routine).
  - `/workout/history` + `/workout/history/[id]` (header stats, search by title/exercise, muscle filter, Calendar toggle with workout-day dots, month-grouped paginated list, 30-day Trash restore, bulk delete+Undo, detail view with edit/repeat/save-as-routine/share/delete).
  - `supabase/migrations/0008_routines_history.sql` (`workout_routines` columns + `routine_exercises` + `routine_sets` with RLS).
- **Unfinished:** Live Playwright browser E2E run and live Supabase remote DB migration push (`0001`–`0008` are ready in `supabase/migrations/`).

## Exercise Identity Restructure (`exercise-identity-restructure`) Summary
- **Catalog Restructure (`scripts/restructure-exercises.mjs`, `NAMING_REVIEW.md`):** **889** exercises restructured, **25** curated overrides applied (User 40 + `Bench Press (Barbell)`), **26** new curated entries added (**915** total catalog entries), **26** long/ambiguous names flagged in `NAMING_REVIEW.md`.
- **Unified Name Engine (`src/lib/exercises/naming.ts`):** `parseExerciseName`, `formatExerciseName` (Styles A/B/C), `canonicalKey`, `generateAliases`, equipment/movement synonyms, and curated equivalences; non-destructive migration (`supabase/migrations/0007_exercise_identity.sql`) preserving all existing `exercise_id` history.
- **Hevy Real Fixture (`tests/fixtures/workouts/hevy_workout_data.csv`):** **606** set rows read, **31** workouts, **239** exercise blocks, **40 / 40** distinct exercises auto-matched (**0** customs, **0** needs review, **0** rows dropped).
- **Fuzzy Library:** Lazy-loaded `fuzzball` (`12.82 KB gz` + `14.41 KB gz` runtime) used only in the CSV import resolve pipeline.

## Navigation, Read-Only Home, Training Engine & Block Builder Summary
1. **Navigation Restructure (`nav-home`):** 5-tab `BottomNav` (**Home** `/`, **Food** `/foods`, **Workout** `/lift`, **Progress** `/weight` with check-in badge dot, **Profile** `/settings`). Moved all food logging/meal slots/favorites into `/foods`.
2. **Read-Only Home Dashboard (`nav-home`):** Zero logging controls on `/`. Shows Calories Left / Over, Macro Bars Left/Over, 7d intake & protein streak, Trend Weight + check-in status, Active Block strip, Next Workout preview, Weekly Sets per Muscle with MEV/MAV/MRV zones, Strength Trend (top 5 lifts, 4w/12w/1y/all), Workouts/Week + streak, Weekly Volume Load, Recent PRs, and Cardio/Steps, with per-user **Customize** (show/hide/reorder) sheet.
3. **Adaptive Training Engine (`training-engine`):** Added `countHardSetsByMuscle` (RIR ≤ 4 / RPE ≥ 6, primary = 1, secondary = 0.5, warm-ups excluded), equipment-aware rounding (`2 kg` DB/KB, `2.5 kg` barbell/cable), stricter over-MRV specialization autoregulation, `SessionFeedbackSheet` after finishing workouts, and pre-filled `Target` load/reps beside `Prev` in `/lift`.
4. **Specialization Block Builder (`block-builder`):** Added `supabase/migrations/0005_training_blocks.sql` (8 RLS-protected tables), 6-step wizard in `/training` (target + region, length/deload/start date, days/sessions-per-day AM+PM/sets, maintain-vs-drop muscles, equipment/time, review/edit/over-MRV override/start block/end summary), gated behind `can()`.

## Bundle & Chunk Sizes (Gzipped)
- **Initial JS (`/` preloads):** **299.55 KB gz** (`1,984.43 KB` raw across 24 chunks — includes `generatedCatalog` `231 KB gz` pulled in via `liftingState` on Home; making `generatedCatalog` dynamically imported in `liftingState` will bring `/` back under ~`75 KB gz`).
- **Lazy `BarcodeScannerSheet` chunk:** **2.88 KB gz** + `barcode-detector` fallback chunk: **14.96 KB gz**
- **Lazy Chart chunks (`Chart`, `BarSeriesChart`, `ExerciseProgressChart`):** ~**115–126 KB gz**

## Known Unfinished / Follow-ups
- `generatedCatalog.json` (`231 KB gz`) is currently bundled into the `liftingState` chunk preloaded by `/` Home; switching `catalog.ts` to async fetch/dynamic import will drop `/` initial JS back under ~`75 KB gz`.
- Supabase RLS policies in `0005_training_blocks.sql` are defined and indexed; live multi-user Supabase RLS integration tests require a live Supabase project URL/key.

## UI Polish & Per-Section CSV Update
- **Custom Picker Family (`/components/ui`):** `PickerSheet`, `SelectTrigger`, `DatePickerSheet`, `SetTypeSheet`, `RestTimerSheet`, `RirSheet`, `NumberStepper`, `Switch`, `RangeSlider` (0 KB external UI deps). Removed all native `<select>`, `<input type="date">`, `<input type="checkbox">`, and `<input type="range">` controls. Added `/dev/ui` style guide and upgraded Exercise `How to` tab + personal exercise notes.
- **Per-Section CSV Import/Export (`/lib/importers/{food,workouts,cardio,weight}` + `SectionCsvSheet.svelte`):** Replaced combined `/data` screen with per-section `CSV` sheets on Foods, Lift, Cardio, and Weight (Settings keeps JSON backup + account deletion). Added `tests/fixtures/*` and 4 section test suites (`38 / 38` passing).
- **Sample files still needed from user to finalize third-party formats:** Real **Hevy** CSV export, real **Strong** CSV export, and any real **MyFitnessPal / ProFactor** food CSV export.

## What's Built Per Phase
- **Phase 1 (Nutrition + Weight + Adaptive Calories):** Onboarding, Mifflin-St Jeor + goal rate, EMA trend weight (`α = 0.1`), food log + custom foods + saved meals + favorites, rolling 14–28d adaptive TDEE engine, weekly check-in, Supabase RLS schema (`0001_phase1_schema.sql`), IndexedDB offline cache + LWW outbox sync, `/lib/entitlements`, `/lib/platform`.
- **Phase 2 (Photo Logging + Ethiopian Presets):** `/photo` prompt generator (dish names, injera count, oil level, round-up rule) + tolerant Valibot JSON parser + editable preview + save-as-quick-log; 13 Ethiopian presets (`ethiopian.ts`) with low/typical/high oil ranges, USDA/Open Food Facts/Estimate tags, search & inline overrides.
- **Phase 3 (Lifting Logger + Exercise Library + Detail Screen):**
  - `0002_phase3_lifting.sql` with `muscle_groups`, `exercises`, `exercise_media`, `workouts`, `workout_exercises`, `sets`, `workout_routines`, `exercise_weekly_summaries` trigger, and RLS.
  - 113 curated exercises across all 14 muscle groups (8–9 featured per muscle), original instructions/cues/mistakes, Hevy/Strong aliases, "My equipment" filter, private custom exercises.
  - `/lib/media` provider-agnostic layer + `ExerciseMediaPlayer` + original front/back `MuscleMap` SVG + `LICENSES.md` + `MISSING_MEDIA.md` + `pnpm media:audit` + `pnpm seed:exercises`.
  - `/lift` logger (sets, weight/reps/RIR/set type, rest timer, previous-session autofill, routines, copy last workout, edit past workouts, weekly hard sets).
  - `/exercises/[slug]` detail screen (Summary | History | How to tabs, 5 metric chips, PR card with 1/3/5/8/10/12RM, paginated history, substitutes).
- **Phase 4 (Cardio):** `0003_phase4_cardio.sql`, `/cardio` route (run/walk/cycle/row/swim/stairs/other, duration, distance, avg/max HR, kcal, RPE, zone minutes, daily steps, weekly summaries).
- **Phase 5 (CSV Import & Export):** `/data` route + `/lib/importers` — 1-tap CSV exports (nutrition, lifting, cardio, weight) + full JSON backup; CSV importer with column mapping, dry run, duplicate detection, unit conversion, Strong/Hevy-style auto-detection, and undo.
- **Phase 7 (Adaptive Training Engine + Specialization Generator):** `/training` route + `/lib/training` — editable MV/MEV/MAV/MRV landmarks by experience level, post-session autoregulation, double-progression load suggestions, 4–8 week specialization block generator (target muscle first, Week 1 ramp, MRV cap, synergy spacing, mandatory deload, push to logger).
- **Phase 6 (Dashboards & Polish):** `/dashboard` route with lazy-loaded trend weight, 7-day calorie intake bars, weekly muscle volume vs MEV/MRV bands, cardio weekly volume, 28-day consistency heatmap, and PR timeline.

## Intentionally Skipped / Left for Later
- **Phase 8 (Skipped per instructions):** Capacitor Android/iOS native plugins, barcode scanner, fasting timer, Google OAuth, health-data integrations.
- **Skipped per efficiency rules:** Radar chart, PR confetti.
- **Known gaps:**
  - `src/lib/exercises/` has 113 curated exercises (`0` with downloaded animated MP4/WebM media; all use `MuscleMap` fallback — see `MISSING_MEDIA.md`).
  - Phase 3/4/7 state persists to IndexedDB (`meta` store) locally; Supabase table migrations (`0002`, `0003`) are ready when cloud sync is extended to lifting/cardio tables.
  - Hevy/Strong CSV importer was built and tested against standard Strong/Hevy column patterns; validate against your exact real export file when ready.

## Master Plan (Parts A, C, D, E, B)
- **Part A (Auth & Account Management):** `src/lib/auth/{security,providers,auth.svelte}.ts`, `/auth`, `/auth/callback`, `/auth/reset-password`, `/legal`, `/settings` account section (avatar upload, password/email change, TOTP MFA enroll/unenroll, linked accounts, session controls, account deletion), `supabase/migrations/0009_part_a_auth_profiles.sql`, `supabase/functions/delete-account/index.ts`, `/docs/auth-setup.md`, `/docs/email-templates/*`.
  - *Waiting on user (manual dashboard steps):* Google Cloud OAuth Client ID/Secret, Supabase Google Provider + Email Confirmation + MFA + Redirect URLs + Edge Function deploy (`delete-account`), documented in `/docs/auth-setup.md`.
- **Part C (Partial Reps):** `0010_part_c_partial_reps.sql`, `partial_reps` + `partial_type` on sets, `formatSetDisplay`/`effectiveVolumeReps`/`effectiveSetRir`/`totalPartialReps`, logger `+ partials` input + auto RIR 0, Exercise History & History detail, Settings toggles, Workout CSV import/export (`partial_reps` column).
- **Part D (Weekly Program & Targets):** `0011_part_d_weekly_plan.sql`, `src/lib/training/weeklyPlan.ts`, `src/lib/state/weeklyPlan.svelte.ts`, `/workout/plan` (Mon–Sun fixed/flexible schedule, missed-workout policy, copy last week, repeat weekly, reminders, weekly targets), `WorkoutSubNav` 6-tab bar, Home `next_workout` + weekly progress wiring.
- **Part E (Beginner Plan Builder):** `src/lib/training/beginner.ts` (2–3d Full Body A/B, 4d Upper/Lower, 5–6d recommendation + override, equipment profiles, injury avoidance, first-session RIR 3–4 guide, 6–8w deload) + `/training/beginner` wizard with exercise swap & one-tap plan creation.
- **Part B (Multi-Step Onboarding):** `0012_part_b_onboarding.sql`, `src/lib/onboarding/plan.ts`, `/onboarding` 16-step single-question flow with IDB draft persistence, "prefer not to say" BMR averaging, under-18 & >1%/wk safety guards, Ethiopian/Eritrean food option, Step 16 review integrating Part D targets & Part E starter plan, and auth handoff.
- **Verification (final):** `pnpm test` (`17` files, `73/73` passed), `pnpm check` (`0` errors), `pnpm build` (PASS, `148` precache entries, `3385.72 KiB`; largest chunk `256.22 kB` gzipped for `generatedCatalog` lazy chunk).
- **Deferred per scope:** Part F (Capacitor + native Google Sign-In) and Part G (Health Connect / Apple Health).

## Deployment + Account Audit + Steps + Capacitor + APK Release + International-First (GainLine)

### Built per Part
- **Part 1 (Deployment Readiness):** `vercel.json` (SPA fallback to `/404.html`, CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`), PWA "New version available" banner in `+layout.svelte`, `/docs/DEPLOY.md`.
- **Part 2 (Account Management Audit):**
  - **Built:** Email+password + verification (`auth.svelte.ts`, `/auth`, `/auth/callback`), Google Web OAuth + ID-token native login, password reset (`/auth/reset-password`), account linking + last-method unlink guard (`canUnlinkIdentity`), Profile > Account (display name, avatar upload, change email/password, TOTP MFA enroll/verify/unenroll, session controls, JSON export, Edge Function `delete-account`), route guards (`resolveRouteGuard`), session expiry handling.
  - **Fixed in audit:** Added missing `step_logs`, `weekly_plan_days`, `weekly_plans`, `weekly_targets` to `supabase/functions/delete-account/index.ts`; updated `/docs/auth-setup.md` with Google consent screen publishing status & Vercel wildcard redirect URLs.
- **Part 3 (Steps Feature):** `src/lib/steps/index.ts` (`StepSource` interface, `dedupeStepRecords`, `resolveDailySteps` with user-chosen priority — never sums across sources, `summarizeWeeklySteps`), `0013_steps_source.sql`, `src/lib/importers/steps/index.ts`, `SectionCsvSheet` Steps CSV support, `/cardio` quick-add (`+1k/+2.5k/+5k`), source badge, weekly bar chart, Home progress bar vs `dailyStepsTarget` (default `10,000`).
- **Part 4 (Capacitor Android + iOS):** `capacitor.config.ts` (`com.yosef.gainline`, `GainLine`, `webDir: 'build'`), `android/` & `ios/` projects, generated icons/splash (`@capacitor/assets`), `src/lib/platform/capacitor.ts` (haptics, share, filesystem+share, local notifications, status bar, safe areas, back button, deep links, keyboard resize), `@capacitor/preferences` token storage (`tokenStorage.ts`), native Google Sign-In (`@capgo/capacitor-social-login`, `MPL-2.0`) with system-browser OAuth fallback, `/docs/ANDROID.md`.
- **Part 5 (Release APK + `/download` + Update Check):** Gradle release signing (`android/app/build.gradle` + gitignored `android/keystore.properties`), `scripts/build-release-apk.mjs` (`gainline.apk` + `gainline.apk.sha256` + auto-increment `versionCode` + `static/version.json`), `/download` (platform-aware Android APK + iOS Safari Add to Home Screen), in-app update banner & force-update gate (`src/lib/update/versionCheck.ts`), `/docs/RELEASE.md`, `/docs/ANDROID_VERIFICATION.md`.
- **Part 6 (International-First & GainLine Rebrand):** `src/lib/brand.ts` (`APP_NAME = 'GainLine'`, `APP_ID = 'com.yosef.gainline'`), rebrand across manifest/HTML/UI/docs/email templates; Cuisine Packs framework (`src/lib/foodPresets/packs.ts`, all packs OFF by default, Ethiopian/Eritrean as first pack); updated search ranking (recents -> favorites -> custom -> enabled cuisine packs -> USDA/country-scoped OFF) + prominent "Add missing food"; Region & Formats (`src/lib/i18n/region.ts`, country auto-detect, first day of week, 12/24h time, `Intl` formatting); lightweight zero-dep i18n (`src/lib/i18n/index.ts`, `en.json`, `Intl.PluralRules`, RTL detection); `/docs/FOOD_DATA.md`; lawyer-review-flagged GDPR-friendly `/legal`.

### Plugins & Licenses Added
- `@capacitor/core`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/cli`, `@capacitor/assets`, `@capacitor/haptics`, `@capacitor/share`, `@capacitor/filesystem`, `@capacitor/local-notifications`, `@capacitor/status-bar`, `@capacitor/app`, `@capacitor/preferences`, `@capacitor/keyboard`, `@capacitor/browser`, `@capacitor/splash-screen`: **MIT**
- `@capgo/capacitor-social-login` (`9.0.3`): **MPL-2.0**
- Custom zero-dep i18n module (`src/lib/i18n/`): `< 1 KB` gzipped.

### Manual Steps Required From User
1. **Google Cloud Console:** Create Web + Android (`com.yosef.gainline` + debug/release SHA-1) OAuth Client IDs, publish OAuth consent screen (see `/docs/auth-setup.md` & `/docs/ANDROID.md`).
2. **Supabase Dashboard:** Apply migrations `0001`–`0013`, deploy `delete-account` Edge Function, set Site URL, Redirect URLs (Vercel + `com.yosef.gainline://auth/callback`), Google Provider, Email Confirmation, MFA, Manual Linking (see `/docs/DEPLOY.md` & `/docs/auth-setup.md`).
3. **Vercel:** Import repo, set `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` (and optional `PUBLIC_GOOGLE_WEB_CLIENT_ID`), deploy.
4. **Release Keystore & GitHub Release:** Generate keystore locally (`keytool`), create `android/keystore.properties`, run `pnpm android:build:release`, publish `gainline.apk` + `.sha256` to GitHub Releases, push updated `static/version.json` (see `/docs/RELEASE.md`).
5. **Android Developer Verification:** Register `com.yosef.gainline` + signed APK in Android Developer Console before wide APK distribution (see `/docs/ANDROID_VERIFICATION.md`).
6. **Legal:** Have a lawyer review `/legal` before commercial launch.

## Fix Pass: Auth Gate After Onboarding + Partial Reps in Previous-Session Data
- **Auth gate root cause:** `authState.init()` previously created an `isLocalOnly: true` guest user (`local-...`) when Supabase wasn't configured and `authState.continueLocalOnly()` allowed entering the app without an authenticated session; `resolveRouteGuard` also blocked signed-out visitors from `/onboarding` instead of letting them preview onboarding and gating app entry at account creation.
- **Auth gate fixes:** Removed `continueLocalOnly()` and `getOrCreateLocalUserId()` from `src/lib/auth/auth.svelte.ts` + `src/routes/auth/+page.svelte`; updated `resolveRouteGuard` (`src/lib/auth/security.ts`) so signed-out visitors can only view `/onboarding`, `/auth*`, `/legal`, and `/download`, and every other route redirects to `/auth?next=...`; added `src/lib/onboarding/attach.ts` (`attachPendingOnboardingDraft`) so IDB onboarding drafts (`pendingAttach: true`) attach automatically after email sign-up, Google OAuth, and email verification (`/auth/callback`).
- **Partial reps previous-session fixes:**
  - Where it was dropped: `addExerciseToWorkout`, `addSet`, `copyLastWorkout`, and `repeatWorkout` in `src/lib/state/lifting.svelte.ts` did not copy `partial_reps`/`partial_type`, and `src/routes/lift/+page.svelte` did not display a `Prev:` line per set.
  - Fixed: `formatSetDisplay` (`src/lib/lifting/pr.ts`) now renders optional `partial_type` (`100 kg × 10 + 3p (lengthened)`); `lift/+page.svelte` renders read-only `Prev:` per set even when partial tracking is toggled off; `addExerciseToWorkout`, `addSet`, `copyLastWorkout`, and `repeatWorkout` carry `partial_reps` and `partial_type` when partial tracking is enabled (and `copyLastWorkout`/`repeatWorkout` no longer double-add routine exercises); verified `partial_reps` round-trip in CSV export/import.

## Strict Fix Pass: Auth + Auth Gate + Partial Reps + Build Stamp
- **Build Stamp:** Injected `__APP_VERSION__`, `__GIT_HASH__`, `__BUILD_TIME__` in `vite.config.ts:1` via `define`, exposed in `src/lib/brand.ts:12`, rendered in `src/routes/settings/+page.svelte:604` (Profile > About) and `src/routes/auth/+page.svelte:299` (Sign-in footer).
- **Auth Root Causes Fixed:**
  - `src/lib/auth/auth.svelte.ts:120`: `init()` lacked an `initPromise` singleton (could register `onAuthStateChange` twice); `signOut()` (`408`) did not call `idbClearAll()`; errors were not logged with `AUTH-xxx` codes.
  - `src/lib/db/supabase.ts:1`: lacked `validateSupabaseConfig` for missing/placeholder URLs and `sb_publishable_` key checks; `src/routes/+layout.svelte:138` now renders a clear config error screen when unconfigured.
  - `src/routes/auth/callback/+page.svelte:16`: ignored OAuth `error` and `error_description` URL params; now parsed via `parseOAuthCallbackParams` (`src/lib/auth/security.ts:116`) with friendly errors + `AUTH-xxx` codes.
  - `src/lib/db/sync.ts:31` & `src/lib/state/{lifting,cardio}.svelte.ts`: still had `'local-user'` fallbacks; replaced with `assertAuthenticatedUserId` (`src/lib/auth/security.ts:151`) so writes without an authenticated `user_id` throw.
- **Target & Partial Reps Root Causes Fixed:**
  - `src/routes/lift/+page.svelte:297`: restored `Prev:` / `Target:` header without altering target math, and added `formatPartialHint` (`src/lib/lifting/pr.ts:35`) to show `last: 10 + 3p` only when the previous set had partials.
  - `src/lib/state/lifting.svelte.ts:460,690`: `startWorkout` now carries routine `partial_reps`/`partial_type`, `updateSet` queues `sets` to outbox (`src/lib/db/types.ts:125`, `src/lib/db/idb.ts:4` `DB_VERSION = 2`), and `exercises/[slug]/+page.svelte:278` + `workout/history/[id]/+page.svelte:164` display `partial_type` labels.
- **Migrations:** Reviewed `0001`–`0013` (no `auth.users` trigger exists; profile creation is client-side upsert with `onConflict: 'user_id'`; `0010` adds `partial_reps` and `partial_type`). No new SQL migration required.

## Fix Pass: `each_key_duplicate` Crash Prevention
- **Helper added:** `assertUniqueKeys(list, getKey, label)` & `dedupeByKey` in `src/lib/utils/keys.ts` (logs label + duplicate key in dev and deduplicates by first-priority item).
- **Duplicate key risks fixed (`file:line`):**
  - `src/routes/+page.svelte:70,481` (`cardSettings` IDB merge could keep duplicate card IDs; `recentPrs` keyed by `exerciseId + dateIso` could collide on same-day PRs -> guarded with `assertUniqueKeys` and composite key).
  - `src/lib/foods/search.ts:126` & `src/routes/foods/+page.svelte:286,569` & `src/components/QuickLogSheet.svelte:102,373`: merged `recent`/`favorite`/`custom`/`cuisine`/`usda`/`openfoodfacts` hits only deduped by name, not `id`, and OFF results without barcodes shared `id` -> now deduped with `assertUniqueKeys(..., '${h.source}:${h.id}')` and keyed by `${hit.source}:${hit.id}`.
  - `src/routes/dashboard/+page.svelte:219`, `src/routes/exercises/[slug]/+page.svelte:337,377,397`, `src/components/ExerciseMediaPlayer.svelte:42`, `src/routes/photo/+page.svelte:412`, `src/components/SectionCsvSheet.svelte:613,632`, `src/routes/workout/history/+page.svelte:287`: non-unique text/URL/muscle keys replaced with composite or deduplicated keys.

## Final Auth Pass (`auth-final`)
- **Prior `fix-auth-partials` commit:** Verified present at `71764d3`.
- **Root causes fixed (`file:line`):**
  - `src/lib/auth/auth.svelte.ts:36`: `callbackUrl` appended `?next=...` to `redirectTo`, which could fail strict redirect matching; now stores `next` in `sessionStorage` (`gainline_auth_next`) and passes exact `${origin}/auth/callback`.
  - `src/lib/auth/security.ts:104`: `access_blocked` / `not a test user`, `weak_password`, and `popup` blocked errors lacked dedicated actionable mappings (`AUTH-G03`, `AUTH-G04`, `AUTH-113`, `AUTH-114`).
  - `src/routes/auth/callback/+page.svelte:55`: `errorCode` was hidden behind `isDev`; now always displays visible short error code on OAuth error screens and routes attached drafts to `/`.
  - Added public `/auth/diagnostics` (`src/routes/auth/diagnostics/+page.svelte`), `/auth/reset` alias (`src/routes/auth/reset/+page.svelte`), and `/docs/AUTH_SETUP_NOW.md` with exact live dashboard values.
- **SQL migrations:** Reviewed `0001`–`0013` (`0009` has no `auth.users` trigger; profile creation is client-side idempotent upsert with `onConflict: 'user_id'`). No new SQL migration required.

## Training System Update (Workout Entry, Routines, Multi-Priority Specialization)
- **Workout Tab (`src/routes/lift/+page.svelte`):** Exclusively the daily workout entry point (removed `Saved routines` and any "Suggest Workout" interface). Active Specialization takes priority; otherwise follows the active Routine's fixed Mon–Sun weekday schedule (showing Today's Workout, Upcoming Days, and Rest Days), or guides the user to Routines/Specialization if neither exists.
- **Get Started / Onboarding (`src/routes/onboarding/+page.svelte`, `src/lib/onboarding/attach.ts`):** Removed all routine generation (`generateBeginnerPlan` / `Starter Training Plan`) and now directs users to the **Workout → Routines** tab after setup. Fixed light-mode support across all onboarding screens by adding `ThemeToggle`, syncing `appState.applyTheme` immediately on toggle/mount, and replacing hardcoded dark-only `text-rose-*`/`text-amber-*` classes with `--danger`/`--warn` tokens.
- **Routines Tab (`src/routes/workout/routines/+page.svelte`, `src/routes/workout/routines/[id]/+page.svelte`, `src/lib/training/beginner.ts`):** Now the single place for creating, viewing, editing, and managing routines. Supports both **Manual** creation and **Automatic Split** (`recommendSplitStructure`, unlocked for all users with no paywall) — recommending the split and restricting exercise selection to each day's `allowed_muscles` while users manually populate the workouts.
- **Specialization (`src/lib/training/types.ts`, `src/lib/training/specialization.ts`, `src/routes/training/+page.svelte`):** Enforces a maximum of **2 priority muscles** per mesocycle (1 primary + 1 optional secondary), each with its own independent regional emphasis selector (`regionEmphasis` and `secondaryRegionEmphasis`). Schedules maintenance volume across **all** non-priority, non-dropped muscle groups (`chest`, `back`, `shoulders`, `quads`, `hamstrings`, `glutes`, `biceps`, `triceps`, `calves`, `abs`) so no body part is omitted, and provides a continuous **Mesocycle Evaluation & Phase Transition** flow (Rotate Priority Muscle, Recovery/Conservative, Extend Block).
- **Curated Specialization Exercise Library (`src/lib/training/curatedLibrary.ts`, `src/lib/training/specialization.ts`):**
  - Replaced generic catalog picking with `CURATED_SPECIALIZATION_LIBRARY` matching the exact approved hierarchy across all 16 muscle/region groups.
  - Specialization workouts (both priority and whole-body maintenance) select **only** approved exercises filtered by region, available equipment, and experience level, avoiding duplicate `overlapGroup`s in the same workout and warning clearly (`Insufficient equipment coverage`) rather than silently substituting unapproved exercises.
  - **Unresolved catalog mappings (flagged in `UNRESOLVED_LIBRARY_MAPPINGS`, never silently substituted):** `Neck bridge` (advanced-only, not in catalog), `Smith barbell shrug`, `Iso-lateral high press`, `OSP` (ambiguous front-delt abbreviation), `Bayesian cable curl`, `Katana extension`, `Cable extension` (forearm pronated wrist extension), `Machine hip drive`, `Sumo squat`, `Pendulum squat calf raise`.
- **Specialization Equipment Picker Root Cause (`src/components/ui/PickerSheet.svelte`, `src/routes/training/+page.svelte`):** `PickerSheet`'s `$effect` previously read `filtered` (which depends on `search`) and `values` while writing `search`, `draftValues`, `dragY`, and `activeIndex` without `untrack` or open-edge detection (`open && !wasOpen`), causing reactive re-runs/update-depth failures and resetting multi-select/filter state when opening or filtering the 19-item Equipment picker. Fixed by tracking only `open` transitions with `untrack()`, filtering `myEquipment` against `EQUIPMENT_LABELS`, excluding both priority muscles in Step 4, and persisting applied equipment via `liftingState.setMyEquipment()`.
- **Random / Intermittent Error Root Causes Fixed:**
  1. `src/lib/db/idb.ts`: `openDb()` cached a rejected `dbPromise` permanently on IndexedDB open/lock errors; now clears `dbPromise` on `onerror`/`onblocked`.
  2. `src/lib/foods/search.ts`: Open Food Facts `fetch()` calls had no timeout or network exception guard; added `fetchWithTimeout` (8s `AbortController`) returning clean fallbacks instead of unhandled rejections.
  3. `src/lib/db/sync.ts`: `syncWithSupabase()` surfaced raw/opaque errors; added `formatSyncError()` with console diagnostics for network, session expiry, and RLS failures.
- **Deferred Features:** `smart_coach` (`src/lib/entitlements/index.ts`) remains deferred for a future coaching layer.
- **Unresolved / Live Flows:** Live Supabase/Google OAuth round-trips and Android Health Connect device sync require live deployment & device testing.

## Full-Body Specialization Coverage + Branded SEO
- **Full-Body Maintenance Fix (`src/lib/training/specialization.ts`, `src/lib/training/curatedLibrary.ts`):**
  - Expanded `ALL_MAINTENANCE_MUSCLES` to all 13 curated-library muscles (`chest`, `back`, `shoulders`, `biceps`, `triceps`, `forearms`, `neck`, `quads`, `hamstrings`, `glutes`, `adductors`, `abductors`, `calves`) — previously `forearms` and `neck` were missing.
  - Added `MAINTENANCE_TARGETS` so multi-region muscles (`back`: lats/upper back, traps, lower back; `shoulders`: front/side/rear delts) are interleaved across available training days, ensuring every non-excluded, non-priority muscle and sub-region receives actual scheduled workouts and working sets in every week (including later weeks and deload week).
  - Updated `isEquipmentCompatible()` so `bodyweight` exercises (e.g., neck & bodyweight lower-back options) remain available alongside gym equipment filters.
  - Verified in `src/lib/training/training.test.ts` across Chest, Biceps, Back, Two-muscle (Chest + Biceps), 3–6 training-day schedules, and explicit `dropMuscles` exclusions (`21` test files, `103` tests passing).
- **Branded SEO (`src/app.html`, `src/routes/+page.svelte`, `src/routes/+layout.svelte`, `static/robots.txt`, `static/sitemap.xml`, `vercel.json`):**
  - Set homepage `<title>GainLine | Fitness & Training</title>`, meta description, canonical `https://gain-line.vercel.app/`, `index, follow`, Open Graph, and Twitter tags in both `src/app.html` (static prerendered HTML) and `src/routes/+page.svelte`.
  - Added `static/robots.txt`, `static/sitemap.xml`, excluded them from the `404.html` rewrite in `vercel.json`, and added `noindex, nofollow` (`<meta name="robots">` + `X-Robots-Tag`) for all private/authenticated routes.

## Complete App Rebrand — TrackFuel
- **Files changed & branding locations updated:**
  - `src/lib/brand.ts`: `APP_NAME` updated from `GainLine` to `TrackFuel`.
  - `src/app.html` & `src/routes/+page.svelte`: Updated `<title>`, `apple-mobile-web-app-title`, meta description, `og:site_name`, `og:title`, `og:description`, `twitter:title`, and `twitter:description` to `TrackFuel`.
  - `src/routes/+layout.svelte`, `src/routes/+error.svelte`, `src/routes/auth/+page.svelte`, `src/routes/auth/callback/+page.svelte`, `src/routes/workout/routines/+page.svelte`, `src/lib/i18n/messages/en.json`: Updated update banners, loading text, error/chunk reload copy, terms notice, name-confirm subtitle, and automatic split description to `TrackFuel`.
  - `vite.config.ts`: Updated PWA manifest `name` and `short_name` to `TrackFuel`.
  - `capacitor.config.ts` & `android/app/src/main/res/values/strings.xml`: Updated `appName` / `app_name` / `title_activity_main` to `TrackFuel`.
  - `static/version.json` & `README.md`: Updated release notes and documentation headings/descriptions to `TrackFuel`.
- **Remaining intentional GainLine references (compatibility preserved):**
  - Bundle/package ID & custom URL scheme: `com.yosef.gainline` (`src/lib/brand.ts`, `capacitor.config.ts`, `android/app/src/main/res/values/strings.xml`, `src/lib/auth/auth.svelte.ts`, `src/routes/+layout.svelte`).
  - Deployment & release URLs: `https://gain-line.vercel.app/` (`PRODUCTION_WEB_ORIGIN`, canonical, `og:url`, `sitemap.xml`, `robots.txt`), `https://github.com/yosef/gainline/releases/latest/download/gainline.apk` (`GITHUB_RELEASES_BASE`, `static/version.json`, `src/routes/download/+page.svelte`), `package.json` `"name": "gainline"`.
  - Internal storage/log prefixes & comments: `gainline_auth_next` (`sessionStorage` key), `[GainLine ...]` console log prefixes, `https://gainline.app` User-Agent header, `src/lib/training/types.ts` JSDoc comment, historical `PHASE_REPORT.md` / `docs/` notes.
- **Unresolved branding assets:** None (existing vector/PNG icons are brand-neutral and do not contain the old brand name).

## SEO Fix + Returning User Login Flow
- **Google Search Indexing & Domain (`src/lib/brand.ts`, `src/app.html`, `src/routes/+page.svelte`, `src/routes/+layout.svelte`, `static/robots.txt`, `static/sitemap.xml`):**
  - Updated `PRODUCTION_WEB_ORIGIN`, canonical URL, Open Graph (`og:url`, `og:image`), Twitter (`twitter:image`), `sitemap.xml`, and `robots.txt` from `https://gain-line.vercel.app/` to `https://trackfuel-fit.vercel.app/`.
  - Added `SoftwareApplication` JSON-LD structured data in `src/app.html`.
  - Removed the duplicate `<meta name="robots" content="noindex, nofollow" />` from `<svelte:head>` in `src/routes/+layout.svelte` (which previously conflicted with `src/app.html`'s `index, follow`) and replaced it with a single `meta[name="robots"]` updater in `$effect` (`index, follow` on `/`, `/download`, `/legal`; `noindex, nofollow` on private/authenticated routes alongside `vercel.json` `X-Robots-Tag` headers).
- **Returning User Login Flow (`src/lib/db/sync.ts`, `src/lib/state/app.svelte.ts`, `src/routes/+layout.svelte`, `src/lib/auth/security.ts`, `src/lib/auth/auth.test.ts`):**
  - **Root causes fixed:**
    1. `last_sync_at` cursor in `src/lib/db/sync.ts` was global rather than scoped by `userId`, causing re-logins/user switches to skip pulling older `profiles` rows. Now scoped to `last_sync_at:${userId}` with a direct `fetchRemoteProfile(userId)` fallback if `appState.profile` is missing after sync.
    2. `appState.syncNow()` returned early when `this.syncing` was true instead of awaiting the active sync promise, causing `auth/callback` to see `appState.profile === null` and route returning users to `Confirm your name` / `/onboarding`. Now deduplicates via `syncPromise`.
    3. `src/routes/+layout.svelte` cleared `appState.loading` right after `loadFromCache()` before `syncNow()` finished on fresh browsers, briefly triggering `resolveRouteGuard` -> `/onboarding`. Added `profileReady` gate so `resolveRouteGuard` waits until remote profile hydration completes when `onboarding_completed` isn't cached yet.
    4. `resolveRouteGuard()` in `src/lib/auth/security.ts` now redirects authenticated users with `onboardingCompleted: true` away from `/onboarding` back to `/`.
- **Unresolved issues:** Live Google Search Console re-crawl and live Supabase OAuth round-trip require production deployment to `https://trackfuel-fit.vercel.app/`.

## Returning User Login & Onboarding Persistence Fix
- **Root causes found:**
  1. `appState.completeOnboarding()` (`src/lib/state/app.svelte.ts`) only queued `profiles` into the local `outbox` and called `syncNow()`, which silently swallowed errors into `lastSyncError` instead of throwing. If `profiles` upsert failed (e.g. non-integer `target_kcal`/`estimated_tdee_kcal` or earlier outbox failure), the user entered the app locally while `profiles` was never persisted to Supabase — then `authState.signOut()` wiped IndexedDB (`idbClearAll()`), causing the next login to see `profile === null` and restart name confirmation + onboarding.
  2. `fetchRemoteProfile()` (`src/lib/db/sync.ts`) returned `null` on both missing rows and network/auth errors without surfacing errors, so `/auth/callback` treated transient fetch failures as a brand-new user needing name confirmation and onboarding.
  3. `authState.signOut()` (`src/lib/auth/auth.svelte.ts`) cleared IndexedDB without flushing pending outbox writes or resetting `appState` in-memory session state.
- **Fixes implemented:**
  - `src/lib/state/app.svelte.ts`: Direct `supabase.from('profiles').upsert(record, { onConflict: 'user_id' })` inside `completeOnboarding()` with integer rounding/clamping for Postgres `integer`/`CHECK` constraints and explicit error throwing on failure; added `resetSessionState()`.
  - `src/lib/db/sync.ts`: `fetchRemoteProfile()` now returns `{ profile, error }` and logs/propagates errors to `appState.lastSyncError`.
  - `src/routes/auth/callback/+page.svelte`: Shows a retryable error instead of prompting for name/onboarding when `!appState.profile && appState.lastSyncError`.
  - `src/lib/auth/auth.svelte.ts`: `signOut()` performs a best-effort outbox flush before `idbClearAll()` and calls `appState.resetSessionState()`.
- **Regression tests:** Added `src/lib/auth/onboardingFlow.test.ts` verifying cloud profile persistence, logout/IDB-wipe/re-login restoration, integer rounding, upsert failure throwing, fetch error handling (no false onboarding reset), and multi-account isolation.

## Supabase `profiles` Permission Denied Fix (`0014_profiles_and_table_grants.sql`)
- **Live Reproduction & Root Cause:**
  - Tested directly against hosted Supabase (`https://vuioujqxmwdhragprimr.supabase.co`) with an authenticated `supabase.auth.signUp()` session (`d847e337-d9e4-4981-912a-96a14b3fa59c`, then cleaned up via `delete_my_account`).
  - Both `SELECT` and `UPSERT` on `public.profiles` failed with PostgreSQL error `42501`: `permission denied for table profiles` (hint: `Grant the required privileges to the current role with: GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;`).
  - Migrations `0001`–`0013` enabled RLS and defined `auth.uid() = user_id` policies, but never issued explicit `GRANT` statements to the `authenticated` role.
- **Migration Fix (`supabase/migrations/0014_profiles_and_table_grants.sql`):**
  - Revokes all privileges on `public.profiles` from `anon, public` and grants `SELECT, INSERT, UPDATE` to `authenticated`.
  - Scopes `profiles` RLS policies (`select`, `insert`, `update`) explicitly `TO authenticated` with `auth.uid() = user_id`.
  - Grants `SELECT` on reference tables and `SELECT, INSERT, UPDATE, DELETE` on all user-owned tables to `authenticated` (with RLS remaining enabled on all tables).
- **Action Required (Blocked on DB credentials):** Run `npx supabase db push --remote` (or execute `supabase/migrations/0014_profiles_and_table_grants.sql` in the Supabase SQL Editor for project `vuioujqxmwdhragprimr`), then re-verify live `profiles` read/write and User A vs User B isolation.
- **Live Verification Results (Hosted Project `vuioujqxmwdhragprimr`, after `0014` applied):**
  - **Anon `SELECT` on `profiles`:** Denied (`42501 permission denied for table profiles`).
  - **Authenticated `SELECT` on `profiles` (initial):** `data: null, error: null` (no permission error).
  - **Authenticated `INSERT` (upsert) on `profiles`:** Succeeded (`onboarding_completed: true`, `display_name: 'Alice Test'`, `error: null`).
  - **Authenticated `UPDATE` on own `profiles` row:** Succeeded (`display_name: 'Alice Updated'`, `error: null`).
  - **Cross-user isolation (User A → User B):**
    - `SELECT`: `0` rows returned (`error: null`).
    - `INSERT` with User B's `user_id`: Denied (`42501 new row violates row-level security policy for table "profiles"`).
    - `UPDATE` on User B's `user_id`: `0` rows affected (`error: null`).
  - **Logout & Re-login persistence (User A):** `signOut()` → `signInWithPassword()` → `SELECT profiles` restored `display_name: 'Alice Updated'`, `onboarding_completed: true`, `target_kcal: 2100`.
  - **Other table grants (`0014`):** `plans`, `entitlements`, `muscle_groups`, `foods`, `weight_logs`, `food_logs`, `custom_foods`, `saved_meals`, `weekly_checkins`, `workouts`, `workout_routines`, `cardio_logs`, `step_logs`, `training_blocks`, `weekly_plans` all returned `OK`.
  - Temporary verification accounts cleaned up via `delete_my_account()`.

## Public Homepage SEO Routing Fix
- **Root cause:** `resolveRouteGuard()` (`src/lib/auth/security.ts`) redirected unauthenticated visitors on `/` to `/auth`, which triggered `+layout.svelte` to rewrite `<meta name="robots">` to `noindex, nofollow` during JS rendering.
- **Changes:**
  - `src/lib/auth/security.ts`: Allowed `/` for unauthenticated visitors (`redirectTo: null`), while keeping `/dashboard` and all private routes protected (`/auth?next=...`) and preserving authenticated onboarding/dashboard routing.
  - `src/routes/+page.svelte`: Added a public TrackFuel landing page for signed-out visitors (with CTAs to `/auth`, `/onboarding`, `/download`, `/legal`, and no private data loading), while preserving the full dashboard for authenticated users.
  - `src/lib/auth/auth.test.ts`: Updated route-guard tests to verify `/` is public when signed out and `/dashboard` + all private routes remain protected.

## TrackFuel — Advanced Analytics
- **Implemented Features:**
  - **Dedicated Analytics Tab (`src/routes/analytics/+page.svelte`, `src/components/BottomNav.svelte`, `src/lib/auth/security.ts`):** Added a top-level Analytics tab with **Weekly Analytics** (live in-progress week, early living reports upon completing the final scheduled workout, finalized weekly reports after week end, and historical week browsing) and **Global Analytics** (Month / 30d, Year / 1y, 3 Years, All Time, Custom date range, and equivalent-period comparisons).
  - **Shared Calculation Engine (`src/lib/analytics/`):**
    - `volume.ts`: Explicit Direct (`+1.0` primary) vs Effective (`+1.0` primary + `0.5` fractional indirect per secondary muscle) set calculation, warm-up exclusion, partial-rep isolation (tracked separately, never inflated into full reps or full sets), and regional attribution only when `exercise.region_emphasis` is valid for `primary_muscle`.
    - `intensity.ts`: Combined RIR (primary), relative load (`% e1RM`), and rep-range analysis (`1–5`, `6–10`, `11–15`, `16+`), classifying technical failure (`set_type === 'failure'` or `RIR 0`), close to technical failure (`RIR 1–2`), hard sets (`RIR <= 3`, drop/failure, or `>= 70% e1RM`), and lower effort (`RIR 4+`).
    - `engine.ts`: Memoized `computeCachedAnalyticsSnapshot()` consuming existing `WeeklyTargets` and `SpecializationPlan` targets, equivalent-period deltas (absolute and `%`, `null` when baseline unavailable), normalized 8-axis muscle radar data (`%` of target), consistency/adherence/missed-session tracking, and Workout History deep links (`/workout/history`, `/training`).
    - `reports.ts` & `src/lib/state/analytics.svelte.ts`: One report lifecycle per `(user_id, week_start)` (`early` living updates as new workouts are logged without duplicate notifications; `finalized` on week end with a single finalized notification), in-app notification center, and optional local/push notification toggle via `getPlatform().notifications`.
    - `export.ts`: CSV export (separating `direct_sets`, `indirect_sets`, and `effective_sets`, omitting unavailable baselines) and printable PDF HTML report with embedded SVG bar chart.
  - **Chart Suite (`src/components/charts/`):** Added lazy-loaded `RadarChart.svelte` (mandatory normalized spider chart), `StackedBarChart.svelte`, `AnalyticsLineAreaChart.svelte`, `IntensityScatterChart.svelte`, `TrainingHeatmap.svelte`, and `DistributionChart.svelte`.
  - **Shared Filters & Customization:** Filter drawer for Muscle Group, Exercise, Date Range, Routine, and Specialization Block with active filter chips and Reset; per-user card visibility/ordering customization with Restore Default.
- **Database Migration (`supabase/migrations/0015_analytics_reports.sql`):**
  - Added `weekly_analytics_reports` and `analytics_preferences` tables with strict RLS (`auth.uid() = user_id` `TO authenticated`), `REVOKE ALL FROM anon, public`, and `GRANT SELECT, INSERT, UPDATE, DELETE TO authenticated`.
- **Known Limitations / Notes:**
  - `supabase/migrations/0015_analytics_reports.sql` must be applied to the hosted Supabase project (`npx supabase db push --remote` or SQL Editor) for cloud report/preference sync; until applied, `analyticsState` falls back gracefully to per-user IndexedDB (`meta`).
  - `pnpm lint` (`biome check .`) reports pre-existing formatting/style diagnostics in untouched repository files; all newly created Analytics files pass `biome check` cleanly.
- **Analytics Visual Polish Pass:**
  - Upgraded `src/routes/analytics/+page.svelte` with stronger header hierarchy (`Performance Lab / Analytics`), a Weekly Report Identity Banner (distinguishing Finalized, Early Living, and In-Progress weeks with adherence & PR summary), a balanced 2×2 Training Output KPI grid with restrained semantic top borders (`emerald`, `sky`, `amber`, `purple`), and smooth `slide` transitions on expandable muscle regional breakdowns.
  - Upgraded `src/components/charts/RadarChart.svelte` with concentric `50% / 100% / 150%` ring labels, interactive spoke highlights, emerald current profile vs sky dashed previous period comparison, and a richer tap/keyboard readout pill.
  - Updated `src/components/charts/StackedBarChart.svelte` with sky (`Direct 1.0×`) + emerald (`Indirect 0.5×`) bars for clear visual separation.
- **Complete Anatomical Regional Taxonomy (`src/lib/exercises/types.ts`, `src/lib/analytics/volume.ts`, `src/lib/analytics/analytics.test.ts`):**
  - Expanded `MUSCLE_GROUPS` regional taxonomy across all 14 muscle groups (Chest, Back + Traps + Teres Major, Shoulders, Biceps, Triceps, Forearms including pronators/supinators, Quads, Hamstrings, Glutes, Calves, Abs/Core, Adductors, Abductors, Neck).
  - Audited `generatedCatalog.json` + `CURATED_SPECIALIZATION_LIBRARY` and added `resolveExerciseRegion()` so curated anatomical mappings (e.g., `long_head`, `brachialis`, `long_head_triceps`, `soleus`, `pronators`, `upper_traps`, `front_delt`) resolve cleanly without fabricating regions for `general` or unmapped exercises.

  - `src/routes/+layout.svelte`: Expanded `<main>` container to `max-w-7xl px-4 sm:px-6 lg:px-8` exclusively for `/analytics` while keeping all other routes at `max-w-lg`.
  - `src/routes/analytics/+page.svelte`: Implemented a responsive `1` (mobile) / `2` (`md:` tablet) / `12`-column (`xl:` desktop/ultrawide) grid layout (`cardSpanClass`).
  - Replaced permanently expanded regional lists in `Muscle Distribution` with interactive set-count pills (`{directSets}d / {effectiveSets}e`) that open an unclipped desktop hover preview (`fixed` portal) and a mobile-friendly / keyboard-accessible (`Escape` to close) Regional Attribution modal showing supported regions, set counts, proportions (`%`), and explicit `Unassigned / general` counts when regional targeting data is absent.
- **Completed Missing Subdivisions & Ultrawide Polish:**
  - `src/lib/analytics/volume.ts`: Audited bulk-defaulted catalog `region_emphasis` tags and added deterministic anatomical name-pattern resolution in `resolveExerciseRegion()` for Shoulders (`front_delt`, `side_delt`, `rear_delt`), Biceps (`long_head`, `short_head`, `brachialis`), Triceps (`long_head_triceps`, `lateral_head`, `medial_head`), and Glutes (`glute_max`, `glute_med`, `glute_min`), while leaving ambiguous/general exercises unassigned.
  - `src/routes/+layout.svelte` & `src/routes/analytics/+page.svelte`: Expanded `/analytics` container to `max-w-[1520px]` for ultrawide monitors and updated the Regional Attribution dialog (`getSupportedRegionsForMuscle`) to dynamically display all supported subdivisions (with set counts, percentages, and separate `Unassigned / general` volume).
- **Exact Analytics Regional Groupings & Behind-the-Back Cable Curl:**
  - `src/lib/analytics/volume.ts`: Set `ANALYTICS_REGIONS_BY_MUSCLE` to the exact requested groupings (Back: `upper_back`, `lats`, `lower_back`, `traps` (`Overall Traps`); Shoulders: `front_delt`, `side_delt`, `rear_delt`; Biceps: `long_head`, `short_head`, `brachialis`; Triceps: `long_head_triceps`, `lateral_medial_head` (`Lateral & Medial Heads`); Glutes: `overall_glutes`; Quads: `overall_quads`; Hamstrings: `overall_hamstrings`; Calves: `overall_calves`; Neck: `overall_neck`; preserving Chest, Forearms, Abs/Core, Adductors, Abductors).
  - Updated `behind-the-back-curl-cable` in `src/lib/exercises/generatedCatalog.json` (`region_emphasis: "long_head"`) and `resolveExerciseRegion()` so behind-the-back/Bayesian cable curls attribute to `biceps` (`long_head`).
  - Single-overall-region muscles (`glutes`, `quads`, `hamstrings`, `calves`, `neck`) also attribute indirect (`0.5×`) effective sets cleanly without fabrication.
- **Evidence-Based Weighted Regional Attribution (`src/lib/analytics/volume.ts`, `src/lib/analytics/analytics.test.ts`):**
  - Replaced winner-take-all single-head assignment with `resolveExerciseRegionalWeights()` (weights summing to `1.0` across co-active heads based on joint position, grip, muscle length, `mechanic`, `variant`, `cues`/`instructions`, and `CURATED_SPECIALIZATION_LIBRARY`).
  - Co-active subdivisions receive non-zero weighted contributions (e.g., incline press: `0.65` upper / `0.30` mid / `0.05` lower; behind-the-back cable curl: `0.60` long head / `0.30` short head / `0.10` brachialis; overhead triceps extension: `0.65` long head / `0.35` lateral+medial), while uncertain exercises distribute across active heads without inventing precision.
  - Direct and effective muscle set totals remain strictly separate from regional emphasis weights.

## Workout History System Upgrade
- **Filtering & Browsing (`src/lib/lifting/history.ts`, `src/routes/workout/history/+page.svelte`):**
  - Added `routineId` filtering, exact `exerciseId` filtering, `fromDate`/`toDate` range filtering, and `partialRepsCount` tracking on `HistoryCardData`.
  - Added a **Sessions | Exercise History** switcher on `/workout/history`, reusing `summarizeExerciseSessions` and `ExerciseProgressChart.svelte` to show exercise-level strength (`Est. 1RM`, explicitly distinguished from hypertrophy) and volume progression with previous-session deltas and partial-rep display.
- **Session Details & Previous-Session Comparisons (`src/routes/workout/history/[id]/+page.svelte`):**
  - Added `buildExerciseSessionComparison()` to show previous best set (with partial reps), e1RM delta, and session summary stats (working sets, volume, full reps + `+Np` partials, routine badge).
  - Upgraded set rows to show color-coded set-type badges (`W`, `D`, `F`, `#`), RIR/RPE, and dedicated partial-rep badges (`+Np (type)`).
- **Tests (`src/lib/lifting/history.test.ts`):** Added assertions for routine, exact exerciseId, date-range filtering, `partialRepsCount`, and `buildExerciseSessionComparison()`.

## Monthly Body Measurements
- **Database & Sync (`supabase/migrations/0016_body_measurements.sql`, `src/lib/db/types.ts`, `src/lib/db/idb.ts`, `src/lib/db/sync.ts`, `src/lib/state/app.svelte.ts`):**
  - Added `public.body_measurements` with `unique (user_id, month_key)`, `recorded_date`, nullable metric columns (`chest_cm`, `waist_cm`, `shoulders_cm`, `left_arm_cm`, `right_arm_cm`, `left_thigh_cm`, `right_thigh_cm`, `left_calf_cm`, `right_calf_cm`), `authenticated` table grants, and `auth.uid() = user_id` RLS policies.
  - Bumped IndexedDB `DB_VERSION` to `3` with `body_measurements` store and added `body_measurements` to LWW outbox sync + `appState.saveBodyMeasurement()`.
- **Pure Logic & Unit Conversions (`src/lib/measurements/measurements.ts`, `src/lib/units/convert.ts`):**
  - Implemented `buildMeasurementRecord()` (enforces one entry per `(user_id, month_key)` by reusing existing `id` on edit, allows partial entries, requires at least one positive measurement), `getUserMeasurements()` (per-user isolation), `findPreviousMonthEntry()` (immediately preceding recorded month), and `computeMeasurementComparison()` (previous value, current value, absolute difference, percentage change, and increase/decrease direction without inventing comparisons when no previous entry exists).
- **UI (`src/routes/settings/+page.svelte`, `src/routes/settings/measurements/+page.svelte`):**
  - Added a **Body Measurements →** button on Profile (`/settings`) linking to `/settings/measurements` (no new navigation tab).
  - Built month navigation, recording date input, grouped 9-site form (`cm`/`in` based on `appState.units`), month-to-month comparison list, and recorded months history.
- **Verification:** `pnpm check` (0 errors, 1 pre-existing warning in `PickerSheet.svelte`), `pnpm test` (24 test files, 118 tests passed, including 6 in `src/lib/measurements/measurements.test.ts`), `pnpm build` (PASS, `@sveltejs/adapter-static`).
