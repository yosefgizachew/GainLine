# Global Food Data Coverage (`/docs/FOOD_DATA.md`)

## 1. Global Base Databases
- **USDA FoodData Central** (Foundation, SR Legacy, FNDDS; Public Domain / CC0): bundled as a compact offline index (`static/data/usda-foods-compact.json`) for fast local search of whole foods, meats, grains, dairy, and common staples.
- **Open Food Facts** (ODbL 1.0): live barcode lookup and country-scoped text search (`cc=<country_code>`) for packaged products worldwide.

## 2. Optional Cuisine Packs
Regional home-cooked dishes (such as the **Ethiopian & Eritrean** pack) are organized as optional **Cuisine Packs** under `/lib/foodPresets/packs.ts`. All packs start **off** by default and can be enabled in **Settings → Food · Cuisine Packs** or during onboarding.

## 3. Known Regional Coverage Gaps
- Packaged-food coverage in Open Food Facts varies by country (strongest in Western Europe and North America; sparser in parts of Africa, South Asia, and Latin America).
- Traditional home-cooked dishes outside enabled cuisine packs may be absent from USDA/OFF; users can always log them via **Add missing food** or **Photo prompt** and save them as custom foods.

## 4. Adding National Food Composition Databases Later
National food tables (e.g., UK McCance & Widdowson, Indian IFCT, German BLS, Japanese MEXT, FAO/INFOODS regional tables) can be integrated as additional packs or compact indices in the future **after verifying each dataset's license and attribution requirements**.
