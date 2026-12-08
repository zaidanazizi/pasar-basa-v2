# R12.6 — Phase 2: Additional Vocabulary Hotspots Implementation Report

**Status:** Implemented and verified across desktop (`1440×900`, `1280×720`) and mobile (`390×844`) — **awaiting user review (not yet approved).** Branch `r12.1-multi-seller-foundation` preserved (uncommitted; no dependencies changed; no panorama assets, homepage UI, or AI TTS touched).

---

## 1. Added Vocabulary Hotspots (`src/features/market/scenes.ts`)

Added the four approved vocabulary hotspots to `marketSpots['kios-sayur']` using the existing `MarketSpot` (`kind: 'word'`) architecture and `MarketExplorer` dialog renderer (no duplicate interaction mechanism, no changes to any of the 11 previously verified hotspots or initial camera views):

| Hotspot Label (`data-word`) | Indonesian (`meaning`) | Dialog Copy Rendered | Scene | Pitch | Yaw |
| --- | --- | --- | --- | ---: | ---: |
| **Brambang** | `bawang merah` | `Brambang berarti bawang merah.` | `kios-sayur` | `-31.5` | `-1.5` |
| **Bawang** | `bawang putih` | `Bawang berarti bawang putih.` | `kios-sayur` | `-30.5` | `24.2` |
| **Kenthang** | `kentang` | `Kenthang berarti kentang.` | `kios-sayur` | `-16.5` | `-44.8` |
| **Bayem** | `bayam` | `Bayem berarti bayam.` | `kios-sayur` | `-11.0` | `43.5` |

**Preserved existing vocabulary hotspots (unchanged):**
- `Lombok` (`kios-sayur`): `pitch: -23.12, yaw: -45.18`
- `Tomat` (`kios-sayur`): `pitch: -29.55, yaw: -28.77`
- `Gedhang` (`kios-buah`): `pitch: -21.83, yaw: 39.76`

Total verified hotspots across all 4 scenes: **15** (`pintu`: 1, `lorong`: 2, `kios-sayur`: 9, `kios-buah`: 3).

---

## 2. Mobile-Only CSS Offsets & Rationale (`src/features/market/market.css`)

All adjustments are scoped strictly inside the existing `@media (max-width: 40rem)` mobile breakpoint using the existing `--hotspot-offset-x` / `--hotspot-offset-y` custom properties. **Desktop positioning and all Pannellum pitch/yaw coordinates remain 100% unchanged.**

| Selector (`@media (max-width: 40rem)`) | Offset Applied | Measured Mobile Geometry Rationale (`390×844`) |
| --- | --- | --- |
| `.market-hotspot-word[data-word="Kenthang"]` | `--hotspot-offset-y: -1.75rem;` (`-28 px`) | At `hfov: 90` on `390px` portrait (`~4.3 px/deg`), `Kenthang` (`-16.5°`) sits `6.62°` (`~29 px`) directly above `Lombok` (`-23.12°`), causing `44 px` pills to overlap by `3–17 px`. Lifting `Kenthang` `28 px` creates an `11–25 px` vertical gap while staying centered over the potato pile. |
| `.market-hotspot-word[data-word="Tomat"]` | `--hotspot-offset-x: 0.25rem; --hotspot-offset-y: 2.5rem;` (replaced R12.2 `+1.5rem, -2.75rem`) | The prior R12.2 upward offset (`-44 px`) pushed `Tomat` into `Bu Sari` and `Brambang` once `Brambang` occupied the front-center tray. Shifting `Tomat` gently down toward the front lip of the blue tomato tray cleanly clears `Bu Sari`, `Lombok`, `Kenthang`, and `Brambang` while keeping `> 80 px` clearance above `.market-guidance`. |
| `.market-hotspot-word[data-word="Brambang"]` | `--hotspot-offset-x: -0.5rem; --hotspot-offset-y: -0.5rem;` (`-8 px, -8 px`) | Paired with `Bawang`’s tiny opposite stagger to eliminate a `15 px` horizontal pill touch on initial `390×844` view while staying `17 px` below `Bu Sari` and `12 px` above `Tomat`. |
| `.market-hotspot-word[data-word="Bawang"]` | `--hotspot-offset-x: 0.75rem; --hotspot-offset-y: 0.75rem;` (`+12 px, +12 px`) | Separates `Bawang` cleanly from `Brambang` (`5–33 px` gap) while staying `49 px` below `Bayem` and `> 110 px` above `.market-guidance`. |

