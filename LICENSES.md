# TrackFuel Third-Party & Media Licenses

## Exercise Metadata
- **Free Exercise DB** (`github.com/yuhonas/free-exercise-db`)
  - **License:** The Unlicense (Public Domain)
  - **Commercial use:** Allowed for JSON metadata.
  - **Images:** Upstream images in `free-exercise-db` carry separate upstream copyright considerations; `commercial_ok` remains `false` until individually verified or replaced with in-house assets.

## Animated Exercise Media Provider (Optional / Self-Hosted)
- **ExerciseDB V1** (`oss.exercisedb.dev/api/v1`)
  - **License / Terms:** AscendAPI / ExerciseDB V1 Free Tier — allowed for personal, educational, and non-commercial prototypes with attribution (`"Exercise media via ExerciseDB"`). Commercial / monetized production use requires a paid AscendAPI commercial license.
  - **Status in TrackFuel:** `commercial_ok = false` by default. `pnpm media:audit` flags all `commercial_ok = false` or missing media and exits non-zero under `--production`. Personal use is never blocked.

## Original In-House Assets
- **MuscleMap SVG (`src/components/MuscleMap.svelte`)**: Original front/back vector anatomy diagram authored for TrackFuel.
- **Instructions, Cues, Common Mistakes, Aliases**: Original text authored for TrackFuel.
