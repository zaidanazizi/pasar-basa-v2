# R12.2.1 — AR Vegetable Asset Expansion (Refined)

## Scope and marker decision

R12.2.1 prepares and integrates four new vegetable 3D assets into Pasar Basa 2.0 on branch `r12.1-multi-seller-foundation` without modifying `main` (`811a32c`), without altering the compiled MindAR target set (`targets.mind`), and without adding runtime dependencies.

Because MindAR tracking binds each live `vocabulary` entry 1:1 to a target index in `public/assets/ar/targets.mind` (index `0` Lombok/cabai, `1` Tomat, `2` Gedhang/pisang) and the four new vegetables do not yet have compiled marker artwork or pronunciation audio, R12.2.1 follows the approved **asset-ready, no marker change** approach:

- The live three-marker AR scanning session, vocabulary challenge, and multi-seller VR mission remain unchanged.
- The four new vegetable models are shipped in `public/assets/ar/` and registered in a typed `markerPendingVocabulary` catalog in [vocabulary.ts](../../../src/features/ar/vocabulary.ts) with their Javanese and Indonesian labels, GLB filename (`model`), and real-world span metadata (`span` in meters, for uniform scaling only).
- A dev-only inspection harness at `/playground/ar-models/` ([ArModels.tsx](../../../src/playground/ar-models/ArModels.tsx), excluded from production `dist/`) loads all seven AR GLBs through the same `GLTFLoader` + `DRACOLoader` configuration, lighting, and marker fitting logic as [session.ts](../../../src/features/ar/session.ts).

## Vocabulary pairs

| ID | Javanese | Indonesian | Status | Runtime GLB |
| --- | --- | --- | --- | --- |
| `cabai` | Lombok | Cabai | Active marker (index 0) | `public/assets/ar/cabai.glb` |
| `tomat` | Tomat | Tomat | Active marker (index 1) | `public/assets/ar/tomat.glb` |
| `pisang` | Gedhang | Pisang | Active marker (index 2) | `public/assets/ar/pisang.glb` |
| `bawang-merah` | Brambang | Bawang merah | Marker pending | `public/assets/ar/bawang-merah.glb` |
| `bawang-putih` | Bawang | Bawang putih | Marker pending | `public/assets/ar/bawang-putih.glb` |
| `kentang` | Kenthang | Kentang | Marker pending | `public/assets/ar/kentang.glb` |
| `bayam` | Bayem | Bayam | Marker pending | `public/assets/ar/parsley-bunch.glb` |

No new Javanese sentences were introduced.

## Asset optimization results

Original downloads remain untouched under the gitignored `assets-source/r12.2.1-ar-vegetables/` directory.

| Asset | Original size | Final size | Original tris | Final tris | Bounds (X × Y × Z) | Textures | Extensions | Notes |
| --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| `bawang-merah.glb` | 1,562,744 B (1,526.1 KB) | **147,968 B (144.5 KB)** | 19,878 (1 bulb) | **8,440** (5 × 1,688) | 0.165 × 0.097 × 0.119 m | 3 × 1024×1024 JPEG | `KHR_draco_mesh_compression` | Derivative of Mint *Brown Shallot* (CC0): simplified bulb, shifted to papery red-purple *bawang merah* skin with matte roughness, instanced into 5-bulb cluster, Draco-compressed (−90.5% size). |
| `bawang-putih.glb` | 340,980 B (333.0 KB) | 340,980 B (333.0 KB) | 9,621 | 9,621 | 0.128 × 0.080 × 0.064 m | 2 × 512×512 JPEG | None | Vinish.dev *Garlic* (CC BY 4.0); kept unmodified. |
| `kentang.glb` | 133,948 B (130.8 KB) | 133,948 B (130.8 KB) | 2,040 | 2,040 | 0.204 × 0.063 × 0.169 m | 2 × 512×512 JPEG | None | Vinish.dev *Potatoes* (CC BY 4.0); kept unmodified. |
| `parsley-bunch.glb` | 3,270,448 B (3,193.8 KB) | **221,844 B (216.6 KB)** | 19,850 | **9,474** | 1.384 × 1.872 × 1.323 (scaled to 0.25 m span) | 3 × 512×512 JPEG (from 2048×2048) | `KHR_draco_mesh_compression` | Mint *Fresh Parsley Bunch* (CC0), selected as visual stand-in for Bayem: welded, simplified (`--ratio 0.45 --error 0.006`), resized to 512×512, Draco-compressed (−93.2% size, −52.3% triangles). |

