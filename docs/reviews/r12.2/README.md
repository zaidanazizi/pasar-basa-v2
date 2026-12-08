# R12.2 global iconography and VR hotspot redesign

**Human visual review approved on branch `r12.1-multi-seller-foundation`.** All automated validations, 11/11 panorama hotspot checks, and browser visual inspections passed. The stable `main` baseline (`811a32c`) remains untouched.

## Previous icon system findings

Audited `src/components/ui/Icon.tsx` and every icon usage across Welcome, Briefing, Camera Preparation, AR controls and vocabulary panels, Audio controls, Dialogs, Vocabulary Challenge, VR controls and hotspots, Seller Dialogue, Feedback states, Results, and Playground:

- **Lightweight, thin strokes:** All 16 custom paths used `strokeWidth="1.7"` on a `24 × 24` viewBox, yielding ~`1.4 px` strokes at `20 px` and ~`1.1–1.3 px` strokes inside `16–18 px` feedback and choice buttons—too frail beside Geist Sans 550–600 controls.
- **Angular geometry and generic shapes:** Sharp rectangular book edges, thin line pause bars (`M9 5v14M15 5v14`), hollow triangle play, thin `45°` arrowheads, and hollow circles with tiny `.01` dots for `info`, `alert`, and `help`.
- **Optical and semantic defects:** `help` drew an outer circle inside an already circular `46 px` icon button (redundant double ring); `reset` used four fullscreen corner brackets rather than a reset arrow; `20 px` icons looked dwarfed inside `48 px` `.camera-symbol` and `.results-success` badges.
- **Disconnected VR hotspot glyphs:** Panorama hotspots bypassed `Icon.tsx` completely, rendering raw text characters (`↑`, `Aa`, `…`, `✓`) inside bare circles with hover-only or missing labels for sellers and vocabulary.

## Selected icon system and rationale

Adopted **`@phosphor-icons/react@2.1.10`** (MIT license, zero transitive runtime dependencies, React 19 compatible) via direct per-icon SSR subpath imports (`@phosphor-icons/react/dist/ssr/*`) wrapped behind `src/components/ui/Icon.tsx`.

- **Unified weight split:** `fill` for solid/object symbols (`book`, `volume`, `pause`, `play`, `checkCircle`, `camera`, `info`, `alert`, `chat`) and `bold` for directional/action glyphs (`close`, `check`, `arrow`, `arrowUp`, `back`, `help`, `rotate`, `plus`, `minus`, `reset`).
- **Optical sizing:** Default `<Icon />` renders at `20 px` inside unchanged `44–46 px` controls; `.ui-symbol` and `.ui-feedback` render at `20 px`; `48 px` hero badges (`.camera-symbol`, `.results-success`) render at `24 px`; choice-button checkmarks in both `VocabularyChallenge` (`camera.css`) and `SellerPanel.tsx` are standardized at `18 px` (`1.125rem`).
- **Production build impact:** 100 total transformed modules (built in ~0.63 s). `MarketExplorer` chunk is `67.81 kB` (`21.58 kB` gzip); main client chunk is `300.01 kB` (`90.55 kB` gzip).

## Audit-driven R12.2 refinements

Following the R12.2 code and screenshot audit, five targeted refinements were applied:

1. **Market guidance directional arrows:** Backward navigation buttons in `.market-guidance` (`← Pintu Masuk`, `← Lorong Pasar`, `← Kios Sayur`) now place `<Icon name="back" />` before the destination label, matching the leading back-arrow pattern used across the rest of the app.
2. **Completed seller state consistency in guidance bar:** Completed seller guidance buttons (`Bu Sari selesai` / `Pak Budi selesai`) now carry `data-completed="true"` and use `--feedback-correct-surface` (`#EDF5EF`) and `--feedback-correct` (`#254E3A`) tokens matching the completed panorama hotspots.
3. **Kios Buah initial camera framing:** Added per-scene `initialView` configuration in `scenes.ts` / `viewer.ts` (`kios-buah`: `yaw: 24, pitch: -5`; other scenes remain at `yaw: 0, pitch: 5`), framing Pak Budi, the hanging banana display, and `Gedhang · Kosakata` clearly on arrival without touching R12.3 dialogue camera orientation.
4. **Mobile (`390 × 844`) hotspot layout & overlap fixes:** Tightened mobile `.market-guidance` spacing and adjusted narrow-viewport offsets (`Tomat`, `Gedhang`, and `Pak Budi`) inside `@media (max-width: 40rem)` so every visible hotspot clears `.market-guidance`, clears seller faces, and has zero right-edge clipping or hotspot-to-hotspot overlap (`>= 22 px` clearance above guidance).
5. **Keyboard focus scroll fix in Pannellum:** Updated `keepHotspotInView` in `MarketExplorer.tsx` to reset browser-induced `scrollLeft`/`scrollTop` on `.market-panorama` and `.pnlm-container` before invoking `viewer.lookAt`, preventing Chromium's focus auto-scroll from shifting the panorama canvas off-screen when focusing off-center hotspots.

