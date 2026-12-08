# R05.2 visual review

Start Vite with `npm run dev` and open `http://localhost:5173/playground/`. The camera examples simulate loading and recovery. The pronunciation control plays a local Javanese recording. Examples do not write learning checkpoints.

## Browser captures

| Capture | Review focus |
| --- | --- |
| [1440 × 900](playground-1440x900.png) | Primary desktop composition and component proportions |
| [1280 × 720](playground-1280x720.png) | Minimum desktop composition |
| [390 px full page](playground-390x844.png) | Responsive stacking in a 390 × 844 viewport |
| [Desktop full page](playground-full.png) | Correct-answer feedback, utility states, and ambient variants |
| [Dialog at 1440 × 900](dialog-1440x900.png) | Opaque dialog, circular close control, and keyboard focus |

The captures adapt the reference’s opaque white panels, rounded geometry, quiet borders, and strongly legible controls to the desktop learning context. The first browser pass led to a shorter vocabulary panel, better balance in the exercise, a reset control beside its answers, and explicit Tab wrapping inside the native dialog. [Approved UI reference](../../../references/ui-reference.png)

## Validation

- Playwright Chromium verified layout without horizontal overflow at 1440 × 900, 1280 × 720, 390 × 844, and 320 × 640. The final desktop and narrow captures were visually inspected.
- Verified hover and press colors, visible keyboard focus, disabled and loading behavior, modal focus wrapping and restoration, Escape and confirmation dismissal, reduced motion, and accessible control names. Verified recorded audio playback, pause, and completion, immediate correct and incorrect feedback, segmented progress, reset, and simulated recovery.
- Measured supporting text at 5.57:1, primary action text at 15.52:1, correct feedback at 8.48:1, incorrect feedback at 6.83:1, and the focus ring at 6.53:1 on its white surface.
- TypeScript and the production build passed. The production preview returned HTTP 404 for `/playground/` and the sample photo URL, and the shell saved and restored a seeded checkpoint. No browser runtime errors were recorded.
- The workspace `apple-design` skill was read directly. Activation in the Antigravity UI was not tested. Validation used Chromium without a separate screen-reader session.

## Development media credits

- Banana photograph by Evan-Amos. Wikimedia’s resized JPEG is used locally with layout rotation and blending applied in CSS. [Original photograph](https://commons.wikimedia.org/wiki/File:Banana-Single.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Javanese pronunciation of *gedhang* recorded by Tetheow for Lingua Libre. The local file uses Simu’s MP3 copy. [Recording source](https://commons.wikimedia.org/wiki/File:LL-Q33549_(jav)-Tetheow-gedhang.wav) · [Simu entry](https://daerah.konsep.com/jawa/kata/gedhang) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
