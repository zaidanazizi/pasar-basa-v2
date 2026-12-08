# R12.6 — Phase 1: Panorama Vocabulary Hotspot Visual Audit & Coordinate Mapping

**Status:** Phase 1 visual audit complete — **no hotspots added, no production code or assets modified.** Stopping here for project-owner review and approval before Phase 2 implementation.

---

## 1. Four-Scene Panorama Survey

Inspected all four original equirectangular panorama images (`4096 × 2048`, Pannellum `ignoreGPanoXMP: true`) and their current `src/features/market/scenes.ts` configurations:

| Scene ID | Scene Label | Source Image | Initial Camera View | Existing Hotspots (Unchanged) | Any of the 4 New Vegetables Visibly Present? |
| --- | --- | --- | --- | --- | --- |
| `pintu` | Pintu Masuk | `public/assets/market/pintu.jpg` | `yaw: 0, pitch: 5` | 1 route (`Ke Lorong Pasar`) | **No** — entrance arch, snack/kerupuk stall (`SUGENG`), non-produce stalls. |
| `lorong` | Lorong Pasar | `public/assets/market/lorong.jpg` | `yaw: 0, pitch: 5` | 2 routes (`Ke Kios Sayur`, `Ke Pintu Masuk`) | **No** — meat stalls (`Daging Sapi Umi Kulsum`), bakso/cilok & fried-snack stalls (`Dapoer Limboek`). |
| `kios-buah` | Kios Buah | `public/assets/market/kios-buah.jpg` | `yaw: 24, pitch: -5` | 1 route (`Ke Kios Sayur`), 1 vocab (`Gedhang`: `-21.83, 39.76`), 1 seller (`Pak Budi`: `-19.11, 15.12`) | **No** — fruit stall (bananas, papayas, mangoes/melons) and snack stalls (`Pukis`, `Kripik Tempe`, `Bu Dar`). |
| `kios-sayur` | **Kios Sayur** | `public/assets/market/kios-sayur.jpg` | `yaw: 0, pitch: 5` | 2 routes (`Ke Kios Buah`, `Ke Lorong Pasar`), 2 vocab (`Lombok`: `-23.12, -45.18`; `Tomat`: `-29.55, -28.77`), 1 seller (`Bu Sari`: `-4.58, -0.8`) | **Yes — all 4 produce items are visibly present on Bu Sari’s vegetable table** (3 High confidence, 1 Medium-High confidence; detailed below). |

---

## 2. Preserved Existing Verified Vocabulary Hotspots (DO NOT MODIFY)

| Vocabulary | Scene | Verified Pitch | Verified Yaw | Status |
| --- | --- | ---: | ---: | --- |
| **Lombok** (cabai) | `kios-sayur` | `-23.12` | `-45.18` | Verified & locked |
| **Tomat** (tomat) | `kios-sayur` | `-29.55` | `-28.77` | Verified & locked |
| **Gedhang** (pisang) | `kios-buah` | `-21.83` | `39.76` | Verified & locked |

---

## 3. Proposed Candidate Mapping for the 4 Additional Vocabulary Items

All four candidate placements are in **`Kios Sayur` (`public/assets/market/kios-sayur.jpg`)**, verified directly against full-resolution equirectangular coordinate-gridded crops and live Pannellum rendering (`hfov: 90`, `ignoreGPanoXMP: true`).

| Vocabulary | Indonesian | Scene & Source Image | Visibly Present? | Proposed Pitch | Proposed Yaw | Visual Anchor on Stall | Confidence |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| **Brambang** | bawang merah | `kios-sayur` (`kios-sayur.jpg`) | **Yes** | **`-31.5`** | **`-1.5`** | Center of the prominent front-center blue plastic tray filled with reddish-purple shallots, immediately right of the pink carrot tray and directly below Bu Sari. | **High** |
| **Bawang** | bawang putih | `kios-sayur` (`kios-sayur.jpg`) | **Yes** | **`-30.5`** | **`24.2`** | Center of the bright green front tray packed with unobstructed white garlic bulbs (preferred over the adjacent red garlic tray at `yaw ~11.5`, which is partly covered by cucumbers and closer to `Brambang`). | **High** |
| **Kenthang** | kentang | `kios-sayur` (`kios-sayur.jpg`) | **Yes** | **`-16.5`** | **`-44.8`** | Center of the golden-brown potato mound in the blue plastic tray directly behind the red chili (`Lombok`) tray on the left side of Bu Sari’s table. | **High** |
| **Bayem** | bayam | `kios-sayur` (`kios-sayur.jpg`) | **Yes** *(see note)* | **`-11.0`** | **`43.5`** | Center of the rooted dark-green oval-leaf *bayam cabut* bundle at the top-right behind the curly lettuce (*selada*, `yaw ~38°, pitch -15°`) and pale-stemmed *sawi hijau* (`yaw ~45°, pitch -19°`); exposed fibrous taproots are visible at `yaw ~35°–38°, pitch -12°`. | **Medium-High** |