`Bayem` required **no** mobile offset; `Gedhang` mobile vertical offset was refined from `+2.25rem` to `+2.75rem` (`+0.5rem` downward on `<= 40rem` only) to clear a `2 px` edge touch with `Ngobrol dengan Pak Budi` at `390×844`.

---

## 2b. Vocabulary Hotspot Illustration Refinement

Replaced the generic `<Icon name="book" />` inside every `.market-hotspot-word .market-hotspot-badge` with the existing local Pasar Basa produce SVG illustrations (`public/assets/produce/*.svg`, transparent `400×280` vectors already used in the learning cards):

| Vocabulary Hotspot | Scene | Reused Local SVG Asset | Visual Silhouette |
| --- | --- | --- | --- |
| **Lombok** | `kios-sayur` | `public/assets/produce/cabai.svg` | Red chili pepper with green stem |
| **Tomat** | `kios-sayur` | `public/assets/produce/tomat.svg` | Red tomato with green calyx |
| **Gedhang** | `kios-buah` | `public/assets/produce/pisang.svg` | Golden-yellow banana bunch |
| **Brambang** | `kios-sayur` | `public/assets/produce/bawang-merah.svg` | Purple-red shallot cluster |
| **Bawang** | `kios-sayur` | `public/assets/produce/bawang-putih.svg` | Creamy-white garlic bulb & clove |
| **Kenthang** | `kios-sayur` | `public/assets/produce/kentang.svg` | Golden-brown twin potatoes |
| **Bayem** | `kios-sayur` | `public/assets/produce/bayam.svg` | Leafy green spinach bunch with tied stems |

- **Badge consistency & contrast:** Preserved exact circular badge dimensions (`32×32 px` desktop / `28×28 px` mobile) and outer pill sizes (`44 px` height) while scaling `.market-hotspot-art` cleanly (`30×30 px` desktop / `26×26 px` mobile, `object-fit: contain`) over a warm stone-cream badge fill (`color-mix(in srgb, var(--pigment-forest-dark) 8%, var(--pigment-cream))`) with a `1 px` subtle ring and soft drop shadow so light-toned produce (`Bawang` and `Gedhang`) stay crisp and immediately distinct from `Brambang`.
- **Accessibility & help copy:** Kept `aria-hidden="true"` on `.market-hotspot-badge`, `alt=""` on decorative `<img className="market-hotspot-art" />`, and existing `aria-label="Lihat arti <Term>"` on each `<button>`; updated the VR help dialog wording from `ikon buku untuk kosakata` to `label kosakata bergambar untuk melihat arti bahan`.

---

## 3. Files Changed
- [src/features/market/scenes.ts](../../../src/features/market/scenes.ts) — Added the 4 approved vocabulary hotspots to `kios-sayur` and attached typed `vocabularyId` (`import type { VocabularyId }`) to all 7 vocabulary hotspots across `kios-sayur` and `kios-buah`.
- [src/features/market/market.css](../../../src/features/market/market.css) — Added/refined mobile-only (`max-width: 40rem`) visual offsets (including `Gedhang` `+2.75rem`) and styled `.market-hotspot-word .market-hotspot-art` + high-contrast circular badge surface without changing outer pill dimensions.
- [src/features/market/MarketExplorer.tsx](../../../src/features/market/MarketExplorer.tsx) — Replaced `<Icon name="book" />` in `.market-hotspot-word` with `<img className="market-hotspot-art" src=".../assets/produce/<vocabularyId>.svg" alt="" />`, updated VR help copy, and stabilized pointer clicks in `keepHotspotInView`.
- [scripts/check-vr-vocab-hotspots.cjs](../../../scripts/check-vr-vocab-hotspots.cjs) — Verified all 7 produce SVG illustrations (`0` generic book icons), all 7 vocabulary dialogs, and `0` overlaps across 11 desktop & mobile views (`kios-sayur` + `kios-buah`).
- [scripts/check-assessment-unit.mjs](../../../scripts/check-assessment-unit.mjs) — Updated total verified hotspot count assertion from `11` → `15` (preserving all 4 scenes and all assessment checks).
- [scripts/check-final-qa.cjs](../../../scripts/check-final-qa.cjs) — Updated `kios-sayur` hotspot count assertion from `5` → `9` (preserving all 4 scenes and 15-hotspot checks).
- [docs/reviews/r12.6/PHASE-2-REPORT.md](PHASE-2-REPORT.md) & screenshots under `docs/reviews/r12.6/phase2/`.

