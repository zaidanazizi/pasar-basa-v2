# R11.3 — Shipped Asset & Licensing Inventory

This inventory covers every runtime asset shipped under `public/assets/` plus the R12.5 marker cards and production npm dependencies. No license or permission has been fabricated or assumed from public accessibility.

**Status legend:**
- **verified** — Explicit license text or source-page license evidence is present in the repository or archived source records, and required attribution is retained.
- **needs confirmation** — Origin is known (e.g., original Pasar Basa academic project or supplied character media), but explicit redistribution/public-release permission or formal third-party clearance is not yet documented.
- **unknown** — Origin and/or underlying copyright terms could not be verified from checked files.

## 1. VR Market Panoramas & Seller Portraits (`public/assets/market/`)

| Asset Path | Size (B) | Origin / Source | License / Permission Evidence | Attribution Requirements | Status |
| --- | ---: | --- | --- | --- | --- |
| `public/assets/market/kios-buah.jpg` | 1,821,600 | Copied byte-for-byte from original Pasar Basa workspace (`assets/panorama/kios-buah.jpg`). Shows real market stall and identifiable people. | No license file or redistribution notice located in original repo (`README.md` only lists asset filenames). | Confirm photographer/project-team rights and privacy/likeness consent before public hosting. | **needs confirmation** |
| `public/assets/market/pak-budi.webp` | 76,944 | Copied byte-for-byte from original Pasar Basa workspace (`assets/pak-budi.webp`). | No license file or creator attribution located in original repo. | Confirm creator/team ownership and redistribution permission before public release. | **needs confirmation** |
| `public/assets/market/bu-sari.webp` | 79,152 | Copied from original Pasar Basa workspace (`assets/bu-sari.webp`). | No license file or creator attribution located in original repo. | Confirm creator/team ownership and redistribution permission before public release. | **needs confirmation** |
| `public/assets/market/pintu.jpg` | 1,651,977 | Copied from original Pasar Basa workspace (`assets/panorama/pintu.jpg`). Shows real market and identifiable people. | No license file or redistribution notice located in original repo. | Confirm photographer/team rights and privacy/likeness consent before public hosting. | **needs confirmation** |
| `public/assets/market/lorong.jpg` | 2,111,978 | Copied from original Pasar Basa workspace (`assets/panorama/lorong.jpg`). Shows real market and identifiable people. | No license file or redistribution notice located in original repo. | Confirm photographer/team rights and privacy/likeness consent before public hosting. | **needs confirmation** |
| `public/assets/market/kios-sayur.jpg` | 2,278,969 | Copied from original Pasar Basa workspace (`assets/panorama/kios-sayur.jpg`). Shows real market and identifiable people. | No license file or redistribution notice located in original repo. | Confirm photographer/team rights and privacy/likeness consent before public hosting. | **needs confirmation** |

## 2. AR 3D Vegetable Models (`public/assets/ar/*.glb`)

Runtime attribution notice ships at [`public/assets/ar/ATTRIBUTION.txt`](../../../public/assets/ar/ATTRIBUTION.txt) (detailed provenance in [`docs/reviews/r12.2.1/ASSET-LICENSES.md`](../r12.2.1/ASSET-LICENSES.md)).

