# R12.3 — Bottom Dialogue Experience

**Human visual review approved on branch `r12.1-multi-seller-foundation`.** All automated validations and browser visual inspections passed. The stable `main` baseline (`811a32c`) remains untouched.

## Design and implementation summary

Replaced the right-side seller dialogue panel with a compact, adaptive, bottom-centered opaque white conversation panel for both **Bu Sari** (`Kios Sayur`) and **Pak Budi** (`Kios Buah`) without altering mission business logic, dialogue content, persistence, or hotspot coordinates:

- **Opaque white bottom-centered panel (`SellerPanel.tsx`, `market.css`):**
  - Anchored bottom-center (`inline-size: min(54rem, calc(100% - 2 * var(--space-6)))` on desktop, full inset width on narrow viewports) with subtle elevation shadow, zero `backdrop-filter`, zero glassmorphism, and zero full-screen dimming scrim.
  - Single-row compact header on desktop (circular `44 × 44 px` seller portrait, seller name + stall subtitle, inline `SegmentedProgress`, and circular close `IconButton`). On narrow screens (`<= 40rem`), the close button stays top-right beside the seller identity while the progress bar spans a slim second row.
  - Soft neutral speech inset (`.seller-speech`) clearly separating the Javanese line (`lang="jv"`) and Indonesian translation.
  - **Responsive answer choices:** 3-column horizontal grid on desktop (`> 48rem`) and full-width stacked touch cards (`>= 44 × 44 px`) on mobile, with distinct selected, correct (`#EDF5EF` / `#254E3A` + `18 px` check icon), and incorrect (`#FAF0EB` / `#863E2E`) feedback states.
  - **Compact feedback & advance footer:** hidden until a choice is selected so the resting panel stays compact (`291 px` tall on desktop, leaving **66%** open panorama at `1440 × 900` and **57%** at `1280 × 720`); pairs `AnswerFeedback` beside `Lanjutkan →` / `Selesaikan transaksi →` on desktop and stacks cleanly without scrolling (`scrollable: false`) on `390 × 844`.
- **Smooth seller-facing camera orientation (`scenes.ts`, `MarketExplorer.tsx`, `viewer.ts`):**
  - Added `sellerDialogueView` with verified desktop and portrait camera presets for Bu Sari (`desktop: -14, -1`; `portrait: -24, -1, hfov 58`) and Pak Budi (`desktop: -20, 18`; `portrait: -30, 16, hfov 52`).
  - Expanded `minPitch` from `-45` to `-75` in `viewer.ts` so Pannellum does not clamp portrait dialogue pitch upward into the roof, keeping both sellers' faces and produce clearly visible in the upper open panorama above the bottom dialogue panel across desktop and mobile.
  - Uses `450 ms` smooth `lookAt` animation (and instant jump under `prefers-reduced-motion: reduce`), restores portrait `hfov` back to `90` when closing dialogue, and hides floating panorama hotspots while dialogue is active so the seller remains unobstructed.

## Measured geometry and layout metrics

