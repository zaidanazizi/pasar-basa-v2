# R12.5 — AR Vocabulary Expansion (7 Live Items)

**Status:** Automated validation passed — awaiting human visual review (not yet approved).

## Scope

Expanded the live MindAR vocabulary experience from 3 items (`Lombok`, `Tomat`, `Gedhang`) to **7 live items**, integrating the four R12.2.1 prepared vegetable models into marker tracking, pronunciation playback, the vocabulary recognition challenge, learning results, and checkpoint persistence without modifying the VR multi-seller mission, seller dialogues, assessment rules, or Nadia’s welcome animation.

## Target & Asset Inventory (`public/assets/ar/targets.mind`)

Compiled locally with `mind-ar@1.2.5` (`Compiler` via `scripts/compile-ar-targets.cjs`, zero new dependencies). The original 3-target `targets.mind` is archived at `assets-source/r12.5-ar-expansion/targets-3-backup.mind`.

- Output file: `public/assets/ar/targets.mind` (2,968,203 bytes, 7 targets, verified with `Controller.addImageTargetsFromBuffer`)

| Index | ID | Javanese (`term`) | Indonesian (`meaning`) | 3D Model (`public/assets/ar/`) | Audio (`public/assets/ar/`) | Marker Card (`1080×1350`) | MindAR Tracking / Matching Pts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `cabai` | Lombok | Cabai | `cabai.glb` (preserved) | `cabai.mp3` (preserved) | Original `kartu-cabai.png` | 34 / 1,510 |
| 1 | `tomat` | Tomat | Tomat | `tomat.glb` (preserved) | `tomat.mp3` (preserved) | Original `Learning Card AR.png` | 43 / 1,948 |
| 2 | `pisang` | Gedhang | Pisang | `pisang.glb` (preserved) | `pisang.mp3` (preserved) | Original `kartu-pisang.png` | 51 / 2,131 |
| 3 | `bawang-merah` | Brambang | Bawang merah | `bawang-merah.glb` | `bawang-merah.mp3` | [kartu-bawang-merah.png](markers/kartu-bawang-merah.png) | 45 / 1,758 |
| 4 | `bawang-putih` | Bawang | Bawang putih | `bawang-putih.glb` | `bawang-putih.mp3` | [kartu-bawang-putih.png](markers/kartu-bawang-putih.png) | 49 / 1,731 |
| 5 | `kentang` | Kenthang | Kentang | `kentang.glb` | `kentang.mp3` | [kartu-kentang.png](markers/kartu-kentang.png) | 41 / 1,558 |
| 6 | `bayam` | Bayem | Bayam | `parsley-bunch.glb` *(visual stand-in)* | `bayam.mp3` | [kartu-bayam.png](markers/kartu-bayam.png) | 49 / 1,928 |

> [!NOTE]
> **Explicit botanical disclosure for Bayem:** `bayam` intentionally loads `parsley-bunch.glb` (Mint’s *Fresh Parsley Bunch*, CC0 1.0) as the human-approved **visual leafy-bunch stand-in** from R12.2.1. It is **not** a botanically accurate spinach model. Full 3D model provenance and licenses remain recorded in [R12.2.1 Asset Licenses](../r12.2.1/ASSET-LICENSES.md) and `public/assets/ar/ATTRIBUTION.txt`.

## New Marker Cards (`1080×1350`)

Composed to match the three original cards (`Learning Card` / `AR` header, centered watercolor/gouache botanical illustration on white, distinct rounded color pill with Indonesian label, and matching `Bahasa Jawa: <Term>` subtitle):

- [Brambang / Bawang merah card](markers/kartu-bawang-merah.png)
- [Bawang / Bawang putih card](markers/kartu-bawang-putih.png)
- [Kenthang / Kentang card](markers/kartu-kentang.png)
- [Bayem / Bayam card](markers/kartu-bayam.png)

## Audio Pronunciation

- Files added: `public/assets/ar/bawang-merah.mp3` (“Brambang”), `bawang-putih.mp3` (“Bawang”), `kentang.mp3` (“Kenthang”), `bayam.mp3` (“Bayem”).
- Format matches existing MP3s (`cabai.mp3`, `tomat.mp3`, `pisang.mp3`): single-word Javanese pronunciation, `48000 Hz`, mono, `64 kb/s` MP3, loudness-normalized via `ffmpeg`.
- Source note: generated via Javanese TTS (`tl=jv`) and auditory-checked during R12.5; formal native-speaker Javanese pronunciation validation remains pending alongside the overall language review.

