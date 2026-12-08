# Progress

**R11.3 · Release preparation completed (awaiting project-owner review — CONDITIONALLY READY).** Audited deployment readiness, compiled a full shipped-asset licensing inventory, created the Android/iOS physical-device release checklist, updated root `README.md` for developer onboarding, and re-verified all 8 automated regression suites on branch `r12.1-multi-seller-foundation`, preserving `main` (`811a32c`). Physical-device QA, formal Javanese language/pronunciation validation, and original-asset redistribution permissions remain open before public release. [R11.3 release report](reviews/r11.3/README.md) · [Asset inventory](reviews/r11.3/ASSET-INVENTORY.md) · [Manual device checklist](reviews/r11.3/MANUAL-DEVICE-CHECKLIST.md)

**R11.2 · Approved.** Project owner reviewed and approved the Final End-to-End QA audit across Welcome → 7-item AR → 7-question Challenge → AR-to-VR Transition → 4-scene / 11-hotspot VR → Dual-Seller Assessment → Learning Results (all 8 automated suites passed with 0 unintended console/page errors; edge-clipped VR hotspot click-drop bug fixed in `MarketExplorer.tsx`). Physical 7-card webcam/mobile audio testing and open licensing/language checks remain tracked for R11.3 / pre-release sign-off. [R11.2 QA report and captures](reviews/r11.2/README.md)

**R12.5 · Visually approved.** Human visual review approved the 7-item MindAR vocabulary expansion (`Lombok`, `Tomat`, `Gedhang`, `Brambang`, `Bawang`, `Kenthang`, `Bayem`), four matching `1080×1350` marker cards, compiled 7-target `public/assets/ar/targets.mind` (`mind-ar@1.2.5`), four normalized Javanese pronunciation MP3s, four matching produce SVGs, explicit `parsley-bunch.glb` visual stand-in mapping for Bayem (not botanically accurate spinach), and 7-item challenge/results/checkpoint updates on branch `r12.1-multi-seller-foundation`, preserving `main` (`811a32c`). [R12.5 review and captures](reviews/r12.5/README.md)

**R12.4 · Automated assessment, recovery, and cross-viewport regression checks passed (awaiting human visual review).** Verified all 8 explicit multi-seller assessment and persistence/recovery scenarios (unit + Chromium browser suites), confirmed zero production defects, and re-validated `typecheck`, `build`, `check-polish`, and `check-journey` across `1440×900`, `1280×720`, and `390×844` on branch `r12.1-multi-seller-foundation`, preserving `main` (`811a32c`). [R12.4 review and captures](reviews/r12.4/README.md)

**R12.3 · Visually approved.** Human visual review approved the compact, adaptive, bottom-centered opaque white conversation panel (zero blur, zero dimming scrim), responsive 3-column desktop / stacked mobile answer choices, inline feedback footer, and smooth desktop + portrait camera orientation toward Bu Sari and Pak Budi on branch `r12.1-multi-seller-foundation`, preserving `main` (`811a32c`). [R12.3 review and captures](reviews/r12.3/README.md)

**R12.2 · Visually approved.** Human visual review approved the unified Phosphor Bold and Fill iconography via `@phosphor-icons/react@2.1.10` (`dist/ssr/*`), 18 px choice check icons, leading back-arrows and soft-green completed seller states in `.market-guidance`, verified `kios-buah` initial camera framing (`yaw: 24, pitch: -5`), mobile (`390 × 844`) hotspot layout and Pannellum focus scroll fixes, and 11/11 hotspot verification across all 4 panoramas on branch `r12.1-multi-seller-foundation`, preserving `main` (`811a32c`). [R12.2 review and captures](reviews/r12.2/README.md)

