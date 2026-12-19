# TrackFuel — Phase Report (Phases 1–7, excluding Phase 8)

## Build & Test Status (after `fix-workout-import`)
- **`pnpm test` (Vitest 5.1.2):** **49 / 49 passed** across **11 test files** (`600 ms`)
  - `src/lib/adaptive/expenditure.test.ts` (11)
  - `src/lib/photoPrompt/photoPrompt.test.ts` (6)
  - `src/lib/foodPresets/presets.test.ts` (3)
  - `src/lib/foods/search.test.ts` (2)
  - `src/lib/lifting/lifting.test.ts` (8, including 2,000-set PR perf test < 25ms)
  - `src/lib/cardio/cardio.test.ts` (1)
  - `src/lib/importers/food/food.test.ts` (1)
  - `src/lib/importers/workouts/workouts.test.ts` (6, including real 606-row Hevy fixture: 31 workouts, 239 blocks, 40 exercises -> **21 auto-matched / 19 custom / 0 needs review / 0 dropped rows**, plus guard-rail & deduplication tests)
  - `src/lib/importers/cardio/cardio.test.ts` (1)
  - `src/lib/importers/weight/weight.test.ts` (1)
  - `src/lib/training/training.test.ts` (9, including hard-set counting, equipment rounding, over-MRV safety, and Chest 4w/5d/2-session acceptance test)
- **`pnpm check` (`svelte-check` + TS 7.1.2):** **0 errors** (1 a11y warning in `PickerSheet.svelte`)
- **`pnpm build` (Vite 8.4.4 + `adapter-static` + `@vite-pwa/sveltekit`):** **PASS** (14 prerendered routes + `/exercises/[slug]` SPA fallback, 123 PWA precache entries / 3,043.01 KiB)
- **`pnpm media:audit`:** **PASS (personal mode)** — 889 exercises audited (`0` verified `commercial_ok=true`, `875` with Free Exercise DB WebP frames, `14` using `MuscleMap` fallback; `--production` exits 1 until commercial media is verified).

## Workout CSV Importer (`fix-workout-import`) Summary
- **Pipeline (`src/lib/importers/workouts/matcher.ts`):** `import_aliases` saved mappings → 21-entry curated Hevy seed map → O(1) normalized/stemmed canonical key index → lazy-loaded `fuzzball` (`12.82 KB gz` + `14.00 KB gz` runtime) with equipment compatibility & distinguishing-word vetoes → exact-name custom exercise fallback.
- **Hevy Real Fixture (`tests/fixtures/workouts/hevy_workout_data.csv`):** **606** set rows read, **31** workouts, **239** exercise blocks, **40** distinct exercises (**21** auto-matched, **0** needs review, **19** custom with exact `import_name`), **0** rows dropped, sorted ascending, deduplicated on re-import.
- **Manual decision:** Any of the 19 custom exercises (e.g. `Chest Press (Machine)`, `Lateral Raise (Cable)`, `Squat (Smith Machine)`) can be mapped to a library exercise in the Resolve sheet with "Save mappings" enabled for future imports.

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