| Asset Path | Size (B) | Origin / Source | License / Permission Evidence | Attribution Requirements | Status |
| --- | ---: | --- | --- | --- | --- |
| `public/assets/ar/cabai.glb` | 1,419,864 | *chilli pepper* by `wise4x` (Sketchfab), copied byte-for-byte from original repo. | **CC BY 4.0** — embedded GLB provenance verified in R07.2. | Required: author (`wise4x`), title, Sketchfab URL, CC BY 4.0 link (present in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/tomat.glb` | 1,923,032 | *Tomato* by `Claudiu` (Sketchfab), copied byte-for-byte from original repo. | **CC BY 4.0** — embedded GLB provenance verified in R07.2. | Required: author (`Claudiu`), title, Sketchfab URL, CC BY 4.0 link (present in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/pisang.glb` | 1,877,080 | *Banana* by `Lassi Kaukonen` (Sketchfab), copied byte-for-byte from original repo (Draco-compressed). | **CC BY 4.0** — embedded GLB provenance verified in R07.2. | Required: author (`Lassi Kaukonen`), title, Sketchfab URL, CC BY 4.0 link (present in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/bawang-putih.glb` | 340,980 | *Garlic* by `vinish.dev` (`vinish.dev/free-3d-models/vegetables`), unmodified. | **CC BY 4.0** — verified on both source webpage and embedded GLB `asset.copyright` / `asset.extras`. | Required: `"Garlic" by vinish.dev`, source URL, CC BY 4.0 link (present in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/kentang.glb` | 133,948 | *Potatoes* by `vinish.dev` (`vinish.dev/free-3d-models/vegetables`), unmodified. | **CC BY 4.0** — verified on both source webpage and embedded GLB `asset.copyright` / `asset.extras`. | Required: `"Potatoes" by vinish.dev`, source URL, CC BY 4.0 link (present in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/bawang-merah.glb` | 147,968 | Derivative of *Brown Shallot* from Mint (`mint.gg/free-3d-models/brown-shallot`): 5-bulb instanced cluster, red-purple papery recolor, Draco-compressed. | **CC0 1.0 Universal** — verified on archived Mint webpage HTML (`brown-shallot.html`); GLB binary has no embedded copyright field. | None required under CC0 1.0 (voluntarily credited with modifications in `ATTRIBUTION.txt`). | **verified** |
| `public/assets/ar/parsley-bunch.glb` | 221,844 | Derivative of *Fresh Parsley Bunch* from Mint (`mint.gg/free-3d-models/fresh-parsley-bunch`): simplified, texture-resized, Draco-compressed. **Explicitly documented visual stand-in for Bayem (botanically parsley, not spinach).** | **CC0 1.0 Universal** — verified on archived Mint webpage HTML (`fresh-parsley-bunch.html`); GLB binary has no embedded copyright field. | None required under CC0 1.0 (voluntarily credited with modifications & stand-in note in `ATTRIBUTION.txt`). | **verified** |

## 3. AR Targets, Marker Cards & Pronunciation Audio

| Asset Path | Size (B) | Origin / Source | License / Permission Evidence | Attribution Requirements | Status |
| --- | ---: | --- | --- | --- | --- |
| `public/assets/ar/targets.mind` | 2,968,203 | Compiled locally (`mind-ar@1.2.5`) from 3 original marker PNGs (indices 0–2) + 4 R12.5 marker PNGs (indices 3–6). | Inherits underlying rights of the 3 original marker cards (no license notice found in original repo) and the 4 R12.5 generated illustrations. | Confirm rights for the 3 original marker card illustrations (`kartu-cabai.png`, `Learning Card AR.png`, `kartu-pisang.png`). | **needs confirmation** |
| `docs/reviews/r12.5/markers/kartu-*.png` (4 cards) | ~2.12 MB total | Created in R12.5 (AI-generated watercolor/gouache produce illustrations composited onto `1080×1350` cards). Not shipped in `dist/`; printable QA/distribution cards. | Project-generated assets for Pasar Basa 2.0. | Confirm project policy on AI-generated educational card artwork before public print distribution. | **needs confirmation** |
| `public/assets/ar/cabai.wav`, `tomat.wav`, `pisang.wav`, `bawang-merah.wav`, `bawang-putih.wav`, `kentang.wav`, `bayam.wav` | 480,560 total | Manual Google AI Studio Gemini TTS (voice: `Zephyr`) archived in `assets-source/r12.5-ar-expansion/audio-approved/ar/`; PCM signed 16-bit LE, `24000 Hz`, mono WAV with embedded `C2PA` provenance chunk. Replaces all 7 superseded `public/assets/ar/*.mp3` files (including temporary R12.5 Google Translate TTS). | Generated via Google AI Studio Gemini TTS; public redistribution / AI-output licensing terms require project-owner confirmation before unrestricted public release. | Retain `C2PA` provenance / confirm Gemini TTS terms before public release. | **needs confirmation** |
| `public/assets/market/audio/bu-sari-t0.wav`..`t3.wav`, `pak-budi-t0.wav`..`t3.wav` (8 files) | 1,174,720 total | Manual Google AI Studio Gemini TTS (voices: `Kore` for Bu Sari, `Charon` for Pak Budi) archived in `assets-source/r12.5-ar-expansion/audio-approved/market/`; PCM signed 16-bit LE, `24000 Hz`, mono WAV with embedded `C2PA` provenance chunk. | Generated via Google AI Studio Gemini TTS; public redistribution / AI-output licensing terms require project-owner confirmation before unrestricted public release. | Retain `C2PA` provenance / confirm Gemini TTS terms before public release. | **needs confirmation** |
| `public/assets/audio/game-bgm.m4a` | 2,741,843 | Copied byte-identically from `assets-source/r12.5-final-polish/audio/game-bgm.mp3` (verified MP4/M4A `ftyp` container, AAC-LC, `44100 Hz`, stereo, ~128 kb/s, `169.21 s`). | Supplied project background music; no standalone license text located in repository. | Confirm creator/license clearance before unrestricted public release. | **needs confirmation** |
| `public/assets/audio/market-ambience.m4a` | 2,105,946 | Copied byte-identically from `assets-source/r12.5-final-polish/audio/market-ambience.mp3` (verified MP4/M4A `ftyp` container, AAC-LC, `44100 Hz`, stereo, ~128 kb/s, `130.08 s`). | Supplied project traditional-market ambience track; no standalone license text located in repository. | Confirm creator/license clearance before unrestricted public release. | **needs confirmation** |

## 4. Character Media, Produce Icons & Typography

| Asset Path | Size (B) | Origin / Source | License / Permission Evidence | Attribution Requirements | Status |
| --- | ---: | --- | --- | --- | --- |
| `public/assets/nadia/welcome.webm` & `welcome-poster.webp` | 1,427,445 total | Derived in R06.1 from project-supplied Nadia character media (`assets-source/nadia/`). | Supplied directly by project team; no standalone license text in repository. | Confirm project ownership / redistribution rights for supplied Nadia media. | **needs confirmation** |
| `public/assets/produce/cabai.svg`, `tomat.svg`, `pisang.svg` | 2,106 total | Minimal vector produce icons created/adapted from original Pasar Basa briefing illustrations (R07.1). | No separate license notice located for original illustrations. | Confirm project-team authorship/ownership. | **needs confirmation** |
| `public/assets/produce/bawang-merah.svg`, `bawang-putih.svg`, `kentang.svg`, `bayam.svg` | 4,282 total | Original inline vector SVGs authored directly in Pasar Basa 2.0 (R12.5). | Project-authored source code/SVG. | None beyond project license. | **verified** |
| `public/assets/fonts/geist/Geist-Variable.woff2` | 69,760 | Vercel Geist Sans variable font, bundled locally with `public/assets/fonts/geist/OFL.txt`. | **SIL Open Font License 1.1** — full license text ships at `public/assets/fonts/geist/OFL.txt`. | Keep `OFL.txt` distributed with the font (already shipped in `public/assets/fonts/geist/`). | **verified** |

## 5. Runtime npm Dependencies (`package.json`)

All 6 runtime dependencies are standard open-source packages pinned in `package.json` / `package-lock.json` (MIT / Apache-2.0 / BSD-style licenses):
- `react@19.2.x`, `react-dom@19.2.x` (MIT)
- `three@0.160.1` (MIT) + bundled Draco WASM decoder (Apache-2.0)
- `mind-ar@1.2.5` (MIT)
- `pannellum@2.5.7` (MIT)
- `@phosphor-icons/react@2.1.10` (MIT)