| View | Viewport | Panel size (`W × H`) | Open panorama above panel | Scrollable | Overflow | `backdrop-filter` | Min button (`W × H`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bu Sari resting | `1440 × 900` | `864 × 291 px` | `593 px` (**66%**) | No | No | `none` | `46 × 46 px` |
| Bu Sari resting | `1280 × 720` | `864 × 291 px` | `413 px` (**57%**) | No | No | `none` | `46 × 46 px` |
| Bu Sari incorrect feedback | `1440 × 900` | `864 × 341 px` | `543 px` (**60%**) | No | No | `none` | `46 × 46 px` |
| Bu Sari correct + advance | `1440 × 900` | `864 × 360 px` | `524 px` (**58%**) | No | No | `none` | `46 × 46 px` |
| Bu Sari completed summary | `1440 × 900` | `704 × 170 px` | `714 px` (**79%**) | No | No | `none` | `46 × 46 px` |
| Pak Budi resting | `1440 × 900` | `864 × 291 px` | `593 px` (**66%**) | No | No | `none` | `46 × 46 px` |
| Pak Budi resting | `1280 × 720` | `864 × 291 px` | `413 px` (**57%**) | No | No | `none` | `46 × 46 px` |
| Bu Sari mobile | `390 × 844` | `366 × 394 px` | `438 px` (**52%**) | No | No | `none` | `46 × 44 px` |
| Bu Sari mobile + feedback | `390 × 844` | `366 × 530 px` | `302 px` (**36%**) | No | No | `none` | `46 × 44 px` |
| Pak Budi mobile | `390 × 844` | `366 × 414 px` | `418 px` (**49%**) | No | No | `none` | `46 × 44 px` |

Reduced motion verified in Chromium (`emulateMedia({ reducedMotion: 'reduce' })`): `.seller-panel` computed `animationName: "none"` and `lookAt` runs without duration.

## Visual evidence

| Capture | Description |
| --- | --- |
| [bu-sari-desktop-1440x900.png](bu-sari-desktop-1440x900.png) | Bu Sari dialogue on `1440 × 900` (after panning away to verify smooth camera orientation; 3-column horizontal choices, 66% open panorama) |
| [bu-sari-desktop-1280x720.png](bu-sari-desktop-1280x720.png) | Bu Sari dialogue on `1280 × 720` (57% open panorama, face & stall unobstructed) |
| [pak-budi-desktop-1440x900.png](pak-budi-desktop-1440x900.png) | Pak Budi dialogue on `1440 × 900` (camera oriented to Pak Budi & banana stall, 66% open panorama) |
| [pak-budi-desktop-1280x720.png](pak-budi-desktop-1280x720.png) | Pak Budi dialogue on `1280 × 720` (57% open panorama, face & bananas unobstructed) |
| [bu-sari-incorrect-1440x900.png](bu-sari-incorrect-1440x900.png) | Selected choice and incorrect (`Belum tepat.`) feedback state |
| [bu-sari-correct-1440x900.png](bu-sari-correct-1440x900.png) | Correct (`Tepat!`) choice state (`18 px` check), green feedback strip, and inline `Lanjutkan →` CTA |
| [pak-budi-correct-1440x900.png](pak-budi-correct-1440x900.png) | Pak Budi correct feedback state (`Tepat!`) with inline `Lanjutkan →` CTA |
| [bu-sari-complete-1440x900.png](bu-sari-complete-1440x900.png) | Compact bottom-centered transaction completed summary (79% open panorama) |
| [bu-sari-mobile-390x844.png](bu-sari-mobile-390x844.png) | Bu Sari mobile (`390 × 844`) stacked choices with portrait camera framing Bu Sari directly above the panel |
| [pak-budi-mobile-390x844.png](pak-budi-mobile-390x844.png) | Pak Budi mobile (`390 × 844`) stacked choices with portrait camera framing Pak Budi & bananas above the panel |
| [mobile-feedback-390x844.png](mobile-feedback-390x844.png) | Mobile (`390 × 844`) correct feedback + `Lanjutkan →` with zero scrolling and Bu Sari's face still visible |

## Validation results

| Command | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` | **Passed** | 0 TypeScript errors. |
| `npm run build` | **Passed** | Production bundle built cleanly in 815 ms. |
| `node scripts/check-polish.cjs` | **Passed** | Welcome loop, pause/resume, fallback, keyboard focus, challenge feedback, and reduced motion passed. |
| `node scripts/check-journey.cjs` | **Passed** | Both `perfect` (`3 dari 3` / `8 dari 8`) and `retry` (`2 dari 3` / `6 dari 8`) journeys passed across AR discovery, 4-scene VR exploration, both seller dialogues, reload/close-reopen persistence, live viewer preservation (`data-viewer-test`), completed hotspot states, and results. |

## Remaining issues

- Formal Javanese language validation and unresolved original-asset licensing/attribution (`kios-buah.jpg`, `pak-budi.webp`) remain open.