---

## 4. Per-Item Detailed Visual Audit & Overlap Analysis

### 4.1 Brambang (Bawang merah) — `pitch: -31.5, yaw: -1.5`
- **Visual evidence:** [crop-center-shallot-garlic.png](crop-center-shallot-garlic.png) · [kios-sayur-table-center-1440x900.png](kios-sayur-table-center-1440x900.png)
- **Identifiability:** Unmistakable full tray of purplish-red Indonesian shallots spanning `yaw -8° to +5°`, `pitch -35° to -27°`.
- **Nearby hotspots:** `Bu Sari` (`-4.58, -0.8`, `26.9°` above), `Tomat` (`-29.55, -28.77`, `27.3°` left), `Bawang` (`-30.5, 24.2`, `25.7°` right).
- **Overlap & visibility:**
  - Desktop (`1440×900`, `1280×720`): **0 overlaps** with any hotspot or `.market-guidance`. At initial view (`pitch: 5`), it stays below the lower edge just like `Lombok` and `Tomat`, appearing cleanly when looking down toward the produce table (`pitch ~ -18°`).
  - Mobile (`390×844`): Clear of `Bawang` and `.market-guidance`; slightly close to `Tomat` when `Tomat`’s existing R12.2 mobile offset (`--hotspot-offset-x: 1.5rem`) shifts `Tomat` rightward (reviewable in Phase 2 CSS tuning).

### 4.2 Bawang (Bawang putih) — `pitch: -30.5, yaw: 24.2`
- **Visual evidence:** [crop-center-shallot-garlic.png](crop-center-shallot-garlic.png) · [kios-sayur-right-bawang-bayem-1440x900.png](kios-sayur-right-bawang-bayem-1440x900.png)
- **Identifiability:** Two garlic trays are visible on the front counter: a red tray (`yaw 7°–17°`, partially covered by cucumbers) and a bright green tray (`yaw 20°–29°`, completely open pile of white garlic bulbs in front of golden *bawang bombay*). Anchoring at `(-30.5, 24.2)` targets the cleanest, most unobstructed garlic cluster while maximizing horizontal spacing from `Brambang`.
- **Nearby hotspots:** `Brambang` (`-31.5, -1.5`, `25.7°` left), `Bayem` (`-11.0, 43.5`, `19.3°` right / `19.5°` up).
- **Overlap & visibility:** **0 overlaps** across desktop (`1440×900`, `1280×720`) AND mobile right-stall view (`390×844`).

### 4.3 Kenthang (Kentang) — `pitch: -16.5, yaw: -44.8`
- **Visual evidence:** [crop-left-potato-chili.png](crop-left-potato-chili.png) · [kios-sayur-left-kenthang-1440x900.png](kios-sayur-left-kenthang-1440x900.png)
- **Identifiability:** Prominent blue tray of golden-brown potatoes (`yaw -50° to -40°`, `pitch -19° to -13°`) directly behind the red chilies (`Lombok`) and left of the ginger/galangal tray. Easily recognizable even at initial viewing angles near the left edge of the table.
- **Nearby hotspots:** `Lombok` (`-23.12, -45.18`, `6.62°` directly below).
- **Overlap & visibility:**
  - Desktop (`1440×900`, `1280×720`): **0 overlaps** — `6.62°` yields ~`90–106 px` vertical separation (~`46–62 px` clear gap between `44 px` pills).
  - Mobile (`390×844` portrait): At `hfov: 90` (`~4.3 px/deg`), `6.62°` compresses to `~29 px` vertically vs. `38 px` pill height, causing `Kenthang` and `Lombok` to touch vertically. **Phase 2 recommendation:** Keep exact verified panorama anchor `(-16.5, -44.8)` and add a small mobile-only CSS visual offset under `@media (max-width: 40rem)` (e.g., `.market-hotspot-word[data-word="Kenthang"] { --hotspot-offset-y: -1.125rem; }`), matching the existing R12.2 mobile offset pattern in `market.css:527–528`.

