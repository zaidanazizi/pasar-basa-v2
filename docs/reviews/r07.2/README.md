# R07.2 camera permission and AR foundation

**Automated validation passed. The human operator confirmed successful real webcam detection of all three original cards.** The confirmation covers detection. No additional physical test results were reported. The R07.2 prototype recorded no vocabulary discoveries.

## Original project audit

Inspected `C:/rtywd/Sem 7/xr-tugas/tugas akhir/pasar-basa` in place. The original AR page loads MindAR 1.2.5 for A-Frame and A-Frame 1.5.0, which bundles `super-three` 0.158.0. `ar/ar-tracking.js` prefetches and validates the compiled targets, handles `targetFound` and `targetLost`, and defers model loading until detection. `ar/model-size.js` fits the longest side of each centered model to 0.7 card widths. The entities in `ar/index.html` add a 0.1 depth offset and no extra rotation. The copied GLBs retain their embedded node transforms, including the banana’s −90° X rotation.

| Index | Indonesian / Javanese | Original source image | GLB and attribution | Original audio |
| --- | --- | --- | --- | --- |
| 0 | Cabai / Lombok | `assets/markers/kartu-cabai.png` | `cabai.glb`, 1,419,864 bytes, [wise4x](https://sketchfab.com/3d-models/chilli-pepper-8f81e196c6cb4c13a344f132430eb607) | `shared/audio/cabai.mp3`, 21,974 bytes |
| 1 | Tomat / Tomat | `assets/markers/Learning Card AR.png` | `tomat.glb`, 1,923,032 bytes, [Claudiu](https://sketchfab.com/3d-models/tomato-4489b8ec5bc14761a2ddc05241e580af) | `shared/audio/tomat.mp3`, 20,630 bytes |
| 2 | Pisang / Gedhang | `assets/markers/kartu-pisang.png` | `pisang.glb`, 1,877,080 bytes, [Lassi Kaukonen](https://sketchfab.com/3d-models/banana-dda3a1f707a94c52bed79578e120937c) | `shared/audio/pisang.mp3`, 19,862 bytes |

`shared/kosakata.json`, `ar/learning-card.js`, and `ar/index.html` agree on the mapping. The original `assets/markers/targets.mind` is 1,310,684 bytes and decodes as format 2 with three 1080 × 1350 targets. All three source PNGs are 1080 × 1350. The models are self-contained glTF 2.0 and identify their creators and CC BY 4.0 license in embedded metadata. The banana requires `KHR_draco_mesh_compression`. Production copies only the compiled targets and GLBs plus attribution. The source cards and audio stay in the original project. No separate card or audio license or author was verified in the files reviewed. [Shipped model credits](../../../public/assets/ar/ATTRIBUTION.txt)

The original code works around failed target downloads and uses single-target tracking. The new prototype also tracks one target at a time. Tomat did not acquire at the first fixed size in the simulated stream. A pass varying distance acquired all three cards. Physical lighting, motion, acquisition distance, device compatibility, and camera quality remain unverified.

## Dependency and lifecycle decisions

- Pinned `mind-ar@1.2.5`, `three@0.160.1`, and development-only `@types/three@0.160.0`. Three r160 aligns with MindAR’s official Three.js example and the pinned MindAR release supports the selected revision. The browser controller is loaded only after camera readiness. The Draco decoder is bundled locally through Three.js. [Official installation guide](https://github.com/hiukim/mind-ar-js-doc/blob/master/docs/installation.md) · [MindAR 1.2.5 manifest](https://github.com/hiukim/mind-ar-js/blob/v1.2.5/package.json)
- After the interrupted command, the npm logs for both the runtime install and the types install showed exit 0. No failed log for that package pair was located. The manifest, lockfile, and `npm ls` agreed. An isolated `npm ci --ignore-scripts` succeeded. The browser uses MindAR’s packaged build, so the package’s transitive native `canvas` binding is unnecessary. Use `npm ci --ignore-scripts` for this workspace. Vite reported externalized `util` and `buffer` and an oversized lazy chunk (1.60 MB minified, 418 kB gzip). The tested browser paths completed with those warnings.
- One user activation owns one camera attempt and one view. A 30-second startup timeout, cancel, back, page hide, or failure stops attached tracks and invalidates late results. Pending permission requests stay exclusive until they settle. The lazy session owns model loading, local Draco decoding, MindAR’s worker, Three.js resize and render lifecycle, and model and renderer disposal. A saved AR checkpoint restores with the camera off.

## Browser validation

Chrome with a software WebGL renderer processed original card PNGs drawn into a synthetic 640 × 480 camera stream through `canvas.captureStream`. The application used its real MindAR controller and GLB renderer. Each card produced the expected detection label and model, then returned to scanning when removed. The original card PNGs were fed by the local test and were not served by the application.

The automation verified zero camera calls before activation, denied permission, unavailable and busy camera, missing camera API, recovery from failed target and model requests, keyboard activation, a single canvas at each entry, repeated back and re-entry, track release and canvas removal, cancellation before a stream arrives, and camera-off AR checkpoint restoration. Chrome reported no uncaught page errors in development or production. The playground returned 200 in development and 404 in production. Production returned 404 for the marker PNG. TypeScript and Vite build passed.

- Camera preparation [1440 × 900](camera-1440x900.png) · [1280 × 720](camera-1280x720.png) · [390 × 844](camera-390x844.png)
- Synthetic tracking [Cabai](tracking-cabai.png) · [Tomat](tracking-tomat.png) · [Pisang](tracking-pisang.png) · [Target load recovery](target-recovery.png)

## Manual webcam validation

1. Run `npm run dev -- --host 127.0.0.1` and open the printed localhost URL. Use the three original cards from the audit above, printed or shown on a separate screen. Keep one card in view at a time.
2. Start the mission and continue to camera preparation. Confirm the camera indicator stays off until **Aktifkan kamera**. Deny once and confirm recovery instructions. Allow access in site settings and select **Coba lagi**.
3. Hold each entire card in good light. Check that the corresponding model appears and follows the card. Move closer or farther if a marker fails to acquire. Remove each card and verify the model disappears and the status returns to scanning. Record the browser, camera, lighting, and any misses.
4. Reload while tracking and verify camera access waits for another activation. Repeat entry and use **Matikan kamera** or return to the mission. Check the camera indicator turns off. Switch tabs while tracking and verify activation is required again.

The original repository was read only. The greenfield repository has no commits on `master`, with no staged changes or pushes from this work.
