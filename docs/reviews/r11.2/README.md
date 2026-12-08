# R11.2 — Final End-to-End QA

**Status:** Automated end-to-end QA **PASS** (conditional on manual physical-device testing and open licensing/language items before release). **Awaiting human review — not yet approved.**

- **Branch:** `r12.1-multi-seller-foundation` (stable `main` baseline `811a32c` untouched; nothing committed or pushed)
- **Baseline audited:** Approved R05–R11.1 + R12.1, R12.2, R12.2.1, R12.3, R12.4, and R12.5
- **Automation boundary:** All browser tests ran against the production bundle (`npm run build` + `vite preview`) in headless Chromium with simulated marker camera streams. Physical webcam scanning, native mobile sensor/gyroscope behavior (deferred), and real-device speaker audio are **not** claimed as verified here and remain listed under *Remaining Physical-Device Checks*.

## 1. Automated Verification Summary

| Suite / Command | Result | Scope Verified |
| --- | --- | --- |
| `npm run typecheck` | **PASS** | Zero TypeScript errors across production app and dev harness |
| `npm run build` | **PASS** | Production Vite bundle built cleanly (`424 ms`, zero dependency changes) |
| `node scripts/check-assessment-unit.mjs` | **PASS (8/8)** | Dual-seller completion gate, payment gate, first-attempt accuracy, order independence, corrupt recovery, 4-scene / 11-hotspot invariant |
| `node scripts/check-final-qa.cjs` | **PASS (7/7)** | All 7 markers/GLBs/MP3s, 7-item challenge order/guards, `MarketTransition` copy & back-nav, all 4 panoramas & all 11 hotspots via real keyboard panning, reverse multi-seller completion, zero console/page/HTTP>=400 errors, camera & `targets.mind` failure recovery, malformed JSON / unsupported v99 / throwing `localStorage` resilience ([final-qa-report.json](final-qa-report.json)) |
| `node scripts/check-ar-expansion.cjs` | **PASS (7/7)** | Legacy 3-item checkpoint upgrade, all 7 GLBs (`parsley-bunch.glb` stand-in for Bayem), 4 new markers & audio, mid-scan reload at 4/7 without duplicates, 7/7 AR completion, 7-item challenge & results layout |
| `node scripts/check-polish.cjs` | **PASS** | Welcome Nadia loop flags, pause/resume, WebM failure fallback to static PNG, keyboard focus, challenge feedback, `prefers-reduced-motion: reduce` |
| `node scripts/check-assessment.cjs` | **PASS (9/9)** | All 8 explicit multi-seller assessment & reload/recovery scenarios plus cross-viewport regression sweep (`1440×900`, `1280×720`, `390×844`) |
| `node scripts/check-journey.cjs` | **PASS** | Full perfect (`7/7` vocab · `8/8` dialogue) and retry (`6/7` vocab · `6/8` dialogue) simulated-camera AR + 4-scene VR + multi-seller journeys, restart confirmation, legacy/corrupt checkpoint guards, production `/playground/` 404 guard |

## 2. Phase 2 Complete Test Matrix

