# R11.1 final visual and interaction polish

**Automated validation and final human visual review passed.** The [stable Git baseline audit](../../GIT-BASELINE.md) identifies local-only captures. Links to historical evidence and marker-visible captures resolve in the original workspace.

## Changes

- Suppressed the focus outline only on non-interactive headings with `tabindex="-1"`. Programmatic focus still reaches the screen and seller headings. Keyboard controls and the interactive panorama retain visible focus.
- Centered the AR scanning prompt and added four static corner brackets. They sit above the existing camera plane, accept no input, and do not change marker tracking. After three confirmations, a single completion panel pairs the message with **Mulai tantangan**.
- Used the existing feedback palette and a check icon on selected correct challenge and dialogue answers. Incorrect responses retain their border and explanation. Assessment and retry rules remain intact.
- Enlarged completion values in results, kept first-attempt accuracy subordinate, added the briefing produce illustrations to the recap, and kept the restart action within the 1280 × 720 viewport.
- Reviewed welcome scale, spacing, and pause placement, and checked AR and VR circular controls and readable VR destination labels. The accepted welcome composition, viewer geometry, hotspot coordinates, and panorama imagery needed no further adjustment.

## Before and after

| Stage | Before | R11.1 |
| --- | --- | --- |
| Welcome | [Approved](../r06.1/welcome-1440x900.png) | [1440 × 900](welcome.png) · [1280 × 720](welcome-1280x720.png) · [390 × 844](welcome-390x844.png) |
| Briefing | [R07.1](../r07.1/briefing-1440x900.png) | [Briefing](briefing.png) |
| Camera preparation | [R07.2](../r07.2/camera-1440x900.png) | [Preparation](camera-preparation.png) |
| AR discovery | [Scanning](../r07.3/scanning-1440x900.png) · [Completed](../r07.3/completed-390x844.png) | [Scanning guide](scanning.png) · [Detected word](discovery.png) · [Completed](ar-complete.png) |
| Vocabulary challenge | [Correct](../r07.3/challenge-correct-1280x720.png) | [Incorrect](challenge-incorrect-1280x720.png) · [Correct](challenge-correct-1280x720.png) · [Correct, narrow](challenge-correct-390x844.png) |
| Market | [Introduction](../r08/transition-1440x900.png) · [Entrance](../r08/entrance-1440x900.png) | [Introduction](market-transition.png) · [Entrance](market-entrance.png) · [Corridor](market-corridor.png) · [Vegetable stall](market-stall.png) |
| Seller dialogue | [Initial](../r09/dialogue-1280x720.png) · [Correct](../r09/correct-1280x720.png) | [Initial](seller-dialogue.png) · [Correct](answer-feedback.png) · [Mission complete](mission-complete.png) |
| Results | [R10 at 1280 × 720](../r10/perfect-1280x720.png) | [1440 × 900](perfect-1440x900.png) · [1280 × 720](perfect-1280x720.png) · [390 × 844](retry-390x844.png) · [Unavailable data](legacy-390x844.png) |

## Regression evidence

Production Chrome completed the full journey twice, with the real MindAR, Three.js, and Pannellum engines and original markers fed through a simulated camera stream. Verified explicit activation and denied permission recovery, all three marker-to-model mappings, loss and reacquisition, pronunciation playback and retry after an injected failure, duplicate prevention, and camera and AR canvas cleanup before the challenge. Verified correct and incorrect answers, two-way panorama navigation and restoration, seller entry and retries, accurate results after reload, restart cancellation and confirmation, and panorama teardown. Perfect results showed 3/3 and 5/5 first attempts. The retry session showed 2/3 and 4/5.

Chrome separately verified welcome autoplay and loop flags, pause and resume, media failure fallback, reduced-motion welcome and panorama, help dismissal, heading focus without outlines, and visible keyboard focus on controls. Results fit the requested viewport widths with the restart action visible. TypeScript and production build passed with the existing MindAR externalization and chunk-size warnings. The production playground returned 404. No R11.1 physical webcam or manual playtest result was reported.

## Open items

Formal language validation remains pending after the preliminary review. Confirm the regional spelling and register, the adapted banana order, and the combined total phrasing. Panorama, source card and pronunciation, and seller portrait and dialogue recording attribution or licensing remain unresolved in the checked sources. [AR asset audit](../r07.2/README.md#original-project-audit) · [Panorama audit](../r08/README.md#original-asset-audit) · [Seller asset audit](../r09/README.md#original-learning-content) · [Language follow-up](../r10/README.md#language-follow-up)

The stall’s nadir distortion is visible in the original asset. Browser validation used Chrome and viewport emulation for narrow screens.

## Modified files and Git status

Updated `src/styles/app.css`, `src/styles/learning-ui.css`, `src/features/ar/CameraScreen.tsx`, `src/features/ar/camera.css`, `src/features/ar/VocabularyChallenge.tsx`, `src/features/market/SellerPanel.tsx`, `src/features/market/market.css`, `src/features/results/LearningResults.tsx`, and `src/features/results/results.css`. Updated project design, decisions, roadmap, progress, and the R10 review status.

The original project was read only. Engine versions, packages, and learning assets remain unchanged. Greenfield is untracked on `master` with nothing staged, committed, or pushed.
