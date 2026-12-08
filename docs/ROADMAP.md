# Roadmap

The milestone names below are the project sequence. See [progress](PROGRESS.md) for verified completion and pending work.

| Milestone | Scope |
| --- | --- |
| R00 | Product Definition |
| R01 | Design Constitution |
| R02 | Character Art Direction |
| R03 | Screen and Interaction Specification |
| R04 | Technical Proof of Concept |
| R05 | Greenfield Foundation |
| R06 | Character Media and Welcome |
| R07 | AR Learning |
| R08 | VR Exploration |
| R09 | Shopping Mission |
| R10 | Journey Integration |
| R11.1 | Final Visual and Interaction Polish |
| R12.1 | Multi-Seller Mission Foundation |
| R12.2 | Global Iconography and VR Hotspots |
| R12.2.1 | AR Vegetable Asset Expansion |
| R12.3 | Bottom Dialogue Experience |
| R12.4 | Assessment and Regression Testing |
| R12.5 | AR Vocabulary Expansion |
| R11.2 | Final End-to-End QA |
| R11.3 | Release Preparation |

## Foundation

**R04 / POC-01.5 · Persistent Project Foundation.** Established documentation, directory structure, and approved visual references.

## R05 foundation

**R05.1 · Greenfield Application Foundation.** Establish the shell, design tokens, checkpoint handling, and build commands.

**R05.2 · Visual Component Playground.** Human review accepted the component foundation. R05.2.1 completed the requested typography and ambient refinement.

## R06 welcome

**R06 and R06.1 · Character Media and Welcome.** Human visual approval received for the welcome and updated transparent greeting. [R06.1 visual review](reviews/r06.1/README.md)

## R07 AR learning

**R07.1 · Mission Briefing.** Human visual approval received for Ibu’s illustrated shopping request. [Briefing review](reviews/r07.1/README.md)

**R07.2 · Camera Permission and AR Engine Foundation.** Automated checks passed. The operator confirmed real webcam detection of all three original cards. [Audit and webcam procedure](reviews/r07.2/README.md)

**R07.3 · AR Vocabulary Discovery.** Automated validation and human screenshot review passed. Minor AR visual polish is deferred to R11. [Review](reviews/r07.3/README.md)

## R08 market exploration

**R08 · Immersive VR Market Exploration.** Automated validation and human screenshot review passed. [Review](reviews/r08/README.md)

**R09 · Seller Dialogue and Shopping Mission.** Automated validation and human screenshot review passed. Preliminary language review received. [Review](reviews/r09/README.md)

**R10 · Learning Results and Journey Integration.** Automated validation and human screenshot review passed. [Review](reviews/r10/README.md)

**R11.1 · Final Visual and Interaction Polish.** Automated validation and final human visual review passed. Established the stable `main` Git baseline (`811a32c`). [Review](reviews/r11.1/README.md) · [Baseline audit](GIT-BASELINE.md)

## R12 multi-seller and visual experience

Animated seller character production is cancelled and removed from the roadmap. Do not generate, model, rig, or animate Bu Sari or Pak Budi, and do not introduce seller WebM animations or character rendering dependencies. Preserve Nadia’s existing welcome animation. The semi-game feel comes from immersive panorama navigation, meaningful hotspots, and contextual conversations.

**R12.1 · Multi-Seller Mission Foundation.** Restore two distinct market transactions — Bu Sari at Kios Sayur (cabai and tomat) and Pak Budi at Kios Buah (three bananas) — with seller-specific dialogue, four-scene panorama navigation, independent transaction completion, assessment, and checkpoint persistence. No animated NPC preparation.

**R12.2 · Global Iconography and VR Hotspots.** Replace thin angular icons with soft rounded, heavier-weight iconography (evaluating Phosphor Icons Bold and Fill as one unified family) and redesign VR navigation and forest-green conversation hotspots with explicit labels, clear affordances, and completed states at verified panorama coordinates.

**R12.2.1 · AR Vegetable Asset Expansion.** Prepare, optimize, attribute, and register four additional AR vegetable models — Brambang (`bawang-merah.glb`), Bawang (`bawang-putih.glb`), Kenthang (`kentang.glb`), and Bayem (`parsley-bunch.glb`, parsley visual stand-in) — with a dev-only render verification harness while keeping the compiled three-marker `targets.mind` workflow intact until new markers and pronunciation audio are ready. [Review and captures](reviews/r12.2.1/README.md) · [Asset licenses](reviews/r12.2.1/ASSET-LICENSES.md)

**R12.3 · Bottom Dialogue Experience.** Replace the side seller panel with a compact, adaptive bottom-centered opaque white conversation panel that preserves seller and panorama visibility without full-screen dimming or backdrop blur, orients the camera smoothly toward the verified seller position, and uses responsive horizontal/stacked answer choices with full keyboard accessibility. [Review and captures](reviews/r12.3/README.md)

**R12.4 · Assessment and Regression Testing.** Validate multi-seller first-attempt accuracy, completion rules, persistence, recovery, and cross-viewport regressions across the updated experience. [Review and captures](reviews/r12.4/README.md)

**R12.5 · AR Vocabulary Expansion.** Expand the live MindAR vocabulary journey from 3 to 7 items by creating matching marker cards for Brambang, Bawang, Kenthang, and Bayem, compiling the 7-target `targets.mind` file, adding Javanese pronunciation MP3s and produce SVGs, connecting each marker to its GLB (`parsley-bunch.glb` as documented visual stand-in for Bayem), and updating the 7-item challenge, results, checkpoint, and regression suites. [Review and captures](reviews/r12.5/README.md)

## R11 release closure

**R11.2 · Final End-to-End QA.** Approved by project owner. Full automated end-to-end QA passed across the 7-item AR and multi-seller VR journey (edge-clipped VR hotspot click-drop bug fixed); physical-device and licensing/language items carried into R11.3. [QA report and captures](reviews/r11.2/README.md)

**R11.3 · Release Preparation.** Deployment readiness audit, shipped-asset licensing inventory, manual Android/iOS device checklist, README onboarding update, and final regression verification. [Release report](reviews/r11.3/README.md)

## Archived character experiment

**R04 / POC-02 · Nadia Character Blockout.** The procedural experiment was visually rejected. Preserve its source and review as history. R06 uses the approved prerendered and static media strategy. [Character](CHARACTER.md)