| Area | Verification Item | Status | Evidence / Notes |
| --- | --- | --- | --- |
| **1. Welcome** | Welcome screen layout, Nadia video loop/pause/resume, WebM fallback, start journey | **PASS** | `check-polish.cjs`, `check-journey.cjs`, [qa-welcome-1440x900.png](qa-welcome-1440x900.png) |
| **2. AR Vocabulary** | All 7 markers map to right terms, all 7 GLBs load (`parsley-bunch.glb` stand-in for Bayem), all 7 MP3s play, progress 1..7 never duplicates | **PASS (Simulated)** | `check-final-qa.cjs`, `check-ar-expansion.cjs`, [qa-ar-complete-1440x900.png](qa-ar-complete-1440x900.png) *(physical webcam pending)* |
| **2. AR Recovery** | `NotAllowedError`, `NotFoundError`, `NotReadableError`, and `targets.mind` HTTP 500 recovery via `Coba lagi` | **PASS** | `check-final-qa.cjs`, `check-journey.cjs` |
| **3. Vocabulary Challenge** | 7 questions in order (`Lombok` → `Bayem`), 3 unique choices each, correct/incorrect feedback, retry + reload without duplication, post-correct disabled guard | **PASS** | `check-final-qa.cjs`, `check-ar-expansion.cjs`, `check-journey.cjs` |
| **4. AR-to-VR Transition** | Copy reads `tujuh kosakata`; 3-item VR shopping reminder (`Cabai, tomat, dan tiga buah pisang`) unchanged; `Kembali ke misi` back-nav works | **PASS** | `check-final-qa.cjs`, [qa-market-transition-1440x900.png](qa-market-transition-1440x900.png) |
| **5. VR Exploration** | All 4 panoramas load (`pintu`, `lorong`, `kios-sayur`, `kios-buah`); all 11 hotspots verified live via keyboard panning; seller framing & open/close work; Bu Sari & Pak Budi remain independent | **PASS** | `check-final-qa.cjs`, `check-assessment.cjs`, [qa-bu-sari-dialogue-1440x900.png](qa-bu-sari-dialogue-1440x900.png), [qa-pak-budi-dialogue-390x844.png](qa-pak-budi-dialogue-390x844.png) |
| **6. Seller Transactions & Assessment** | 4 turns per seller including payment; first-attempt accuracy exact; retries never inflate; Pak Budi → Bu Sari matches Bu Sari → Pak Budi; results locked until both sellers finish | **PASS** | `check-assessment-unit.mjs` (8/8), `check-assessment.cjs` (9/9), `check-final-qa.cjs`, [qa-mission-complete-1440x900.png](qa-mission-complete-1440x900.png) |
| **7. Results & Recovery** | All 7 vocabulary items + 7 produce SVGs display; exact seller accuracy; mid-stage reload/recovery; malformed JSON, unsupported v99, throwing `localStorage`, and legacy 3-item checkpoints degrade safely | **PASS** | `check-final-qa.cjs`, `check-ar-expansion.cjs`, `check-journey.cjs`, [qa-results-1440x900.png](qa-results-1440x900.png), [qa-results-1280x720.png](qa-results-1280x720.png), [qa-results-390x844.png](qa-results-390x844.png) |
| **8. Responsive, A11y & Console** | `1440×900`, `1280×720`, `390×844` zero horizontal overflow, `Belajar lagi` above fold, keyboard focus & Escape dialogs, `prefers-reduced-motion: reduce`, **0 console errors & 0 page errors** in clean journey | **PASS** | `check-final-qa.cjs`, `check-polish.cjs`, `check-assessment.cjs`, `check-journey.cjs` |
| **9. Physical Device QA** | Real webcam 7-card scan, native mobile touch/audio playback, real device lighting/glare | **BLOCKED (Hardware Required)** | Automated environment has no physical camera/mobile handset; see checklist below |

## 3. Defect Discovered & Fixed During R11.2

### Defect #1 (Fixed): Edge-clipped VR hotspots could drop mouse/touch clicks
- **Where:** [src/features/market/MarketExplorer.tsx](../../../src/features/market/MarketExplorer.tsx) (`keepHotspotInView` on hotspot `onFocus`).
- **Root cause:** Clicking a hotspot partially near the edge of the panorama triggers `mousedown` → browser `focus` → `keepHotspotInView` → `viewer.current.lookAt(spot.pitch, spot.yaw, undefined, false)` *before* `mouseup`. Teleporting the hotspot button away from the cursor mid-click prevented `onClick` from firing.
- **Minimal fix:** Tracked pointer initiation via a `pointerDown` ref in `markPointerDown` (`onMouseDown` / `onTouchStart`, cleared on next animation frame) so `keepHotspotInView` skips camera teleportation during pointer clicks while preserving `.pnlm-container` scroll reset and keyboard/programmatic focus centering intact.
- **Verification:** Rebuilt (`npm run typecheck` + `npm run build`) and re-ran all 8 automated suites (unit + all 5 browser suites) — all passed cleanly.

## 4. Non-Blocking Observations & Known Limitations