**R12.2.1 · Visually approved.** Human visual review approved the four prepared AR vegetable GLB assets (`bawang-merah.glb` / Brambang 5-bulb shallot cluster, `bawang-putih.glb` / Bawang, `kentang.glb` / Kenthang, and optimized `parsley-bunch.glb` as visual stand-in for Bayem), updated runtime attribution and provenance records, and `markerPendingVocabulary` catalog without altering `targets.mind` on branch `r12.1-multi-seller-foundation`. [R12.2.1 review and captures](reviews/r12.2.1/README.md) · [Asset licenses](reviews/r12.2.1/ASSET-LICENSES.md)

**R12.1 · Automated validation passed.** Restored the multi-seller mission foundation on branch `r12.1-multi-seller-foundation` while keeping `main` (`811a32c`) intact. Added `Kios Buah`, Bu Sari (cabai & tomat) and Pak Budi (three bananas) transactions, independent completion, 8-turn assessment, and checkpoint persistence. Animated seller characters are cancelled; Nadia’s welcome animation is preserved. [R12.1 review](reviews/r12.1/README.md)

**R11.1 · Accepted.** The Chrome journey regression, production build, and final human visual review passed. Established the stable `main` Git baseline (`811a32c`). [Visual review](reviews/r11.1/README.md) · [Git baseline audit](GIT-BASELINE.md)

**R10 · Automated validation and human screenshot review passed.** The completed journey shows recorded outcomes and supports confirmed restart. [Review](reviews/r10/README.md)

**R09 · Automated validation and human screenshot review passed.** Preliminary language review received. Formal language validation remains pending. [Audit and evidence](reviews/r09/README.md)

**R08 · Automated validation and human screenshot review passed.** [Market evidence](reviews/r08/README.md)

**R07.3 · Automated validation and human screenshot review passed.** The reported R07.2 physical confirmation covers detection of the three original cards. [R07.3 evidence](reviews/r07.3/README.md)

**R07.2 · Automated validation passed and the operator confirmed real webcam detection for all three original cards.** [R07.2 evidence](reviews/r07.2/README.md)

**R07.1 · Human visual approval received.** Ibu’s illustrated mission briefing and its checkpoint behavior are accepted. [R07.1 screenshots and validation](reviews/r07.1/README.md)

**R06 and R06.1 · Human visual approval received.** The accepted welcome uses the supplied transparent Nadia greeting with a pause control and a static fallback. [R06.1 captures and full loop recording](reviews/r06.1/README.md)