## Hotspot design specifications

VR hotspots render via React `createPortal` into Pannellum containers with `box-sizing: border-box` restored against Pannellum’s reset. All 11 verified R08/R12.1 coordinates remain unchanged.

| Type | Visual treatment | Icon & weight | Label & state | Positioning / notes |
| --- | --- | --- | --- | --- |
| **Navigation** (`route`) | Neutral opaque white `46 × 46 px` circle + opaque white destination pill below | `ArrowUp` (`bold`, `20 px`) | Always-visible `Ke <Lokasi>` | Anchored directly on verified aisle/exit coordinates |
| **Seller conversation — active** (`seller`) | Opaque forest-green pill (`#25372A`, hover `#374B36`, pressed `#1B2A20`), white text (>12.5:1 contrast), crisp white border | `ChatCircleDots` (`fill`, `20 px`) | Always-visible `Ngobrol dengan Bu Sari` / `Ngobrol dengan Pak Budi` | Face-clearance CSS offsets on desktop and mobile preserve verified anchors without covering faces |
| **Seller conversation — completed** (`seller[data-completed="true"]`) | Calmer opaque soft-success surface (`#EDF5EF`), `#254E3A` ink, subtle green border | `CheckCircle` (`fill`, `20 px`) | `Bu Sari selesai` / `Pak Budi selesai` (`aria-label="Transaksi dengan … selesai"`) | Matches completed guidance button; clicking still opens completed summary |
| **Vocabulary** (`word`) | Neutral opaque white pill with soft cream (`#F8F2E5`) circular badge + 2-line term and `Kosakata` sub-label | `BookOpen` (`fill`, `18 px`) | Always-visible `Lombok · Kosakata`, `Tomat · Kosakata`, `Gedhang · Kosakata` | Clearly educational; never confused with navigation or seller actions |

## Complete hotspot verification matrix (11 / 11)

All 11 hotspots across all 4 panorama scenes were visually verified in Chromium against their actual panorama targets with zero horizontal overflow and `>= 44 × 44 px` touch targets:

| # | Scene | Kind | Label | Coordinates (`pitch, yaw`) | Verified against panorama | Capture |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `Pintu Masuk` (`pintu`) | `route` | `Ke Lorong Pasar` | `-5.79, 15.14` | Market corridor entrance | [1440×900](entrance-1440x900.png) · [1280×720](entrance-1280x720.png) · [390×844](entrance-390x844.png) |
| 2 | `Lorong Pasar` (`lorong`) | `route` | `Ke Kios Sayur` | `3.11, 7.09` | Center walkway toward vegetable stall | [1440×900](lorong-1440x900.png) |
| 3 | `Lorong Pasar` (`lorong`) | `route` | `Ke Pintu Masuk` | `-9.99, 178.66` | Reverse walkway toward market entrance | [1440×900](lorong-back-1440x900.png) |
| 4 | `Kios Sayur` (`kios-sayur`) | `seller` | `Ngobrol dengan Bu Sari` / `Bu Sari selesai` | `-4.58, -0.80` | Bu Sari (face uncovered, active & completed states verified) | [Active 1440](kios-sayur-1440x900.png) · [1280](kios-sayur-1280x720.png) · [390](kios-sayur-390x844.png) · [Done 1440](kios-sayur-completed-1440x900.png) · [Done 1280](kios-sayur-completed-1280x720.png) |
| 5 | `Kios Sayur` (`kios-sayur`) | `word` | `Lombok · Kosakata` | `-23.12, -45.18` | Red chili trays on vegetable counter | [1440×900](kios-sayur-vocab-1440x900.png) |
| 6 | `Kios Sayur` (`kios-sayur`) | `word` | `Tomat · Kosakata` | `-29.55, -28.77` | Red tomato tray on vegetable counter (clears guidance on 390×844) | [1440×900](kios-sayur-vocab-1440x900.png) · [390×844](kios-sayur-390x844.png) |
| 7 | `Kios Sayur` (`kios-sayur`) | `route` | `Ke Kios Buah` | `-1.76, -90.80` | Side aisle leading to fruit stall | [1440×900](kios-sayur-to-buah-1440x900.png) |
| 8 | `Kios Sayur` (`kios-sayur`) | `route` | `Ke Lorong Pasar` | `-4.20, 85.78` | Return aisle back to corridor | [1440×900](kios-sayur-to-lorong-1440x900.png) |
| 9 | `Kios Buah` (`kios-buah`) | `seller` | `Ngobrol dengan Pak Budi` / `Pak Budi selesai` | `-19.11, 15.12` | Pak Budi framed on arrival (`yaw: 24, pitch: -5`), face uncovered | [Active 1440](kios-buah-1440x900.png) · [1280](kios-buah-1280x720.png) · [390](kios-buah-390x844.png) · [Done 1440](kios-buah-completed-1440x900.png) · [Done 1280](kios-buah-completed-1280x720.png) |
| 10 | `Kios Buah` (`kios-buah`) | `word` | `Gedhang · Kosakata` | `-21.83, 39.76` | Tiered banana display (visible on arrival on desktop & 390×844, zero clipping) | [Arrival 1440](kios-buah-1440x900.png) · [Focused 1440](gedhang-hotspot-1440x900.png) · [390×844](kios-buah-390x844.png) |
| 11 | `Kios Buah` (`kios-buah`) | `route` | `Ke Kios Sayur` | `-2.09, -161.00` | Return corridor heading back to Kios Sayur | [1440×900](kios-buah-to-sayur-1440x900.png) |