1. **Shared `"Learning Card AR"` header transient match (MindAR inherent behavior):** Because all 7 cards share the same top `"Learning Card AR"` typography (inherited from the 3 original cards), simulated scale-pulsing camera input can occasionally trigger a brief transient match on target 0 (`Lombok`) when presenting `pisang` (observed 0–1 times per 7-card sweep; recovering cleanly via `Tutup kosakata` / `Kembali memindai` or centering the illustration). Worth verifying under real webcam conditions.
2. **Dynamic mid-dialogue orientation resize:** `MarketExplorer` applies desktop vs. portrait `sellerDialogueView` camera presets when opening a seller dialogue (`[phase, activeSeller]`), not on live desktop-to-portrait window resizes while a dialogue is already open. Normal portrait mobile entry frames Pak Budi cleanly above the panel (verified in R12.3/R12.4).
3. **Bayem 3D visual stand-in:** `bayam` intentionally loads `parsley-bunch.glb` (Mint’s *Fresh Parsley Bunch*, CC0 1.0) as the approved R12.2.1/R12.5 visual stand-in — **not** a botanically accurate spinach model.
4. **Build bundle chunk notice:** Vite emits a non-fatal chunk-size warning for `session-*.js` (`1,599 kB` raw / `418 kB` gzip) because MindAR + Three.js + GLTF/Draco live in the lazy-loaded AR session chunk. It does not load on Welcome, Briefing, or VR routes.

## 5. Remaining Physical-Device Checks (Before Release)

- [ ] **Real webcam & mobile camera scan of all 7 physical/displayed cards:** Verify reliable detection, no persistent swaps, and 3D model scale/orientation for `Lombok`, `Tomat`, `Gedhang`, `Brambang`, `Bawang`, `Kenthang`, and `Bayem` under normal indoor lighting.
- [ ] **Real mobile touch & audio verification (Android Chrome & iOS Safari):** Confirm iOS/Android autoplay gesture compliance on `AudioControl` for all 7 MP3 files, touch drag/pinch-zoom smoothness in Pannellum, and bottom seller panel ergonomics without virtual-keyboard or safe-area clipping.
- [ ] **Camera permission deny/re-grant & background tab resume** on a real phone/laptop webcam.

## 6. Release Blockers / Open Items for R11.3

1. **Formal Javanese language & pronunciation validation** (Bu Sari & Pak Budi dialogue turns + the 4 synthesized R12.5 vocabulary MP3s: `bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3`).
2. **Unresolved original-asset attribution & licensing** (including reused `kios-buah.jpg` and `pak-budi.webp`; see [R11.1 open items](../r11.1/README.md#open-items)).
3. **Physical-device 7-card webcam & mobile audio test** listed in Section 5.
4. **Human review & approval** of R12.4 and R11.2 (and final Git commit/merge strategy when ready).

## 7. Captured Visual Evidence (`docs/reviews/r11.2/`)

- [qa-welcome-1440x900.png](qa-welcome-1440x900.png) — Welcome screen & Nadia loop
- [qa-ar-complete-1440x900.png](qa-ar-complete-1440x900.png) — AR 7/7 completion state
- [qa-market-transition-1440x900.png](qa-market-transition-1440x900.png) — AR-to-VR transition (`tujuh kosakata`, 3-item VR shopping reminder)
- [qa-bu-sari-dialogue-1440x900.png](qa-bu-sari-dialogue-1440x900.png) — Bu Sari bottom dialogue panel & camera framing (`1440×900`)
- [qa-pak-budi-dialogue-390x844.png](qa-pak-budi-dialogue-390x844.png) — Pak Budi stacked mobile dialogue (`390×844`, zero overflow)
- [qa-mission-complete-1440x900.png](qa-mission-complete-1440x900.png) — Both transactions complete (`Titipan Ibu lengkap!`)
- [qa-results-1440x900.png](qa-results-1440x900.png) · [qa-results-1280x720.png](qa-results-1280x720.png) · [qa-results-390x844.png](qa-results-390x844.png) — Final 7-item results (`6 dari 7` vocab, `7 dari 8` dialogue, 7 SVG icons, `Belajar lagi` above fold on all 3 viewports)
- [final-qa-report.json](final-qa-report.json) — Machine-readable QA assertions and loaded asset inventory
