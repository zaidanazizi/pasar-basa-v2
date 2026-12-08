# R11.3 — Release Preparation Report

**Status:** Release preparation completed — **awaiting project-owner review (not yet approved).**
**Verdict:** **CONDITIONALLY READY** (for controlled/internal HTTPS staging release; blocked from unrestricted public release until physical-device QA, licensing confirmations, and formal Javanese language/pronunciation review are completed).

- **Branch:** `r12.1-multi-seller-foundation` (stable `main` baseline `811a32c` preserved; no commits, pushes, or branch switches)
- **Approved baseline:** R05–R11.1, R12.1–R12.5, and R11.2 (Final End-to-End QA approved by project owner)

---

## 1. Deployment Readiness Audit

Audited `package.json`, `vite.config.ts`, `index.html`, `src/` runtime asset paths, camera permission guards, and `dist/` build output without modifying hosting configuration or deploying.

| Check | Finding | Action / Requirement |
| --- | --- | --- |
| **Node & scripts (`package.json`)** | `engines.node: "^20.19.0 \|\| >=22.12.0"`. Clean scripts: `dev`, `typecheck`, `build` (`npm run typecheck && vite build`), `preview`. All 6 runtime dependencies (`react`, `react-dom`, `three@0.160.1`, `mind-ar@1.2.5`, `pannellum@2.5.7`, `@phosphor-icons/react@2.1.10`) are locked in `package-lock.json`. | Use `npm ci --ignore-scripts && npm run build` in CI/CD. |
| **Vite config & base path (`vite.config.ts`)** | `appType: 'mpa'`, no explicit `base` (defaults to root `'/'`). Dev `server.fs.deny` blocks `.env*`, keys, `.git`, `references/`, and `assets-source/`. `/playground/` is excluded from production `dist/` (returns HTTP 404). | **Deploy at site root (`/`)** (e.g., Vercel, Netlify, Cloudflare Pages, or static HTTPS root). |
| **Asset paths** | All JS/TSX runtime fetches use `${import.meta.env.BASE_URL}assets/...`. **Exception:** `src/styles/app.css:17` uses root-absolute `url("/assets/fonts/geist/Geist-Variable.woff2")`. | Root-domain hosting works out of the box. If subpath hosting (e.g. `/pasar-basa/`) is ever needed, update both `vite.config.ts` `base` and `app.css:17` together. |
| **Build output (`dist/`)** | Pure static output: **~19.97 MB** (`20,943,452` B) total (panoramas ~7.9 MB, 7 GLBs ~6.1 MB, `targets.mind` ~3.0 MB, Nadia media ~1.4 MB, JS/CSS/WASM ~2.2 MB). Lazy AR chunk `session-*.js` (`1,599 kB` raw / `418 kB` gzip) loads only on AR activation. | No backend server required. Configure standard static compression (Brotli/gzip) and immutable caching for `/assets/*` hashed bundles. |
| **HTTPS & camera permissions** | `src/features/ar/camera.ts` enforces `window.isSecureContext && navigator.mediaDevices?.getUserMedia`. Plain HTTP outside `localhost`/`127.0.0.1` gracefully falls back to the `unsupported` recovery notice. | **HTTPS is mandatory** for all staging/production deployments. If sending `Permissions-Policy`, allow `camera=(self)`. |
| **Environment variables & secrets** | Zero runtime environment variables, zero API keys, zero external runtime CDNs. All assets (fonts, MindAR, Three.js, Draco WASM, Pannellum, GLBs, audio, panoramas) are self-hosted same-origin. | No `.env` setup required to build or deploy. |
| **MIME types** | App loads `.wasm`, `.glb`, `.mind`, `.webm`, `.webp`, `.woff2`, `.mp3`, `.jpg`, `.svg`. | Standard static hosts (Vercel, Netlify, Cloudflare Pages, Nginx) serve these correctly; verify `.wasm` = `application/wasm` on custom servers. |

### Expected Controlled Deployment Procedure (Static HTTPS Host)
1. Confirm Node.js `20.19+` or `22.12+`.
2. Run `npm ci --ignore-scripts` and `npm run build`.
3. Publish `dist/` to the root (`/`) of an HTTPS static host (no backend runtime or `.env` variables required).
4. Verify `/playground/` returns HTTP 404 and `/` serves `index.html` over HTTPS with `camera=(self)` permitted.
5. Run the [Manual Physical-Device Checklist](MANUAL-DEVICE-CHECKLIST.md) against the live HTTPS staging URL on Android Chrome and iOS Safari.

---

## 2. Asset & Licensing Audit Summary

Full item-by-item table is documented in [**ASSET-INVENTORY.md**](ASSET-INVENTORY.md).

- **Verified (cleared with license evidence & attribution):**
  - All 7 AR 3D models (`cabai.glb`, `tomat.glb`, `pisang.glb`, `bawang-putih.glb`, `kentang.glb` under **CC BY 4.0** with credits in `public/assets/ar/ATTRIBUTION.txt`; `bawang-merah.glb` and `parsley-bunch.glb` under **CC0 1.0 Universal** with archived Mint source HTML; `parsley-bunch.glb` explicitly documented as visual stand-in for Bayem).
  - Bundled `Geist-Variable.woff2` (**SIL OFL 1.1**, `public/assets/fonts/geist/OFL.txt` shipped).
  - 4 newly authored produce SVGs (`bawang-merah.svg`, `bawang-putih.svg`, `kentang.svg`, `bayam.svg`) and all 6 runtime npm dependencies.