### 4.4 Bayem (Bayam) — `pitch: -11.0, yaw: 43.5`
- **Visual evidence:** [zoom-bayam-check.png](zoom-bayam-check.png) · [kios-sayur-right-bawang-bayem-1440x900.png](kios-sayur-right-bawang-bayem-1440x900.png)
- **Identifiability & honest caveat:** Inspecting the right-side greens at 2× zoom distinguishes *pakcoy* (`yaw 20°–28°, pitch -20°`), *sawi putih* (`yaw 31°–35°, pitch -18°`), curly lettuce / *selada* (`yaw 35°–42°, pitch -15°`), cut-stem *sawi hijau / caisim* (`yaw 42°–50°, pitch -19° to -14°`), and at the top-back (`yaw 38°–48°, pitch -12.5° to -9°`) a pulled leafy bundle with exposed fine fibrous roots (`yaw 35°–38°, pitch -12°`) and rounded-oval matte green leaves consistent with Indonesian *bayam cabut* (*Amaranthus* spinach) rather than narrow lance-leaved *kangkung*. Because 4K equirectangular compression softens leaf-margin detail in a dense vegetable mound, confidence is rated **Medium-High** and merits explicit human visual confirmation before Phase 2 implementation.
- **Nearby hotspots:** `Bawang` (`-30.5, 24.2`), `Ke Lorong Pasar` (`-4.2, 85.78`, `42.3°` right).
- **Overlap & visibility:** **0 overlaps** across all tested desktop (`1440×900`, `1280×720`) and mobile (`390×844`) views.

---

## 5. Desktop & Mobile Overlap Measurement Summary

Measured via live Pannellum (`audit-measurements.json`) with realistic `.market-hotspot-word` pill geometry and `.market-guidance` overlay boundary:

| Viewport & Camera View | Overlaps Detected | Evidence Screenshot |
| --- | --- | --- |
| `1440×900` Initial (`pitch 5, yaw 0`) | **NONE** | [kios-sayur-initial-1440x900.png](kios-sayur-initial-1440x900.png) |
| `1440×900` Table Center (`pitch -18, yaw 5`) | **NONE** | [kios-sayur-table-center-1440x900.png](kios-sayur-table-center-1440x900.png) |
| `1440×900` Left / Kenthang (`pitch -18, yaw -38`) | **NONE** | [kios-sayur-left-kenthang-1440x900.png](kios-sayur-left-kenthang-1440x900.png) |
| `1440×900` Right / Bawang & Bayem (`pitch -16, yaw 32`) | **NONE** | [kios-sayur-right-bawang-bayem-1440x900.png](kios-sayur-right-bawang-bayem-1440x900.png) |
| `1280×720` Initial (`pitch 5, yaw 0`) | **NONE** | [kios-sayur-initial-1280x720.png](kios-sayur-initial-1280x720.png) |
| `390×844` Right (`pitch -16, yaw 34`) | **NONE** | [kios-sayur-right-390x844.png](kios-sayur-right-390x844.png) |
| `390×844` Initial & Left (`pitch 5, yaw 0` / `-18, -40`) | **`Kenthang ↔ Lombok`** vertical touch + **`Tomat`** R12.2 mobile offset (`+1.5rem, -2.75rem`) encroaching on `Bu Sari` / `Brambang` when 6 vocabulary pills share the same stall | [kios-sayur-initial-390x844.png](kios-sayur-initial-390x844.png) · [kios-sayur-left-390x844.png](kios-sayur-left-390x844.png) |

---

## 6. Unresolved Questions for Human Review Before Phase 2

1. **Bayem confirmation:** Please inspect [zoom-bayam-check.png](zoom-bayam-check.png) and confirm whether the rooted oval-leaf green bundle at `pitch: -11.0, yaw: 43.5` is acceptable as **Bayem (bayam)**, or whether you prefer omitting a Bayem VR hotspot until a clearer spinach panorama is captured.
2. **Bawang tray choice:** Confirm whether the unobstructed green front garlic tray (`pitch: -30.5, yaw: 24.2`) is preferred over the adjacent red garlic tray (`pitch: -32.2, yaw: 11.5`, partially behind cucumbers).
3. **Mobile (`390×844`) density on Kios Sayur:** Adding 4 new vocabulary hotspots raises `Kios Sayur` from 5 total hotspots (2 vocabulary) to 9 total hotspots (6 vocabulary). Confirm whether subtle mobile-only CSS offsets under `@media (max-width: 40rem)` (keeping all panorama pitch/yaw coordinates exact) are approved for Phase 2 so `Kenthang`/`Lombok` and `Tomat`/`Brambang` stay cleanly separated on portrait phones.
4. **Test-suite invariant note:** When Phase 2 adds these hotspots to `src/features/market/scenes.ts`, existing hotspot-count assertions (`totalSpots === 11` in `scripts/check-assessment-unit.mjs` and `kios-sayur` count `5` in `scripts/check-final-qa.cjs`) will need corresponding updates to `15` (or `14` if `Bayem` is omitted) and `9` (or `8`).
