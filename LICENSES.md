# GainLine Third-Party & Media Licenses

## Exercise Metadata & Images
- **Free Exercise DB** (`github.com/yuhonas/free-exercise-db`)
  - **Metadata License:** The Unlicense (Public Domain) — commercial and non-commercial use allowed.
  - **Images:** Self-hosted WebP frames in `static/media/exercises/` (covering 875 / 915 catalog exercises, 95.6%; remaining 40 fall back to `MuscleMap`). Because upstream image provenance is not fully documented, `commercial_ok = false` is set for all imported images; `pnpm media:audit --production` fails until commercial-verified assets are supplied. Personal use is never blocked.

## Nutrition & Food Databases
- **USDA FoodData Central** (`fdc.nal.usda.gov`) — SR Legacy, Survey Foods (FNDDS), and Foundation Foods.
  - **License:** Public Domain (CC0 / U.S. Government Work). Commercial and non-commercial use allowed.
- **Open Food Facts** (`world.openfoodfacts.org`) — Live barcode lookup and packaged food search.
  - **License:** Open Database License (ODbL v1.0). Attribution: *"Food data from Open Food Facts, available under ODbL."*

## Original In-House Assets
- **MuscleMap SVG (`src/components/MuscleMap.svelte`)**: Original front/back vector anatomy diagram authored for TrackFuel.
- **Ethiopian / Eritrean Food Presets (`src/lib/foodPresets/ethiopian.ts`)**: Original curated dataset referencing USDA FDC / Open Food Facts where available and marked `estimate` for traditional prepared dishes.
- **Adaptive Training Engine (`src/lib/training/`)**: Original algorithm built on publicly described hypertrophy dose-response principles (e.g., Schoenfeld et al. weekly set dose-response meta-analyses and public MV/MEV/MAV/MRV training-volume frameworks). Landmarks are starting points, not medical advice.
