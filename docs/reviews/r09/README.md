# R09 seller dialogue and shopping mission

**Automated validation and human screenshot review passed.** Language content received preliminary review. Formal validation remains pending. No R09 manual playtest was reported. [R10 learning content follow-up](../r10/README.md)

## Original learning content

The read-only audit covered `vr/mission-content.js`, `vr/learning.js`, `vr/vr-audio.js`, `shared/dialog.json`, and `shared/kosakata.json`. The active VR material uses Bu Sari for one cabai and one tomat, and Pak Budi for three bananas. It teaches a polite greeting, ordering, quantity, asking for a total, and paying and thanking the seller. The original logs each dialogue attempt, credits purchases at the end of a seller transaction, and uses a separate five-question quiz worth 20 points per correct answer. The older shared dialogue and the VR scripts contain different wording for the banana order. The R09 adaptation follows the active VR glossary’s `gedhang` in ngoko and `pisang` in krama.

| R09 turn | Correct choice | Incorrect choice checks | Provenance |
| --- | --- | --- | --- |
| Order Lombok | 1. Sugeng enjing, Bu. Kula badhe tumbas lombok. | 2. Ngoko. 3. Wrong item. | Original Bu Sari |
| Add Tomat | 2. Kula badhe tumbas tomat ugi, Bu. | 1. Ngoko. 3. Ends the order early. | Original Bu Sari |
| Order three Gedhang | 2. Kula badhe tumbas pisang tiga, Bu. | 1. Ngoko. 3. Wrong item. | Authored combination of the original Pak Budi glossary, quantity objective, and Bu Sari prompt |
| Ask the total | 3. Pinten reginipun sedaya, Bu? | 1. Ngoko. 2. Asks for one item only. | Original Bu Sari, with the Indonesian instruction expanded to all items |
| Pay and thank | 2. Inggih, Bu. Menika artanipun. Matur nuwun. | 1. Ngoko. 3. Cancels the purchase. | Original Bu Sari. The original total is reused as a simulated total for the combined order. |

Review the adapted banana responses, the combined-order price context, and the concise Indonesian feedback before classroom use. The original draft also contains a separate wrapping exercise at the fruit stall. This edition combines ordering and quantity in one Bu Sari turn and uses the prior vocabulary challenge. The original portrait `assets/bu-sari.webp` is reused byte for byte (79,152 bytes). The source includes 24 seller and Nadia dialogue clips. R09 uses text because the combined order changes the recording sequence. No separate portrait or dialogue recording license was located in the files reviewed. [Turn content](../../../src/features/market/mission.ts)

## Assessment and persistence

Each turn records ordered choice indices. The first choice determines first-attempt accuracy regardless of retries. Correct ordering credits each item ID once. A separate completion flag requires all five correct answers and final confirmation. The version 1 checkpoint saves the current step, attempts, first-attempt outcomes, unique item IDs, and mission completion alongside AR progress. Restoration validates the answer sequence and derives the summaries. Closing the panel keeps the same market viewer and preserves the turn. Reload restores an open mission after Kios Sayur loads.

## R08 follow-up

The source Kios Sayur JPEG shows a distorted band along its nadir, including a stretched hand and foreground. The audited R08 capture shows continuous panorama imagery at the viewport bottom. No separate sizing or viewer seam was reproduced. The source and renderer settings remain intact. Directional hotspots now show destination text, and the introduction uses a neutral shopping-list icon, including the original quantity of three bananas.

## Browser evidence

Chrome with synthetic camera input completed AR vocabulary, the challenge, the verified panorama route, and the seller mission. It exercised keyboard seller entry, preserved the same viewer on dialogue entry, verified the inert panorama, tested incorrect feedback and retry across reload and close/reopen, checked that completed responses were disabled, confirmed unique item IDs and first-attempt accuracy, and persisted completion and the results boundary. A malformed mission checkpoint recovered to its next valid turn. Reduced motion disabled panorama fade. The results boundary removed the panorama canvas, made zero camera requests after reload, and production kept the playground isolated. TypeScript and Vite passed with the existing AR bundling warnings.

| State | 1440 × 900 | 1280 × 720 |
| --- | --- | --- |
| Initial dialogue | [Capture](dialogue-1440x900.png) | [Capture](dialogue-1280x720.png) |
| Incorrect feedback | [Capture](incorrect-1440x900.png) | [Capture](incorrect-1280x720.png) |
| Correct feedback | [Capture](correct-1440x900.png) | [Capture](correct-1280x720.png) |
| Items ordered | [Capture](progress-1440x900.png) | [Capture](progress-1280x720.png) |
| Mission completion | [Capture](completion-1440x900.png) | [Capture](completion-1280x720.png) |

The original project was read only. Greenfield remains untracked on `master` with nothing staged. No dependencies changed.