**R05.2.1 · Complete.** Bundled Geist Sans under SIL OFL 1.1, refined heading and control weights, added oversized display tokens, and strengthened the static ambient colors. [Typography decision](DESIGN.md#typography)

**R05.2 · Conditionally approved.** Human review accepted the component geometry, layout, interactions, and architecture, with typography and ambient color assigned to R05.2.1. [Original review](reviews/r05.2/README.md)

**R05.1 · Complete.** The greenfield app has a responsive development shell, shared design tokens, and a versioned local checkpoint. The shell displays and restores the saved stage. The learner-facing screens belong to later phases.

**R04 / POC-01.5 · Complete.** Established the persistent project foundation.

**R04 / POC-02 · Archived.** The procedural blockout was visually rejected and the image-to-3D pipeline was discontinued. The [visual review](NADIA-POC-02-REVIEW.md) records the experiment. The approved [media strategy](CHARACTER.md) supersedes the blockout gate.

## R05.2.1 validation

- Chromium reported Geist as the custom font rendering actual glyphs in the playground and production shell. Both loaded the variable WOFF2 from the same origin.
- No text clipping or horizontal overflow at 1440 × 900, 1280 × 720, 390 × 844, or 320 × 640. Sampled supporting text on the ambient background measured at least 4.69:1. The focus ring measured 6.53:1 on white.
- Keyboard focus, dialog wrapping and restoration, Escape dismissal, reduced motion, feedback, audio playback, and checkpoint save and restore passed. TypeScript and the production build passed. The production playground URL still returned HTTP 404.

[1440 × 900](reviews/r05.2.1/playground-1440x900.png) · [1280 × 720](reviews/r05.2.1/playground-1280x720.png) · [Desktop full page](reviews/r05.2.1/playground-full.png) · [Dialog](reviews/r05.2.1/dialog-1440x900.png)

## R05.1 validation

- Installed the locked packages on Node.js 24.22.1. `npm run build` ran the TypeScript check and produced the Vite build. The development server and production preview started locally.
- Playwright Chromium passed at 1440 × 900, 1280 × 720, 390 × 844, and 320 × 640. Checked keyboard focus and activation, reduced motion, save and reload, restoration of a seeded later-stage checkpoint, malformed and unsupported data, and denied storage. Both servers rendered with no browser runtime errors.
- The production output includes no source or reference media. The shell boots without character assets. `assets-source/nadia/` contains a concept PNG and original MP4. These and the archived Blender work were preserved.
- Read the installed `apple-design` skill. Its location matches the Antigravity IDE’s workspace skill discovery path. [Antigravity skills documentation](https://antigravity.google/docs/skills?tab=ide#antigravity-ide-skill-locations)

## POC-01 Blender MCP · PASS

The prior read-only connectivity test in this conversation verified the configured local server. The Blender process (PID `1436` during the test) listened on `127.0.0.1:9876`. The add-on reported Blender `5.3.0`, add-on `2.0`, and protocol `17` (expected `17`).

| Check | Observed evidence |
| --- | --- |
| Tool discovery | 12 exposed tools: `get_addon_status`, `get_scene_info`, `look`, `execute_blender_code`, `search_assets`, `import_asset`, `generate_3d`, `generate_gaussian_world`, `generate_image`, `generate_video`, `disable_telemetry`, `record_trajectory_feedback`. |
| Scene query | Unsaved `Scene` in Object Mode, EEVEE, 1920 × 1080, 24 fps, frames 1–250 with current frame 0. The scene camera was `Camera`. |
| Object inspection | `Cube` at the origin was 2 × 2 × 2 with 8 vertices, 12 edges, 6 faces, and `Material`. `Camera` was a 50 mm perspective camera at (7.3589, −6.9258, 4.9583). `Light` was a 1000 W point light at (4.0762, 1.0055, 5.9039). |
| Viewport screenshot | `look` returned a 768 × 446 PNG in solid viewport mode. Visual inspection showed the cube at the grid origin, the camera wireframe to the left, and the point light above and to the right. The image was returned in the test conversation. |
| Read-only Python | `execute_blender_code` read live `bpy` data and confirmed the three object records. The read-only snapshots taken before and after capture matched exactly. |

Asset libraries and generation providers were disabled. Telemetry was off. The test exercised `get_addon_status`, `get_scene_info`, `look`, and `execute_blender_code`.

## Visual references

All three current references were inspected during R05.1 context recovery. The UI image leads interface and ambient color design. The other two references guide character identity and graphic style within their assigned roles. [Reference guide](../references/README.md)

## Pending

- Project-owner review of [R11.3](reviews/r11.3/README.md) (and R12.4 formal sign-off if tracked separately), physical-device Android Chrome / iOS Safari QA for all 7 AR cards and mobile audio/VR touch ergonomics ([manual checklist](reviews/r11.3/MANUAL-DEVICE-CHECKLIST.md)), formal Javanese language and pronunciation validation (Bu Sari, Pak Budi dialogue turns, and the 4 synthesized R12.5 MP3s), and redistribution permission confirmation for original-project assets (`kios-buah.jpg`, `pak-budi.webp`, `bu-sari.webp`, `pintu.jpg`, `lorong.jpg`, `kios-sayur.jpg`, Nadia source media, original 3 MP3s/SVGs/marker cards).

## Next milestone

Await project-owner review of [R11.3](reviews/r11.3/README.md) and complete the manual physical-device checklist and licensing/language clearances before controlled public release.
