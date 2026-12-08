# R12.2.1 AR Vegetable Asset Licenses and Provenance

This record covers the four AR vegetable models prepared and refined in R12.2.1 alongside the runtime attribution file at [ATTRIBUTION.txt](../../../public/assets/ar/ATTRIBUTION.txt). Original downloads and fetched source pages stay separate in the ignored local archive under `assets-source/r12.2.1-ar-vegetables/original/` and `assets-source/r12.2.1-ar-vegetables/refinement-original/`.

## Asset provenance table

| Vocabulary | Source page & direct download | Author | License & verification | Original file (bytes / SHA-256) | Runtime file (bytes) | Modifications |
| --- | --- | --- | --- | --- | --- | --- |
| **Brambang** (Bawang merah) | [Mint Brown Shallot](https://mint.gg/free-3d-models/brown-shallot) · `https://mint.gg/free-3d-models/download/brown-shallot` | Mint (no individual creator listed; published as CC0) | **CC0 1.0 Universal** ([dedication](https://creativecommons.org/publicdomain/zero/1.0/)). Verified on the archived Mint source page HTML (`brown-shallot.html`). **Note:** the GLB binary itself carries only `generator: pygltflib@v1.16.5` with no embedded `copyright` or `extras`. | `brown-shallot.glb` (1,562,744 B · `AF0C7F11CAB5991AAB6E89A24F13133EFDFF09875052F64E38DBC75CFC034491`) | `public/assets/ar/bawang-merah.glb` (147,968 B) | Welded, simplified to 1,688 tris/bulb (`--ratio 0.085 --error 0.004`), resized textures to 1024×1024, shifted warm copper skin hue to papery Indonesian red-purple (preserving pale dry tips), raised ORM roughness to matte papery range, instanced into a 5-bulb cluster (8,440 rendered triangles) scaled to ~0.13 m, and Draco-compressed. |
| **Bawang** (Bawang putih) | [Vinish.dev Vegetables](https://vinish.dev/free-3d-models/vegetables) · `https://vinish-models.pages.dev/vegetables/garlic.glb` | `vinish.dev` | **CC BY 4.0** ([license](https://creativecommons.org/licenses/by/4.0/)). Verified on both the source page and embedded GLB `asset.copyright` / `asset.extras`. | `garlic.glb` (340,980 B · `A4618C26532D70A06FAA6D6B7287F89A6CB5377051A33FDB39FCA6A96B8E1D04`) | `public/assets/ar/bawang-putih.glb` (340,980 B) | None (byte-for-byte copy; already 333 KB, 9,621 triangles, 512×512 JPEG textures). |
| **Kenthang** (Kentang) | [Vinish.dev Vegetables](https://vinish.dev/free-3d-models/vegetables) · `https://vinish-models.pages.dev/vegetables/potatoes.glb` | `vinish.dev` | **CC BY 4.0** ([license](https://creativecommons.org/licenses/by/4.0/)). Verified on both the source page and embedded GLB `asset.copyright` / `asset.extras`. | `potatoes.glb` (133,948 B · `0896C36CA89C157786B9DECD60DBB815D3539C56035F6AFEC52304007A7DA439`) | `public/assets/ar/kentang.glb` (133,948 B) | None (byte-for-byte copy; already 131 KB, 2,040 triangles, 512×512 JPEG textures). |
| **Bayem** (Bayam — *visual stand-in: parsley bunch*) | [Mint Fresh Parsley Bunch](https://mint.gg/free-3d-models/fresh-parsley-bunch) · `https://mint.gg/free-3d-models/download/fresh-parsley-bunch` | Mint (no individual creator listed; published as CC0) | **CC0 1.0 Universal** ([dedication](https://creativecommons.org/publicdomain/zero/1.0/)). Verified on the archived Mint source page HTML (`fresh-parsley-bunch.html`). **Note:** the GLB binary itself carries only `generator: pygltflib@v1.16.5` with no embedded `copyright` or `extras`. | `fresh-parsley-bunch.glb` (3,270,448 B · `C326F6F13EBA672FC29921A183112CE370864E0BDD38E350D8EA92EA595A6303`) | `public/assets/ar/parsley-bunch.glb` (221,844 B) | Processed with `@gltf-transform/cli@4.5.1`: `weld`, `simplify --ratio 0.45 --error 0.006` (19,850 → 9,474 triangles), `resize 512×512` (from 2048×2048 JPEG), and `draco` compression. Selected as a tied-bunch leafy green visual stand-in for Bayem; botanically parsley, not spinach. |

## Required CC BY 4.0 credit text

Retained verbatim in [public/assets/ar/ATTRIBUTION.txt](../../../public/assets/ar/ATTRIBUTION.txt):

- `"Garlic" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`
- `"Potatoes" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`

## Notes on license evidence

- The two Vinish.dev files (`bawang-putih.glb` and `kentang.glb`) include explicit `asset.copyright` and `asset.extras` (`title`, `author`, `license`, `licenseUrl`, `source`, `credit`) inside the GLB JSON chunk matching the source webpage.
- Both Mint CC0 files (`brown-shallot.glb` and `fresh-parsley-bunch.glb`) do **not** embed license metadata inside the binary. Their source webpage HTML files stating CC0 1.0 Universal are archived alongside the untouched original GLBs in `assets-source/r12.2.1-ar-vegetables/refinement-original/`.
- Earlier R12.2.1 candidates (`red-onions.glb` from Vinish.dev and `fresh-spinach-leaves.glb` from Mint) were superseded after human visual review and remain archived only under `assets-source/r12.2.1-ar-vegetables/original/`.
