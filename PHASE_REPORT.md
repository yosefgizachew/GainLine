# TrackFuel — Phase Report (Phases 1–7, excluding Phase 8)

## Build & Test Status (after `fix-pass-1`)
- **`pnpm test` (Vitest 5.1.2):** **40 / 40 passed** across **11 test files** (`656 ms`)
  - `src/lib/adaptive/expenditure.test.ts` (11)
  - `src/lib/photoPrompt/photoPrompt.test.ts` (6)
  - `src/lib/foodPresets/presets.test.ts` (3)
  - `src/lib/foods/search.test.ts` (2)
  - `src/lib/lifting/lifting.test.ts` (8, including 2,000-set PR perf test < 25ms)
  - `src/lib/cardio/cardio.test.ts` (1)
  - `src/lib/importers/food/food.test.ts` (1)
  - `src/lib/importers/workouts/workouts.test.ts` (1)
  - `src/lib/importers/cardio/cardio.test.ts` (1)
  - `src/lib/importers/weight/weight.test.ts` (1)
  - `src/lib/training/training.test.ts` (5)
- **`pnpm check` (`svelte-check` + TS 7.1.2):** **0 errors** (1 a11y warning in `PickerSheet.svelte`)
- **`pnpm build` (Vite 8.4.4 + `adapter-static` + `@vite-pwa/sveltekit`):** **PASS** (14 prerendered routes + `/exercises/[slug]` SPA fallback, 118 PWA precache entries / 2,931.45 KiB; `media/exercises/**` and `data/**` served via `runtimeCaching`)
- **`pnpm media:audit`:** **PASS (personal mode)** — 889 exercises audited (`0` verified `commercial_ok=true`, `875` with Free Exercise DB WebP frames, `14` using `MuscleMap` fallback; `--production` exits 1 until commercial media is verified).

## Fix + Feature Pass (`fix-pass-1`) Summary
1. **Free Exercise DB Media (`pnpm seed:exercises`):** Imported **889 exercises** (**875** with **1,746** self-hosted WebP frames in `static/media/exercises/`, **14** using `MuscleMap` fallback; `55 MB` local media storage). Alternating 0.8s crossfade loop, pause/play, fullscreen stepper, `approximate_demo` badge, and `LICENSES.md` / `MISSING_MEDIA.md` updated.
2. **Numeric Inputs & Reorder:** Removed native spinners and mouse-wheel value changes globally; `NumberStepper` uses `type="text"` + `inputmode="decimal"|"numeric"`, select-all on focus, and comma-to-decimal normalization; kept exercise up/down arrows + added drag-to-reorder handle.
3. **Workout Logger:** Added multi-add exercise sheet (muscle chips, gear filter, order badges, sticky "Add N exercises"), empty/unfinished workout guard sheet, crash-safe IDB active workout resume, inline timestamp-based rest timer under completed sets (`-15s`/`+15s`/Skip + sticky mini-timer), and delete saved workouts with confirm + Undo + bulk delete.
4. **Barcode Scanner:** Lazy-loaded `BarcodeScannerSheet` (`BarcodeDetector` native + `barcode-detector` zxing-wasm fallback) with Open Food Facts lookup, IDB cache, torch toggle, and manual entry.
5. **Large Food Library (`pnpm seed:foods`):** Seeded **13,446** USDA FoodData Central foods (`usda_foundation`: 423, `usda_sr_legacy`: 7,697, `usda_survey`: 5,326) into `static/data/usda-foods-compact.json` (`1.9 MB`) + `supabase/migrations/0004_phase5_foods.sql` (`tsvector` + `pg_trgm` + `search_foods` RPC), expanded Ethiopian/Eritrean presets to **115**, and wired ranked debounced search (`favorite` → `custom` → `ethiopian` → `usda` → `openfoodfacts`) into `QuickLogSheet` and `/foods`.
6. **UI Stability & Attributions:** Added `+error.svelte`, offline banner, double-submit guards, and **About & Data Attributions** in `/settings` (USDA Public Domain, Open Food Facts ODbL 1.0, Free Exercise DB Unlicense).

## Bundle & Chunk Sizes (Gzipped)
- **Initial JS (entry + layout + `/` preloads):** **74.30 KB gz** (`205.52 KB` raw across 23 chunks)
- **Lazy `BarcodeScannerSheet` chunk:** **2.88 KB gz** (`7.39 KB` raw) + `barcode-detector` fallback chunk: **14.96 KB gz**
- **Lazy `generatedCatalog` chunk (`/lift`, `/exercises`):** **225.19 KB gz** (`1,781.13 KB` raw)
- **Lazy Chart chunks (`Chart`, `BarSeriesChart`, `ExerciseProgressChart`):** ~**115–126 KB gz** (previously measured; `Chart` wrapper chunk `9.66 KB gz` + LayerChart vendor)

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