- **Needs confirmation before unrestricted public release:**
  - **VR panoramas & seller portraits:** `kios-buah.jpg`, `pak-budi.webp`, `bu-sari.webp`, `pintu.jpg`, `lorong.jpg`, `kios-sayur.jpg` (copied from original Pasar Basa academic workspace; no explicit redistribution license located; panoramas depict identifiable people).
  - **Original 3 marker cards & 3 MP3s:** `kartu-cabai.png`, `Learning Card AR.png`, `kartu-pisang.png` (embedded in `targets.mind`) and `cabai.mp3`, `tomat.mp3`, `pisang.mp3` (no license/speaker release located in original repo).
  - **4 synthesized R12.5 MP3s:** `bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3` (generated via Google Translate TTS `tl=jv` for controlled testing; replace with native-speaker recordings or licensed TTS before unrestricted public release).
  - **Nadia media (`welcome.webm`, `welcome-poster.webp`), 3 original produce SVGs (`cabai.svg`, `tomat.svg`, `pisang.svg`), and 4 R12.5 marker card illustrations:** confirm project-owner redistribution rights.

---

## 3. Manual Physical-Device Checklist

Created a dedicated, actionable Android Chrome & iOS Safari checklist in [**MANUAL-DEVICE-CHECKLIST.md**](MANUAL-DEVICE-CHECKLIST.md) covering all 7 physical/displayed marker cards, iOS/Android camera & audio gesture policies, permission deny/re-grant, VR touch navigation, bottom seller dialogue ergonomics, responsive orientation changes, and remote console/network inspection.

**No physical-device tests were executed during R11.3.** Automated browser simulation and physical hardware verification remain strictly separated.

---

## 4. Documentation Readiness

Updated root [`README.md`](../../../README.md) so a new developer can immediately understand the app’s 7-item AR + 2-seller VR journey, install dependencies (`npm ci --ignore-scripts`), run dev/typecheck/build/preview, run all automated QA suites, understand HTTPS/root-path deployment prerequisites, and navigate all architecture, design, and review docs.

---

## 5. Final Regression Verification Results

Re-executed all 8 required verification commands cleanly against the production build (`dist/` + `vite preview`):

| Command | Result | Details |
| --- | --- | --- |
| `npm run typecheck` | **PASS** | 0 TypeScript errors |
| `npm run build` | **PASS** | Production bundle built cleanly (`dist/` ~19.97 MB) |
| `node scripts/check-assessment-unit.mjs` | **PASS (8/8)** | Dual-seller completion, first-attempt accuracy, order independence, corrupt recovery, 11-hotspot guard |
| `node scripts/check-ar-expansion.cjs` | **PASS (7/7)** | Legacy 3-item upgrade, all 7 GLBs, 4 new markers & audio, mid-scan reload, 7/7 AR & results |
| `node scripts/check-polish.cjs` | **PASS** | Welcome loop/pause/fallback, keyboard focus, challenge feedback, reduced motion |
| `node scripts/check-assessment.cjs` | **PASS (9/9)** | All 8 explicit multi-seller assessment & recovery scenarios + 3-viewport regression sweep |
| `node scripts/check-journey.cjs` | **PASS** | Full 7-marker perfect & retry journeys, 4-scene VR, Bu Sari & Pak Budi, restart & legacy/corrupt guards |
| `node scripts/check-final-qa.cjs` | **PASS (7/7)** | All 7 markers/GLBs/MP3s, 7-item challenge guards, MarketTransition back-nav, all 4 panoramas & 11 hotspots via keyboard panning, camera/`targets.mind` failure recovery, malformed/v99/denied-storage resilience, 0 unintended console/page errors |

---

## 6. Remaining Release Blockers & Recommendations

1. **Physical-device QA (Blocker for public release):** Complete [MANUAL-DEVICE-CHECKLIST.md](MANUAL-DEVICE-CHECKLIST.md) on real Android Chrome and iOS Safari over HTTPS (especially iOS WebM fallback, mobile audio gesture playback, and 7-card tracking stability).
2. **Asset licensing & privacy clearance (Blocker for public release):** Confirm redistribution/likeness rights for original-project panoramas (`pintu.jpg`, `lorong.jpg`, `kios-sayur.jpg`, `kios-buah.jpg`), portraits (`bu-sari.webp`, `pak-budi.webp`), Nadia media, original 3 cards/MP3s, and replace the 4 temporary Google TTS MP3s (`bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3`) with native-speaker or licensed TTS audio in the planned TTS milestone.
3. **Formal Javanese language validation (Blocker for public release):** Complete native-speaker review of Bu Sari and Pak Budi dialogue turns and all 7 vocabulary pronunciations.
4. **Deferred roadmap items (Non-blocking for controlled release):** Gyroscope VR controls (final mobile/VR polish milestone), optional botanically accurate spinach GLB replacement for `parsley-bunch.glb`, and Git commit/branch merge strategy upon project-owner approval.

---

## Final Verdict

**CONDITIONALLY READY** — Technically ready for a **controlled HTTPS staging/pilot release** (all builds, typechecks, and 8 automated QA suites pass with zero unintended console/page errors), subject to completing the physical-device checklist, licensing/privacy confirmations, and formal Javanese language/audio validation before unrestricted public release.