## Application & UX Updates

- **Vocabulary & Session (`src/features/ar/vocabulary.ts`, `session.ts`)**: Promoted all 7 items into `vocabulary` with explicit `model` filenames (`bayam` loads `parsley-bunch.glb`). Updated dev-only `src/playground/ar-models/ArModels.tsx` to read `expandedVocabulary` and mark all 7 active.
- **AR Discovery (`CameraScreen.tsx`, `camera.css`)**: Updated completion copy to `Tujuh kosakata sudah dipelajari`; tuned `.ar-word-panel .ui-vocabulary-word h2` sizing (`clamp(2.15rem, 3.2vw, 2.85rem)`) so longer 8-character words (`Brambang`, `Kenthang`) sit cleanly with balanced padding inside the side panel.
- **Vocabulary Challenge (`VocabularyChallenge.tsx`, `camera.css`)**: Expanded to 7 questions with deterministic 3-choice sets per question (`challengeChoices`, e.g., contrasting *Bawang merah* and *Bawang putih* for *Brambang* and *Bawang*), stacking cleanly into 1 column on narrow mobile viewports (`<= 30rem`) with zero overflow.
- **Transition & Checkpoint (`App.tsx`, `MarketTransition.tsx`, `checkpoint.ts`)**: Replaced hardcoded `correct === 3` check with `vocabulary.length`; updated transition copy to `tujuh kosakata` while keeping Ibu’s 3-item VR shopping list unchanged. Verified legacy 3-item checkpoints safely route back to AR discovery with `3 dari 7` preserved and zero duplicate progress.
- **Learning Results (`LearningResults.tsx`, `results.css`, `public/assets/produce/*.svg`)**: Added four matching produce SVGs (`bawang-merah.svg`, `bawang-putih.svg`, `kentang.svg`, `bayam.svg`) and arranged `.results-recap dl` in a balanced 2-column grid (with `Gedhang` ngoko/krama note spanning full width) so all 7 items and `Belajar lagi` remain comfortably above the fold at `1440×900`, `1280×720`, and `390×844`.

## Automated Validation

All checks passed against the production build (`npm run build` + `vite preview`):

- `npm run typecheck` — PASS
- `npm run build` — PASS
- `node scripts/check-assessment-unit.mjs` — PASS (8/8 groups)
- `node scripts/check-ar-expansion.cjs` — PASS (7/7 checks; report: [ar-expansion-report.json](ar-expansion-report.json))
- `node scripts/check-polish.cjs` — PASS
- `node scripts/check-assessment.cjs` — PASS (9/9 multi-seller & cross-viewport checks)
- `node scripts/check-journey.cjs` — PASS (full 7-marker perfect + retry journeys, both sellers, reload/recovery, legacy & corrupt checkpoint checks)

## Visual Captures

### Live Simulated AR Detection (4 New Items + 7/7 Completion)
- [Brambang AR (1440×900)](ar-brambang-1440x900.png)
- [Bawang AR (1440×900)](ar-bawang-1440x900.png)
- [Kenthang AR (1440×900)](ar-kenthang-1440x900.png)
- [Bayem AR — parsley-bunch.glb stand-in (1440×900)](ar-bayem-1440x900.png)
- [AR 7/7 complete desktop (1440×900)](ar-complete-7of7-1440x900.png)
- [AR 7/7 complete mobile (390×844)](ar-complete-7of7-390x844.png)

### 7-Item Challenge & Results
- [Challenge Brambang desktop (1280×720)](challenge-brambang-1280x720.png)
- [Challenge Brambang mobile (390×844)](challenge-brambang-390x844.png)
- [Learning Results 7 items (1440×900)](results-7items-1440x900.png)
- [Learning Results 7 items (1280×720)](results-7items-1280x720.png)
- [Learning Results 7 items (390×844)](results-7items-390x844.png)

## Open / Pending Items

1. **Human visual review** of the 4 new marker cards, AR detections, 7-item challenge, and 7-item results screenshots.
2. **Physical webcam test** with printed/displayed copies of the 4 new cards alongside the 3 original cards (automated verification used simulated Chrome camera streams).
3. **Formal Javanese pronunciation review** of the 4 synthesized MP3 files (`bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3`) alongside existing language review items.
4. **Bayem 3D model replacement** remains optional future work if a botanically accurate lightweight spinach GLB becomes available.