Existing assets verified in the same runtime harness (unmodified):

- `cabai.glb`: 1,419,864 B · 2,286 triangles · 1024×1024 textures
- `tomat.glb`: 1,923,032 B · 24,064 triangles · 768×768 / 384×384 textures
- `pisang.glb`: 1,877,080 B · 734,442 triangles · 1024×1024 textures (Draco)

## Licensing and attribution

Full source, SHA-256 hashes, license verification details, and modifications are documented in [ASSET-LICENSES.md](ASSET-LICENSES.md), and runtime credits are updated in [public/assets/ar/ATTRIBUTION.txt](../../../public/assets/ar/ATTRIBUTION.txt).

- **Vinish.dev assets (`bawang-putih`, `kentang`)**: CC BY 4.0 verified on both the source page and inside each GLB's `asset.copyright` and `asset.extras`.
- **Mint assets (`bawang-merah` from *Brown Shallot*, `parsley-bunch` from *Fresh Parsley Bunch*)**: CC0 1.0 Universal verified from the archived Mint source page HTML; the GLB binaries themselves carry no embedded license field.

## Visual quality notes

- **Brambang (`bawang-merah.glb`)**: 5-bulb Indonesian-style shallot cluster with papery red-purple skin, preserved pale dry neck tips, and matte roughness. Replaces the earlier single large western red onion.
- **Bawang (`bawang-putih.glb`)**: Unchanged. Whole white garlic bulb plus two loose cloves.
- **Kenthang (`kentang.glb`)**: Unchanged. Three whole brown potatoes with eyes plus one cut half.
- **Bayem (`parsley-bunch.glb`)**: Tied leafy green bunch with visible pale green stems, twine wrap, and natural matte green leaves. Replaces the earlier glossy stacked spinach leaves. **Botanical accuracy note:** the selected asset is Mint's *Fresh Parsley Bunch* (parsley, not botanically accurate spinach / *bayam*) chosen as a tied-bunch leafy vegetable stand-in for market consistency.
- **Relative scale**: The four models span `13 cm` (Brambang 5-bulb cluster), `13 cm` (Bawang bulb + cloves), `20 cm` (Kenthang group), and `25 cm` (Bayem tied bunch) with clean spacing and coherent semi-realistic matte materials.

## Validation results

| Check | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` | Pass | Zero TypeScript errors. |
| `npm run build` | Pass | Production bundle built cleanly (`dist/assets/ar/` ships `bawang-merah.glb`, `bawang-putih.glb`, `kentang.glb`, and `parsley-bunch.glb`; old `bayam.glb` removed; dev-only `/playground/ar-models/` excluded). |
| `node scripts/check-polish.cjs` | Pass | Welcome loop, focus, reduced motion, and fallback checks passed against production preview. |
| `node scripts/capture-ar-models.cjs docs/reviews/r12.2.1` | Pass | All 7 GLBs loaded (`ok: true`), rendered cleanly at 1280×900 and 390×844 (`overflow390: false`), and exported [model-report.json](model-report.json). |

## Captures

- Complete vocabulary render harness (desktop 1280px): [vocabulary-all-1280.png](vocabulary-all-1280.png)
- Complete vocabulary render harness (mobile 390px): [vocabulary-all-390.png](vocabulary-all-390.png)
- Relative scale comparison of the four new models: [relative-scale.png](relative-scale.png)
- Brambang (`bawang-merah.glb`): [bawang-merah.png](bawang-merah.png)
- Bawang (`bawang-putih.glb`): [bawang-putih.png](bawang-putih.png)
- Kenthang (`kentang.glb`): [kentang.png](kentang.png)
- Bayem (`parsley-bunch.glb`): [bayam.png](bayam.png)
- Prior simulated-camera AR regression capture: [simulated-ar-discovery.png](simulated-ar-discovery.png)

## Open items for future milestones

- **Botanical replacement for Bayem (optional):** `parsley-bunch.glb` is a parsley bunch used as a visual stand-in for Bayem (*bayam*), not botanically accurate spinach. Replace if a dedicated open-licensed Indonesian *bayam* / spinach bunch becomes available.
- **AR marker cards & `targets.mind` recompilation:** Generating four new marker cards, recompiling `targets.mind`, and recording Javanese pronunciation MP3s before promoting `markerPendingVocabulary` into active MindAR scanning.
- **Mint binary metadata:** CC0 1.0 status for both Mint source models is verified via archived Mint webpage HTML rather than embedded GLB JSON metadata.