---

## 4. Verification Results

| Command | Result | Details |
| --- | --- | --- |
| `npm run typecheck` | **PASS** | 0 TypeScript errors |
| `npm run build` | **PASS** | Production bundle built cleanly |
| `node scripts/check-assessment-unit.mjs` | **PASS (8/8)** | All assessment, recovery, and 4-scene / 15-hotspot invariants passed |
| `node scripts/check-vr-vocab-hotspots.cjs verify` | **PASS** | **0 overlaps** across all 11 tested desktop (`1440×900`, `1280×720`) & mobile (`390×844`) views (`kios-sayur` + `kios-buah`); all 7 produce SVG illustrations loaded (`0` generic book icons); all 7 vocabulary dialogs verified (`Lombok`, `Tomat`, `Kenthang`, `Brambang`, `Bawang`, `Bayem`, `Gedhang`); 0 page errors; 0 horizontal overflow (`scrollWidth === 390`) |
| `node scripts/check-assessment.cjs` | **PASS (9/9)** | Multi-seller assessment, persistence/recovery, and 3-viewport regression passed |
| `node scripts/check-final-qa.cjs` | **PASS (7/7)** | Full 7-item AR + 4-scene / 15-hotspot VR + dual-seller E2E QA passed with 0 unintended console/page errors |

---

## 5. Visual Evidence (`docs/reviews/r12.6/phase2/`)

- **Desktop `1440×900`:**
  - [Kios Sayur — table center (all 6 vocab + Bu Sari)](phase2/phase2-kios-sayur-table-1440x900.png)
  - [Kios Sayur — left stall (Kenthang, Lombok, Tomat, Brambang)](phase2/phase2-kios-sayur-left-1440x900.png)
  - [Kios Sayur — right stall (Brambang, Bawang, Bayem, Ke Lorong Pasar)](phase2/phase2-kios-sayur-right-1440x900.png)
  - [Kios Sayur — initial view](phase2/phase2-kios-sayur-initial-1440x900.png)
  - [Kios Buah — Gedhang & Pak Budi](phase2/phase2-kios-buah-1440x900.png)
- **Desktop `1280×720`:**
  - [Kios Sayur — table center](phase2/phase2-kios-sayur-table-1280x720.png) · [Initial view](phase2/phase2-kios-sayur-initial-1280x720.png)
- **Mobile `390×844`:**
  - [Kios Sayur — initial view (zero overlap)](phase2/phase2-kios-sayur-initial-390x844.png)
  - [Kios Sayur — left stall (Kenthang, Lombok, Tomat, Ke Kios Buah)](phase2/phase2-kios-sayur-left-390x844.png)
  - [Kios Sayur — right stall (Bawang, Bayem, Ke Lorong Pasar)](phase2/phase2-kios-sayur-right-390x844.png)
  - [Kios Buah — Gedhang & Pak Budi (zero overlap)](phase2/phase2-kios-buah-390x844.png)
- **Raw measurements:** [phase2-geometry-report.json](phase2/phase2-geometry-report.json)

---

## 6. Remaining Limitations
- Extreme manual downward pitching while panned far left (`yaw ~ -90°`) can bring the horizon-level `Ke Kios Buah` route hotspot near the top-left Back button, as with any free-360° panorama viewer; normal viewing angles keep all controls clear.
- Physical mobile touch verification of the 4 new hotspots on Android Chrome and iOS Safari remains part of real-device QA alongside the existing R11.3 manual checklist.
