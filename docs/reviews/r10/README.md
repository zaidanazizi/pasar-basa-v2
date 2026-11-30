# R10 learning results and journey integration

**Automated validation and human screenshot review passed.** Language received preliminary review. Formal review is pending. [R11.1 polish review](../r11.1/README.md)

## Assessment and reset

The earlier checkpoint recorded unique completed AR IDs and the number of vocabulary questions eventually answered correctly. It did not record first attempts or retries for that challenge. R10 adds optional `vocabularyAttempts` to the existing version 1 checkpoint. Each row is the ordered choices for one question. The challenge resumes from the existing correct count and retains unsuccessful choices on the active question. Results count first choices that match the answer. An incomplete or malformed history shows **Data tidak tersedia**.

The seller mission already recorded ordered choices and unique item IDs. Results derive the first-attempt outcome from each of the five turns. If the first stored choice was malformed, recovery can keep valid completion evidence while identifying the first choice as uncertain. Completion and first-attempt accuracy remain separate. There is no combined score. The recap reads the actual completed AR IDs.

**Belajar lagi** opens a confirmation and defaults focus to **Batal**. Cancel preserves the record. Confirm removes the journey checkpoint, returning to welcome with vocabulary, attempts, dialogue, shopping, mission and location state cleared. Unrelated preferences stay in place. A checkpoint from an unsupported version remains protected.

## Language follow-up

The original active glossary identifies *gedhang* as ngoko and *pisang* as krama for bananas. R10 makes that relationship explicit in challenge feedback and the recap, alongside the existing Bu Sari dialogue feedback. The purchase total uses the original Rp15.000 vegetable transaction plus Rp9.000 for three bananas, for a simulated Rp24.000. The Javanese payment line displays that total in digits. Formal review should confirm register and regional spelling, the adapted Bu Sari banana turn, and how to vocalize the combined amount if dialogue audio is added. No new curriculum or audio was added.

The journey audit added **Tutup kosakata** to dismiss a detected word without marking it complete. This lets a learner recover when an unexpected marker opens first.

## Browser review

| Outcome | 1440 × 900 | 1280 × 720 | 390 × 844 |
| --- | --- | --- | --- |
| All first attempts correct | [Capture](perfect-1440x900.png) | [Capture](perfect-1280x720.png) | [Capture](perfect-390x844.png) |
| Vocabulary and dialogue retries | [Capture](retry-1440x900.png) | [Capture](retry-1280x720.png) | [Capture](retry-390x844.png) |

Browser validation used Chrome, the real MindAR and Pannellum engines, and a synthetic camera stream with the original markers. The operator’s prior physical confirmation covers three-card detection in R07.2. No physical R10 playtest was reported.

The end-to-end run completed a perfect session, cancelled restart, confirmed restart, and completed a clean second session with a retry in each assessment. The saved choices matched 3/3 vocabulary and 5/5 dialogue for the perfect run, and 2/3 and 4/5 for the retry run. Both completed all vocabulary and shopping items. The run checked unexpected marker dismissal, duplicate credit, pronunciation playback and failure recovery, camera track and AR canvas cleanup, panorama navigation and cleanup, reload during incomplete learning, results reload, keyboard focus and Escape, reduced-motion welcome, and protection of unsupported checkpoints. [Unavailable metric example](legacy-390x844.png)

After the end-to-end pass, a results-only spacing adjustment brought the restart action into view at 1280 × 720. Chrome re-rendered the validated assessment states at all three viewports for the final captures. TypeScript and production build passed with the existing AR chunk and browser-externalization warnings. The production playground remained isolated.

MindAR, Three.js, and Pannellum versions are unchanged. The original project was read only. Greenfield remains untracked on `master` with nothing staged, committed, or pushed.
