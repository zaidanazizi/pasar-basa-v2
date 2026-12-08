# R11.3 — Manual Physical-Device Release Checklist

> [!IMPORTANT]
> **Automated vs. Manual Scope:**
> - **Automated QA (PASSED):** Verified in headless Chromium against `vite preview` using simulated camera video streams, viewport emulation (`1440×900`, `1280×720`, `390×844`), and Playwright network/storage injection. See [R11.2 QA Report](../r11.2/README.md).
> - **Manual Physical-Device QA (PENDING):** Real hardware camera streams, mobile Safari/Chrome WebGL + audio gesture policies, physical card lighting/glare, and touch ergonomics **have NOT been tested yet** and must be checked below before broad public release.

## Prerequisites
- Deploy `dist/` to an **HTTPS** URL (camera access via `getUserMedia` is blocked on plain HTTP outside `localhost`).
- Print (matte paper recommended to minimize glare) or display on a second screen all **7 marker cards**:
  - Original 3: `kartu-cabai.png`, `Learning Card AR.png` (Tomat), `kartu-pisang.png`
  - New 4: [`docs/reviews/r12.5/markers/`](../r12.5/markers/) (`kartu-bawang-merah.png`, `kartu-bawang-putih.png`, `kartu-kentang.png`, `kartu-bayam.png`)
- Test devices:
  - **Device A:** Android phone running current **Google Chrome**
  - **Device B:** iPhone running current **Safari (iOS)**
  - *(Optional)* Desktop/laptop with physical webcam

---

## 1. Android Chrome — Camera, AR & Audio
- [ ] Open HTTPS release URL in Android Chrome; verify Welcome screen loads cleanly, Nadia WebM plays smoothly, and pause/resume button works.
- [ ] Tap **Mulai belajar** → **Siapkan kamera** → **Aktifkan kamera**; confirm rear (`environment`) camera opens after granting permission.
- [ ] **Permission denial & recovery:** Deny camera permission once → confirm `Izinkan kamera di pengaturan situs, lalu coba lagi.` alert appears → re-enable camera in Site Settings → tap **Coba lagi** → confirm live camera recovers cleanly.
- [ ] **Scan all 7 marker cards** under normal indoor lighting:
  - [ ] `Lombok` (Cabai) — correct 3D chili model, panel text, audio playback (`cabai.mp3`)
  - [ ] `Tomat` (Tomat) — correct 3D tomato model, panel text, audio playback (`tomat.mp3`)
  - [ ] `Gedhang` (Pisang) — correct 3D banana model, panel text, audio playback (`pisang.mp3`)
  - [ ] `Brambang` (Bawang merah) — correct 5-bulb shallot cluster (`bawang-merah.glb`), panel text, audio playback (`bawang-merah.mp3`)
  - [ ] `Bawang` (Bawang putih) — correct garlic model (`bawang-putih.glb`), panel text, audio playback (`bawang-putih.mp3`)
  - [ ] `Kenthang` (Kentang) — correct potato cluster (`kentang.glb`), panel text, audio playback (`kentang.glb` / `kentang.mp3`)
  - [ ] `Bayem` (Bayam) — correct leafy bunch stand-in (`parsley-bunch.glb`), panel text, audio playback (`bayam.mp3`)
- [ ] Verify no persistent false swaps (especially `Pisang` vs `Lombok` due to shared `"Learning Card AR"` header).
- [ ] Test 3D model rotate (`+30°`), zoom in/out, and reset buttons while card is tracked, then move card away and confirm panel stays readable with controls cleanly disabled.
- [ ] Background Chrome (switch apps) while camera is active → return to Chrome → confirm camera stopped cleanly and user can resume manually.

## 2. iOS Safari — Camera, AR & Audio
- [ ] Open HTTPS release URL in iOS Safari; verify Welcome screen renders cleanly (note: verify whether `welcome.webm` plays or cleanly falls back to static `welcome-poster.webp` on your iOS version without broken media icons!).
- [ ] Tap **Mulai belajar** → **Siapkan kamera** → **Aktifkan kamera**; confirm rear camera prompt appears and video plays inline (`playsInline`, NOT forced fullscreen!).
- [ ] **Permission denial & recovery:** Deny camera once → confirm recovery alert appears → grant permission → tap **Coba lagi** → confirm live tracking starts.
- [ ] **Scan all 7 marker cards** on iOS Safari and verify all 7 3D models render cleanly without WebGL context loss.
- [ ] **Mobile audio playback (iOS gesture policy):** Tap play on `AudioControl` for all 7 vocabulary items → confirm audible pronunciation plays on first tap, pause/replay works, and no silent/stalled audio state occurs.
- [ ] Confirm camera light/indicator turns OFF immediately when entering **Mulai tantangan** (Vocabulary Challenge).

## 3. Vocabulary Challenge & Transition (Android & iOS)
- [ ] Complete all 7 challenge questions (`Lombok` → `Bayem`); verify 3 stacked options on mobile with zero horizontal scrolling and clear correct/incorrect feedback.
- [ ] Reload mid-challenge once → confirm current question and prior attempt state restore without duplicating progress.
- [ ] Verify **Wayahé menyang pasar.** shows `tujuh kosakata` and Ibu’s 3-item shopping reminder (`Cabai, tomat, dan tiga buah pisang`).

## 4. VR Touch Navigation & Seller Dialogues (Android & iOS)
- [ ] Enter VR (`Masuk ke pasar`); dismiss help modal; verify smooth touch drag across all 4 scenes (`Pintu Masuk`, `Lorong Pasar`, `Kios Sayur`, `Kios Buah`).
- [ ] Tap navigation hotspots, vocabulary hotspots (`Lombok`, `Tomat`, `Gedhang`), and seller hotspots (`Ngobrol dengan Bu Sari`, `Ngobrol dengan Pak Budi`) — confirm single-tap activation works reliably even near screen edges.
- [ ] Open **Bu Sari** (`Kios Sayur`) and **Pak Budi** (`Kios Buah`) on portrait mobile:
  - [ ] Seller face and stall stay visible above the compact bottom-centered opaque white panel.
  - [ ] Stacked answer choices are easy to tap with thumb, feedback fits cleanly, and no clipping occurs near iOS home-indicator / Android gesture bar.
- [ ] Complete one seller first → verify **Lihat hasil belajar** stays hidden until the second seller is also completed (including payment turn).

## 5. Results, Responsive Layout & Console/Network Hygiene
- [ ] Open **Lihat hasil belajar** on Android Chrome and iOS Safari: verify `7 dari 7` learned, `3 dari 3` items bought, accurate first-attempt counts, all 7 produce SVG icons crisp, zero horizontal overflow, and **Belajar lagi** confirmation dialog works.
- [ ] Rotate phone between portrait and landscape on Welcome, Challenge, VR, and Results — verify no broken layout or trapped modals.
- [ ] Connect remote inspector (`chrome://inspect` for Android / Safari Web Inspector for iOS) during one full pass:
  - [ ] Zero uncaught JavaScript errors (`pageerror`).
  - [ ] Zero failed (`4xx`/`5xx`) network requests for `.mind`, `.glb`, `.wasm`, `.mp3`, `.jpg`, `.webp`, `.svg`, or `.woff2` assets.

---

## Sign-Off Record

| Device / OS / Browser | Tester | Date | Result (PASS / FAIL) | Notes / Issues |
| --- | --- | --- | --- | --- |
| Android Chrome (____________) | | | | |
| iOS Safari (____________) | | | | |
| Desktop Webcam (____________) | | | | |
