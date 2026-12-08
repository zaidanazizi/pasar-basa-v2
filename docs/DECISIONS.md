# Decisions

## Approved and locked

| Decision | Source of detail |
| --- | --- |
| Build a greenfield Javanese learning application for middle and high school students. Preserve the original and audit it before reuse. | [Product](PRODUCT.md) |
| Follow one guided desktop journey with fixed stage order, flexible AR discovery order, local resume, contextual recovery, and accessibility. | [UX flow](UX-FLOW.md) |
| Apply the approved visual direction and follow each reference within its assigned scope. | [Design](DESIGN.md), [approved visual references](../references/README.md) |
| Prefer Aeonik only when licensed workspace webfonts are available. Use one locally bundled Geist Sans variable WOFF2 for the current app. | [Typography](DESIGN.md#typography) |
| Deliver Nadia through prerendered video and static images. Keep archived character source and make media optional for startup and progression. | [Character](CHARACTER.md) |
| Use a staggered display headline and a transparent native video loop for Nadia’s welcome greeting. Provide a pause control and a matching static fallback. The primary action moves directly to the briefing and saves that checkpoint. | [R06.1 review](reviews/r06.1/README.md) |
| R06 and R06.1 received human visual approval. | [R06.1 review](reviews/r06.1/README.md) |
| R07.1 received human visual approval. | [Briefing review](reviews/r07.1/README.md) |
| Use MindAR 1.2.5 with Three.js 0.160.1 for the image tracking foundation. Request camera access on explicit activation and resume saved AR stages with the camera off. | [R07.2 review](reviews/r07.2/README.md) |
| Complete vocabulary only after explicit confirmation. Offer a three-question recognition challenge after all three items are complete. | [R07.3 review](reviews/r07.3/README.md) |
| Use local Pannellum 2.5.7 for the audited entrance, corridor, and vegetable stall route. Save the last successfully rendered location. | [R08 review](reviews/r08/README.md) |
| Keep first-attempt accuracy independent of shopping completion. Use unique item IDs and require successful price and payment turns. | [R09 review](reviews/r09/README.md) |
| Report first-attempt accuracy only from recorded choices. Require confirmation to clear the learning checkpoint and start over. | [R10 review](reviews/r10/README.md) |
| Cancel animated seller characters. Do not generate, model, rig, or animate Bu Sari or Pak Budi or add seller WebM or character rendering dependencies. Preserve Nadia’s existing welcome animation and build semi-game feel through immersive navigation, meaningful hotspots, and contextual conversations. | [Character](CHARACTER.md), [Roadmap](ROADMAP.md) |
| Maintain two distinct market transactions — Bu Sari (cabai and tomat at Kios Sayur) and Pak Budi (three bananas at Kios Buah) — with seller-specific dialogue, scene navigation, independent completion, assessment, and persistence. | [UX flow](UX-FLOW.md), [Architecture](ARCHITECTURE.md) |
| Adopt soft rounded, heavier-weight iconography with smooth silhouettes, rounded caps and joins, and consistent optical sizing without mixing icon families. Implemented in R12.2 via MIT-licensed `@phosphor-icons/react@2.1.10` (`dist/ssr/*`) Bold and Fill icons behind `src/components/ui/Icon.tsx`. | [Design](DESIGN.md#iconography), [R12.2 review](reviews/r12.2/README.md) |
| Distinguish VR navigation hotspots (bold rounded arrows, readable destination labels, neutral opaque surfaces) from conversation hotspots (rounded filled conversation icon, forest-green treatment, explicit seller identity “Ngobrol dengan Bu Sari” / “Ngobrol dengan Pak Budi”, and understandable completed states) and neutral vocabulary hotspots using verified panorama coordinates and never color alone. | [Design](DESIGN.md#vr-hotspots), [R12.2 review](reviews/r12.2/README.md) |
| Replace the side seller panel in R12.3 with a compact, adaptive bottom-centered opaque white conversation panel that preserves seller and panorama visibility, avoids full-screen dimming and backdrop blur, uses horizontal/stacked responsive choices, preserves keyboard accessibility, and smoothly orients the camera toward the verified seller position without animated overlays. | [Design](DESIGN.md#bottom-dialogue-panel) |
| Follow the updated milestone sequence: R12.1, R12.2, R12.3, R12.4, R11.2, and R11.3, preserving the stable `main` baseline (`811a32c`). | [Roadmap](ROADMAP.md) |
| R12.2.1 AR vegetable asset expansion (`bawang-merah.glb`, `bawang-putih.glb`, `kentang.glb`, `parsley-bunch.glb` as visual stand-in for Bayem) received human visual approval using an asset-ready `markerPendingVocabulary` catalog while preserving the three-marker `targets.mind` workflow. | [R12.2.1 review](reviews/r12.2.1/README.md), [Asset licenses](reviews/r12.2.1/ASSET-LICENSES.md) |
| R12.2 global iconography and VR hotspot redesign (including audit refinements, 11/11 hotspot verification, and mobile layout fixes) received human visual approval. | [R12.2 review](reviews/r12.2/README.md) |
| R12.3 bottom-centered conversation panel and smooth seller-facing camera orientation (desktop + portrait) received human visual approval. | [R12.3 review](reviews/r12.3/README.md) |
| R12.5 7-item AR vocabulary expansion (four new marker cards, compiled 7-target `targets.mind`, synthesized Javanese pronunciation MP3s, `parsley-bunch.glb` explicitly retained as visual stand-in for Bayem, 3-option challenge sets, and 7-item results layout) received human visual approval; physical printed-card webcam test and native-speaker pronunciation review remain open for manual QA/release prep. | [R12.5 review](reviews/r12.5/README.md) |
| R11.2 final end-to-end QA (all 8 automated suites passing, edge-clipped VR hotspot pointer-guard fix in `MarketExplorer.tsx`, documented MindAR shared-header observation) was reviewed and approved by the project owner; physical-device testing and open licensing/language clearances remain tracked in R11.3. | [R11.2 QA report](reviews/r11.2/README.md) |
| Adopt React, Vite, TypeScript, Tailwind, semantic CSS tokens, and versioned LocalStorage for the foundation. | [Architecture](ARCHITECTURE.md) |
| Use the designated agent roles, the installed `apple-design` skill, and Playwright for browser QA. | [Agent guide](../AGENTS.md), [design](DESIGN.md#design-skill) |

## Provisional and pending

- Unit-test tooling remains provisional. [Validation before adoption](ARCHITECTURE.md#validation-before-adoption)
- R11.3 release preparation (deployment audit, asset licensing inventory, manual device checklist, README update, and final regression verification) is complete and awaits project-owner review. [R11.3 release report](reviews/r11.3/README.md)
- R12.4 assessment correctness, persistence/recovery, and cross-viewport regression testing passed automated validation (zero defects found) and awaits formal sign-off if tracked separately from R11.2. [R12.4 review](reviews/r12.4/README.md)
- Physical webcam confirmation for the four new R12.5 AR marker cards remains open for real-device QA. [R12.5 review](reviews/r12.5/README.md)
- Formal language and pronunciation validation (including the multi-seller Bu Sari and Pak Budi dialogue turns and the four R12.5 synthesized vocabulary MP3s) and outstanding original-asset attribution and licensing (including reused `kios-buah.jpg` and `pak-budi.webp`) remain pending. [Open items](reviews/r11.1/README.md#open-items)
- Selection of additional reused learning content and assets depends on the original-project audit and a review of learning coverage.
