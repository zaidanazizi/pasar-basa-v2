# Architecture

## Adopted foundation

React and React DOM render the learning entry. Vite and TypeScript provide development, type checking, and builds. Tailwind uses its Vite plugin and maps selected utilities to the project’s [semantic tokens](../src/styles/tokens.css).

| Location | Responsibility |
| --- | --- |
| `src/app/` | Read the saved stage, render the active screen, and persist explicit transitions. |
| `src/components/ui/` | Shared buttons, surfaces, dialog, vocabulary, progress, answer feedback, audio, and utility states. |
| `src/features/journey/` | Ordered stage identifiers, versioned LocalStorage, and the minimal stage boundary. |
| `src/features/welcome/` | Welcome content and native Nadia greeting with poster fallback. |
| `src/features/briefing/` | Shopping request, illustrated list, and briefing controls. |
| `src/features/ar/` | Camera preparation, explicit stream ownership, and a lazily loaded MindAR controller with a Three.js renderer. |
| `src/features/market/` | Market transition, audited scene and hotspot mappings, and the lazy Pannellum viewer. |
| `src/features/results/` | Completion recap, first-attempt metrics, and confirmed session restart. |
| `src/styles/` | Semantic tokens and shared foundation and learning styles. |
| `playground/index.html` and `src/playground/` | Independent development entry and local review examples and media. |
| `public/assets/` | Browser-ready assets. References, original videos, and Blender source stay in their source directories. |

The version 1 checkpoint accepts optional `completedVocabulary` and `correctVocabulary` fields. Older records still restore. The decoder filters unknown and duplicate IDs, bounds the question count, and returns incomplete challenge records to camera preparation. Both camera stages restore with the camera off. Only vocabulary confirmation saves an item. Correct answers save the next question. Future-version records stay intact while the learner can proceed in memory. [Recovery rules](UX-FLOW.md#progress-and-recovery)

Camera activation owns one abortable attempt and mounts no automatic camera effect. The screen releases tracks on exit, cancellation, or page hide, including a stream that arrives after cancellation. The tracking session owns fetches, the worker, model resources, decoder, renderer, resize observer, watchdog, and draw loop. It uses the pinned MindAR browser controller directly so the app owns camera errors and loads compiled target bytes with normal `fetch` rejection. [R07.2 audit and lifecycle](reviews/r07.2/README.md)

The AR screen keeps a stable active vocabulary panel independent of MindAR visibility events. Each model rotates and scales on a local pivot under its original marker anchor. The challenge stops the session before changing stages. [R07.3 review](reviews/r07.3/README.md)

The optional version 1 `marketScene` and `marketHelpSeen` fields persist successful panorama loads across the four-scene tour (`pintu`, `lorong`, `kios-sayur`, `kios-buah`) and first tutorial display. An unknown scene falls back to the entrance. The market uses one Pannellum viewer at a time. The screen owns panorama fetch cancellation, load and error subscriptions, resize observation, viewer teardown, and blob URL cleanup. [R08 audit and review](reviews/r08/README.md)

The optional version 1 `mission` field stores the active seller (`bu-sari` or `pak-budi`) and per-seller turn and ordered choice histories under `mission.sellers`. Completed item IDs (`cabai`, `tomat`, `pisang`), completed sellers, per-turn first-attempt outcomes across all eight dialogue turns, and overall mission completion (requiring both Bu Sari and Pak Budi transactions to finish) are derived from valid choices. The decoder disregards inconsistent summaries, reconstructs each seller’s valid turn prefix, and safely resets incompatible legacy or malformed mission payloads without crashing. The seller panel uses the existing market viewer instance and makes the panorama inert while open. [R09 audit and review](reviews/r09/README.md)

R10 adds optional `vocabularyAttempts` to record each challenge choice. The earlier `correctVocabulary` counter remains the resume position. The results screen derives first-attempt accuracy from the first validly recorded choice for every question or turn. Missing or uncertain history shows an unavailable state. Confirmed restart removes only the journey checkpoint and preserves unrelated storage. An unsupported version remains protected. [R10 review](reviews/r10/README.md)

Vite serves the independent `/playground/` HTML entry during development. The production build starts from the root `index.html` only. The welcome and journey boundary do not import playground code or media. The playground uses local React state and leaves checkpoint storage to the app. [Playground review](reviews/r05.2/README.md)

## Future integration candidates

Add features as their milestones require them. Evaluate each integration with its own assets and accessibility requirements.

| Area | Candidate |
| --- | --- |
| Motion | CSS motion, with additional animation libraries only when justified |
| Iconography | Adopted `@phosphor-icons/react@2.1.10` (MIT, zero transitive dependencies) via direct `dist/ssr/*` Bold and Fill imports behind `src/components/ui/Icon.tsx` (+9.69 kB gzip) |
| Character media | Preserve Nadia’s existing welcome video/fallback only; animated seller characters and seller WebM/rendering dependencies are cancelled |
| Testing | Playwright for browser QA. Vitest remains a unit-test candidate. |

## Validation before adoption

- Audit existing markers and panoramas for compatibility. Validate camera permission, marker recognition in arbitrary order, and recovery in the desktop browser. Verify panorama loading, navigation, and accessible interaction in the market.
- Verify that completed vocabulary and later mission progress survive camera and panorama failures when those features are implemented.
- Measure character prerender size and loading behavior before settling format, resolution, or animation. Validate the target viewports, keyboard behavior, and reduced motion with Playwright.