## Global icon coverage & before/after captures

- **Icon comparison sheet (actual UI sizes):** [icon-comparison.png](icon-comparison.png)

| Surface / Screen | Before (R11.1 baseline) | After (R12.2) |
| --- | --- | --- |
| Welcome controls (`book`, `arrow`, `pause`) | [R11.1 Welcome](../r11.1/welcome.png) | [1440×900](welcome-1440x900.png) · [390×844](welcome-390x844.png) |
| Mission Briefing (`book`, `arrow`, `back`) | [R11.1 Briefing](../r11.1/briefing.png) | [1440×900](briefing-1440x900.png) |
| Camera Preparation (`camera` 24px, `back`) | [R11.1 Preparation](../r11.1/camera-preparation.png) | [1440×900](camera-prep-1440x900.png) |
| AR scanning & active vocabulary (`back`, `help`, `book`, `volume`, `rotate`, `plus`, `minus`, `reset`, `check`) | [R11.1 Scanning](../r11.1/scanning.png) | [AR toolbar](ar-controls-1280x720.png) · [AR active vocab](ar-active-vocab-1280x720.png) |
| Vocabulary Challenge (`check` 18px, `checkCircle`, `arrow`) | — | [1440×900](challenge-feedback-1440x900.png) |
| Learning Results (`check` 24px badge, `rotate`) | [R11.1 Results](../r11.1/perfect-1440x900.png) | [1440×900](results-1440x900.png) |
| Market scenes & hotspots (all 4 scenes, 11/11 hotspots) | [R11.1 Entrance](../r11.1/market-entrance.png) · [R11.1 Stall](../r11.1/market-stall.png) | See 11/11 matrix above |

## Validation results

| Command | Result | Details |
| --- | --- | --- |
| `npm run typecheck` | **Passed** | 0 TypeScript errors. |
| `npm run build` | **Passed** | 100 modules transformed, built cleanly in 634 ms (existing MindAR externalization and chunk-size warnings unchanged). |
| `node scripts/check-polish.cjs` | **Passed** | Welcome loop flags, pause/resume, fallback, keyboard focus, challenge feedback icons, and reduced motion passed. |
| `node scripts/check-journey.cjs` | **Passed** | Both `perfect` (`3 dari 3` / `8 dari 8`) and `retry` (`2 dari 3` / `6 dari 8`) journeys passed across AR discovery, 4-scene VR navigation, vocabulary dialogs, both seller transactions, completed states, legacy/malformed checkpoint recovery, and results. |
| Hotspot & icon geometry verification | **Passed** | 11/11 hotspots verified, `overflow: false`, zero clipping/overlap at `1440×900`, `1280×720`, and `390×844`; both `VocabularyChallenge` and `SellerPanel` choice check icons measured `18 × 18 px`. |

## Remaining limitations

- The seller dialogue panel still uses the R11.1/R12.1 right-side layout; replacing it with the compact bottom-centered conversation panel and smooth camera orientation belongs to **R12.3**.
- Formal Javanese language validation and unresolved original-asset licensing/attribution (including `kios-buah.jpg` and `pak-budi.webp`) remain pending.
