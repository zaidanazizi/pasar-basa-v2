# R07.3 AR vocabulary discovery

**Automated validation and human screenshot review passed.** The operator confirmed real webcam detection of all three original cards during R07.2. The R07.3 evidence below comes from simulated camera input in Chrome. No complete physical R07.3 playtest was reported.

## Vocabulary and source assets

Verified the spellings, index order, and pronunciation file associations against the original `shared/kosakata.json`, `ar/learning-card.js`, and `shared/audio.js`. The three MP3s are byte-identical copies from the original `shared/audio/` directory. FFprobe verified the files as MP3. No author or license notice was found in their metadata or the reviewed source files. The original audio module credits Maulidya as its maintainer. Model attribution remains bundled with the unchanged models. The production app serves compiled targets and does not serve marker source images. [Original target and model inventory](../r07.2/README.md#original-project-audit) · [Model credits](../../../public/assets/ar/ATTRIBUTION.txt)

| Index | Javanese | Indonesian | Pronunciation |
| --- | --- | --- | --- |
| 0 | Lombok | Cabai | [cabai.mp3](../../../public/assets/ar/cabai.mp3), 2.65 s |
| 1 | Tomat | Tomat | [tomat.mp3](../../../public/assets/ar/tomat.mp3), 2.47 s |
| 2 | Gedhang | Pisang | [pisang.mp3](../../../public/assets/ar/pisang.mp3), 2.39 s |

## Implementation

The desktop camera uses a viewport-sized plane with an opaque side panel. Narrow screens place the vocabulary below the framing area. The engine tracks one card at a time. The first acquired card opens its panel, which stays readable through tracking loss or another card entering the frame. A just-confirmed card stays dismissed through loss and reacquisition until another card is acquired or the learner explicitly reopens it. Only **Sudah paham** records a new item.

Rotation advances by 30° per press. Zoom is bounded to 0.7–1.4×. Reset restores the original local pose. Controls apply to the selected model, are disabled while its marker is lost, and preserve the anchor projection. Closing the panel restores that model’s default pose.

The challenge uses one meaning question per word. A wrong answer gives feedback and allows another attempt. A correct answer records progress and explains the meaning. The camera stops before the first question. **Lanjut ke pasar** saves the market transition boundary. The engine versions and dependency lockfile are unchanged.

## Browser evidence

Chrome ran the pinned MindAR and Three.js engine with the original markers fed through `canvas.captureStream`. The test discovered the markers in the order Pisang → Cabai → Tomat and verified their matching panels, model control bounds, loss and reacquisition, duplicate confirmation prevention, pronunciation playback and retry after an injected audio failure, help dialog Escape and focus restoration, checkpoint recovery, and zero camera requests on reload. Chrome verified track release and canvas removal before the challenge, wrong and correct answers, challenge resume, and the market checkpoint. The welcome video and briefing rendered on the same journey. Production returned 404 for the playground and marker PNG. No uncaught browser errors occurred. TypeScript and Vite passed with the existing MindAR browser-externalization and lazy chunk size warnings.

| State | Captures |
| --- | --- |
| Scanning | [1440 × 900](scanning-1440x900.png) |
| Vocabulary detected | [1440 × 900 · Gedhang](detected-1440x900.png) · [1280 × 720 · Lombok](detected-1280x720.png) · [390 × 844 · Tomat](detected-390x844.png) |
| Three items completed | [390 × 844](completed-390x844.png) |
| Challenge feedback | [Incorrect · 390 × 844](challenge-incorrect-390x844.png) · [Correct · 1280 × 720](challenge-correct-1280x720.png) |
| Market boundary | [1280 × 720](market-1280x720.png) |

The original repository was read only. Greenfield remains on `master` with no commits and no staged changes.
