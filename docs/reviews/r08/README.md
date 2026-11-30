# R08 immersive market review

**Automated validation and human screenshot review passed.** R08 introduced the market route and a Bu Sari handoff. [R09 replaces that handoff with seller dialogue](../r09/README.md).

## Original asset audit

Inspected the original Pasar Basa project in place. `vr/index.html` loads Pannellum 2.5.6 from cdnjs. `vr/vr.js` defines the equirectangular tour, calibrated routes, 800 ms scene fades, full horizontal range, and pitch range −45° to 85°. The initial view uses yaw 0°, pitch 5°, and horizontal field of view 90° for all scenes. `vr/learning.js` defines the vocabulary and seller spots. The originals are 4096 × 2048 JPEGs. Git history records the panorama and routing work in original commit `690a26a`. No explicit panorama author or license notice was located in the checked project documents or image metadata.

| Scene | Original file | Bytes | R08 use |
| --- | --- | ---: | --- |
| Pintu Masuk | `pintu.jpg` | 1,651,977 | Entrance |
| Lorong Pasar | `lorong.jpg` | 2,111,978 | Corridor |
| Kios Sayur | `kios-sayur.jpg` | 2,278,969 | Vegetable stall |
| Kios Buah | `kios-buah.jpg` | 1,821,600 | Outside R08 |

The three shipped files are byte-identical and total 6,042,924 bytes. Each scene requests its own file on entry.

| From | Destination or interaction | Pitch | Yaw |
| --- | --- | ---: | ---: |
| `pintu` | `lorong` | −5.79 | 15.14 |
| `lorong` | `kios-sayur` | 3.11 | 7.09 |
| `lorong` | `pintu` | −9.99 | 178.66 |
| `kios-sayur` | `lorong` | −4.20 | 85.78 |
| `kios-sayur` | Lombok / cabai | −23.12 | −45.18 |
| `kios-sayur` | Tomat / tomat | −29.55 | −28.77 |
| `kios-sayur` | Bu Sari boundary | −4.58 | −0.80 |
| `kios-sayur` | Original route to `kios-buah`, deferred | −1.76 | −90.80 |
| `kios-buah` | Original return to `kios-sayur`, deferred | −2.09 | −161.00 |
| `kios-buah` | Original Gedhang / pisang spot, deferred | −21.83 | 39.76 |
| `kios-buah` | Original Pak Budi spot, deferred | −19.11 | 15.12 |

## Viewer and checkpoint

Pinned Pannellum 2.5.7, an MIT-licensed package with no runtime dependencies. The original viewer already fits the equirectangular assets and calibrated hotspot coordinates. The npm browser build loads with the market route and requires no CDN. Zoom stays within 45°–110° horizontal field of view. Successful scenes fade in briefly, with the fade disabled under reduced motion. [Official distribution](https://pannellum.org/download/) · [Viewer API](https://pannellum.org/documentation/api/)

One viewer owns the scene at a time. The app aborts the scene request on exit, destroys the viewer, removes listeners, disconnects resize observation, and revokes its temporary image URL. `marketScene` updates after a successful load and stays intact on failure. `marketHelpSeen` persists first tutorial display. The market boundary preserves all vocabulary and challenge progress.

## Validation and captures

Production Chrome with software WebGL passed the full simulated AR-to-market journey. The test covered the original markers, vocabulary challenge, camera cleanup, all three panorama routes, mouse drag, zoom, keyboard hotspot activation, tutorial dismissal and focus restoration, off-screen vocabulary hotspot focus, a failed panorama request and retry, saved scene restoration, reduced motion, and canvas removal on exit. The first entrance loaded only its own panorama, and the production playground returned 404. TypeScript and Vite passed with the existing AR chunk and browser-externalization warnings. No physical R08 playtest was reported.

| Capture | 1440 × 900 | 1280 × 720 |
| --- | --- | --- |
| Market introduction | [Desktop](transition-1440x900.png) | [Minimum desktop](transition-1280x720.png) |
| Navigation tutorial | [Desktop](tutorial-1440x900.png) | [Minimum desktop](tutorial-1280x720.png) |
| Entrance | [Desktop](entrance-1440x900.png) | [Minimum desktop](entrance-1280x720.png) |
| Corridor | [Desktop](corridor-1440x900.png) | [Minimum desktop](corridor-1280x720.png) |
| Vegetable stall | [Desktop](stall-1440x900.png) | [Minimum desktop](stall-1280x720.png) |
| Bu Sari boundary | [Desktop](stall-boundary-1440x900.png) | [Minimum desktop](stall-boundary-1280x720.png) |

The original repository was read only. The greenfield repository has no commits on `master` and nothing staged.
