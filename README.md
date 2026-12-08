# Pasar Basa 2.0

Pasar Basa 2.0 is a browser-based Javanese language learning adventure for middle and high school students. Learners start with Nadia’s welcome and Ibu’s shopping briefing, discover **7 market vocabulary items in AR** (MindAR + Three.js), complete a **7-question vocabulary recognition challenge**, and enter a **4-scene 360° virtual traditional market** (Pannellum) to complete two independent Javanese shopping transactions with **Bu Sari** (Kios Sayur) and **Pak Budi** (Kios Buah) before reviewing their learning results.

See [project progress](docs/PROGRESS.md) for current milestone status and [R11.3 release preparation](docs/reviews/r11.3/README.md) for release readiness details.

## Requirements

- **Node.js:** `20.19+` (on the Node 20 line) or `22.12+`
- **Browser QA (optional):** Local Google Chrome installation and Playwright (`playwright` or `PASAR_BASA_PLAYWRIGHT` pointing to an existing installation), plus the three original marker PNGs (`PASAR_BASA_MARKER_DIR`) and four R12.5 marker PNGs (`PASAR_BASA_NEW_MARKER_DIR`, optional when stored locally under `docs/reviews/r12.5/markers`)

## Install & Run Locally

```sh
npm ci --ignore-scripts
npm run dev
```

`--ignore-scripts` is used because `mind-ar@1.2.5` includes `canvas@2.11.2` in its dependency tree, whose native `node-pre-gyp` postinstall can fail on Node 24 without C++ build tooling. The browser application uses the browser Canvas API directly, and the TypeScript/Vite build and QA suites have been validated locally with install scripts disabled (always verify in your target deployment environment).

Open the local URL printed by Vite (default `http://localhost:5173/`).
- Choose **Mulai belajar** to start the journey; progress is saved locally in `localStorage` (`pasar-basa:checkpoint`) and restores on reload.

## Typecheck, Build & Preview

```sh
npm run typecheck
npm run build
npm run preview
```

`npm run build` runs `tsc --noEmit` followed by `vite build`, outputting a self-contained static site into `dist/`.

## Automated Verification Suites

Build the app and start `npm run preview` (default `http://127.0.0.1:4173`), then run the verification suites in PowerShell (see [scripts/README.md](scripts/README.md) for details):

```powershell
$env:PASAR_BASA_QA_URL = 'http://127.0.0.1:4173'
$env:PASAR_BASA_MARKER_DIR = 'C:/path/to/original/assets/markers'
$env:PASAR_BASA_NEW_MARKER_DIR = 'C:/path/to/r12.5/markers'

node scripts/check-assessment-unit.mjs
node scripts/check-ar-expansion.cjs
node scripts/check-polish.cjs
node scripts/check-assessment.cjs
node scripts/check-journey.cjs
node scripts/check-final-qa.cjs
```

> **Note:** Automated AR tests use simulated Chrome camera streams. Physical webcam and mobile Android/iOS checks are tracked separately in the [manual device checklist](docs/reviews/r11.3/MANUAL-DEVICE-CHECKLIST.md).

## Vercel Deployment

A minimal [`vercel.json`](vercel.json) is included for Vercel deployment:

- **Framework:** `vite`
- **Install Command:** `npm ci --ignore-scripts`
- **Build Command:** `npm run build` (`tsc --noEmit && vite build`)
- **Output Directory:** `dist`

Deployment workflow notes:
- **Preview Deployments:** Pull requests and feature branches (such as `feat/pasar-basa-2.0`) produce Preview Deployments when Git integration is enabled in the connected Vercel project. Test the Preview Deployment over HTTPS on mobile and desktop before merging.
- **Production Deployment:** Production updates are triggered by the project's configured production branch (normally `main`).
- **Dashboard verification:** Only the Vercel project owner can verify deployment permissions and confirm that no manual Vercel Dashboard overrides (for example, legacy `Framework: "Other"` or overridden Build/Install/Output settings from v1) supersede `vercel.json`.

## Deployment Prerequisites

- **Static HTTPS hosting:** `dist/` (~20 MB) is 100% static with zero backend services, zero `.env` variables, and zero external runtime CDNs.
- **HTTPS required for AR:** Browser camera access (`getUserMedia`) requires a secure context (`https://`, or `localhost` / `127.0.0.1` for local development).
- **Root-path assumption:** `vite.config.ts` defaults to `base: '/'` and `src/styles/app.css` loads the bundled Geist font from `/assets/fonts/geist/Geist-Variable.woff2`. Deploy at site root `/` unless both `base` and the font URL are updated together.
- **Headers & MIME types:** Ensure standard MIME types (including `application/wasm` for `.wasm`) and allow `camera=(self)` if a `Permissions-Policy` header is configured.

## Project Documentation

| Topic | Document |
| --- | --- |
| Learners, vocabulary, and reuse audit | [docs/PRODUCT.md](docs/PRODUCT.md) |
| Journey, accessibility, and recovery | [docs/UX-FLOW.md](docs/UX-FLOW.md) |
| Visual rules, iconography, and VR/dialogue design | [docs/DESIGN.md](docs/DESIGN.md) |
| Nadia's art direction and media strategy | [docs/CHARACTER.md](docs/CHARACTER.md) |
| Application architecture and engines | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Milestones and sequence | [docs/ROADMAP.md](docs/ROADMAP.md) |
| Verified outcomes and open items | [docs/PROGRESS.md](docs/PROGRESS.md) |
| Locked approvals and provisional decisions | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Final QA report (R11.2) | [docs/reviews/r11.2/README.md](docs/reviews/r11.2/README.md) |
| Release prep, asset licensing, and manual device checklist (R11.3) | [docs/reviews/r11.3/README.md](docs/reviews/r11.3/README.md) · [Asset inventory](docs/reviews/r11.3/ASSET-INVENTORY.md) · [Device checklist](docs/reviews/r11.3/MANUAL-DEVICE-CHECKLIST.md) |
| Browser validation scripts | [scripts/README.md](scripts/README.md) |

Local source archives (`assets-source/`), visual references (`references/`), and test outputs (`test-results/`) are excluded from production builds. Runtime 3D model credits live in [`public/assets/ar/ATTRIBUTION.txt`](public/assets/ar/ATTRIBUTION.txt) and bundled font terms in [`public/assets/fonts/geist/OFL.txt`](public/assets/fonts/geist/OFL.txt).
