# TrackFuel — Phase Report (Phases 1–7, excluding Phase 8)

## Build & Test Status
- **`pnpm test` (Vitest 5.1.2):** **38 / 38 passed** across 7 test files (`358 ms`)
  - `src/lib/adaptive/expenditure.test.ts` (11)
  - `src/lib/photoPrompt/photoPrompt.test.ts` (6)
  - `src/lib/foodPresets/presets.test.ts` (3)
  - `src/lib/lifting/lifting.test.ts` (8, including 2,000-set PR perf test < 25ms)
  - `src/lib/cardio/cardio.test.ts` (1)
  - `src/lib/importers/importers.test.ts` (4)
  - `src/lib/training/training.test.ts` (5)
- **`pnpm check` (`svelte-check` + TS 7.1.2):** **0 errors, 0 warnings**
- **`pnpm build` (Vite 8.4.4 + `adapter-static` + `@vite-pwa/sveltekit`):** **PASS** (14 prerendered routes + `/exercises/[slug]` SPA fallback, 109 PWA precache entries)
- **`pnpm media:audit`:** **PASS (personal mode)** — 113 curated exercises audited (`0` verified `commercial_ok=true`, `113` using `MuscleMap` fallback; `--production` exits 1 until commercial media is added).

## Bundle & Chunk Sizes (Gzipped)
- **Initial JS (entry + layout + Today):** **154.88 KB gz** *(before polish/CSV split: 140.53 KB gz; delta +14.35 KB gz; 0 KB external UI-library weight)*
- **Initial CSS:** **6.97 KB gz** *(before: 6.43 KB gz)*
- **Lazy Chart Chunks (LayerChart v2):**
  - `Chart.svelte`: **125.98 KB gz**
  - `BarSeriesChart.svelte`: **115.29 KB gz**
  - `ExerciseProgressChart.svelte`: **125.97 KB gz**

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
