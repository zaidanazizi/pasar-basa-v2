# R12.4 — Assessment & Regression Testing

**Automated unit, browser assessment/recovery, polish, and full journey regression checks passed on branch `r12.1-multi-seller-foundation`.** Awaiting human visual review before marking R12.4 approved or starting R11.2. The stable `main` baseline (`811a32c`) remains untouched, and nothing is committed or pushed.

## Assessment and recovery audit findings

Audited [mission.ts](../../../src/features/market/mission.ts), [checkpoint.ts](../../../src/features/journey/checkpoint.ts), [App.tsx](../../../src/app/App.tsx), [SellerPanel.tsx](../../../src/features/market/SellerPanel.tsx), and [MarketExplorer.tsx](../../../src/features/market/MarketExplorer.tsx) with both unit assertions ([check-assessment-unit.mjs](../../../scripts/check-assessment-unit.mjs)) and live Chromium browser tests ([check-assessment.cjs](../../../scripts/check-assessment.cjs)).

**No production code defects were found.** Every assessment, gating, and persistence invariant passed without requiring changes to mission business logic or checkpoint architecture:

- **Dual-seller completion gate:** `missionComplete(mission)` requires both `sellerComplete(mission, 'bu-sari')` and `sellerComplete(mission, 'pak-budi')` (each reaching `step === turns.length` with every turn's correct answer recorded). Completing one seller leaves the other untouched and does not unlock `Lihat hasil belajar` or `learning-results`.
- **Payment completion gate vs. ordered items:** Ordering all 3 produce items across both sellers (`completedItems.length === 3` at step 2 of each seller) still leaves `completedSellers` empty and `missionComplete === false` until both price/wrapping/payment turns finish.
- **First-attempt accuracy integrity:** `dialogueAssessment(mission)` evaluates `choices[0] === turn.answer` across all 8 turns (`4` Bu Sari + `4` Pak Budi). Wrong first attempts followed by correct answers always score `false` for first-attempt accuracy.
- **Order independence:** Completing Pak Budi first then Bu Sari produces identical item completion, seller completion, and `dialogueAssessment` totals as completing Bu Sari first then Pak Budi.
- **Duplicate/invalid interaction protection:** `answerMission` rejects out-of-range indices, mismatched steps/sellers, and any post-correct answer attempt (`choices.includes(turn.answer)`), while `SellerPanel` disables choice buttons once correct. `restoreSellerProgress` trims trailing post-correct entries, clamps inflated steps, and flags invalid first choices via `uncertainFirst` (`Data tidak tersedia` in results rather than inflating scores).
- **Persistence & recovery:** Closing/reopening dialogue across sellers preserves exact steps, prior wrong/right attempts, and feedback without duplication. Reloading mid-dialogue restores `activeSeller`, scene, turn, feedback, and completed status for the other seller identically on desktop and mobile. Premature navigation to `learning-results` downgrades safely to `vr-exploration`.

## Explicit test cases (8 / 8 + cross-viewport sweep)

Executed via [check-assessment-unit.mjs](../../../scripts/check-assessment-unit.mjs) (8/8 unit groups) and [check-assessment.cjs](../../../scripts/check-assessment.cjs) (9/9 browser test groups; full JSON output in [assessment-report.json](assessment-report.json)):

| # | Test case | Unit | Browser (Chrome) | Verified outcome |
| --- | --- | --- | --- | --- |
| 1 | Both sellers completed perfectly | PASS | PASS | `3 dari 3` items, `8 dari 8` dialogue accuracy, both hotspots `data-completed="true"`, `0` mobile overflow |
| 2 | Bu Sari perfect, Pak Budi with retry (tested in reverse order: Pak Budi → Bu Sari) | PASS | PASS | `3 dari 3` items, exact `7 dari 8` accuracy (`[T,T,T,T,T,F,T,T]`), order independence confirmed |
| 3 | Pak Budi perfect, Bu Sari with retries (Turns 0 & 3) | PASS | PASS | `3 dari 3` items, exact `6 dari 8` accuracy (`[F,T,T,F,T,T,T,T]`) |
| 4 | One seller completed while other remains unfinished | PASS | PASS | `bu-sari` complete, `pak-budi` incomplete (`data-completed="false"`), `Lihat hasil belajar` hidden, premature `learning-results` blocked |
| 5 | Both sellers partially completed (Step 2 each: 3/3 items ordered, 0 paid) | PASS | PASS | `completedItems` = 3, `completedSellers` = 0, `missionComplete` = `false`, both hotspots remain active |
| 6 | Close and reopen dialogue during unfinished transactions across both sellers | — | PASS | Exact step, `Belum tepat.` / `Tepat!` feedback, and attempt arrays survive switching stalls with zero duplication |
| 7 | Reload / recover persisted session (desktop `1440×900` & mobile `390×844`) | PASS | PASS | Restores `Kios Buah`, active `Pak Budi` Turn 1 with `Belum tepat.`, preserves completed `Bu Sari`, finishing yields exact `7 dari 8` |
| 8 | Repeated & invalid answer interactions + corrupt checkpoint recovery | PASS | PASS | Repeated wrong clicks, forced post-correct clicks, completed seller reopens, and invalid choice `[99, 0]` never inflate scores (`Data tidak tersedia` when first attempt is corrupt) |
| 9 | Cross-viewport regression sweep (`1440×900`, `1280×720`, `390×844`) + 11/11 hotspot guard | PASS | PASS | Zero horizontal overflow across briefing, camera prep, R12.3 bottom dialogue, and results; all 4 scenes and 11 hotspot coordinates intact |

## Full validation suite

| Command | Result | Details |
| --- | --- | --- |
| `node scripts/check-assessment-unit.mjs` | **Passed** | 8/8 unit groups passed. |
| `npm run typecheck` | **Passed** | 0 TypeScript errors. |
| `npm run build` | **Passed** | Production build succeeded in 689 ms. |
| `node scripts/check-assessment.cjs docs/reviews/r12.4` | **Passed** | 9/9 browser assessment, recovery, and cross-viewport checks passed; 0 page errors. |
| `node scripts/check-polish.cjs` | **Passed** | Welcome Nadia loop/pause/fallback, keyboard focus, challenge feedback, and reduced motion passed. |
| `node scripts/check-journey.cjs` | **Passed** | Both `perfect` (`3/3` · `8/8`) and `retry` (`2/3` · `6/8`) full simulated-camera AR + 4-scene VR + multi-seller journeys passed. |

## Visual evidence

| Capture | State verified |
| --- | --- |
| [perfect-results-1440x900.png](perfect-results-1440x900.png) · [perfect-results-390x844.png](perfect-results-390x844.png) | Perfect completion results (`3 dari 3` items, `8 dari 8` dialogue) on desktop and mobile |
| [retry-results-1440x900.png](retry-results-1440x900.png) | Retry completion results (`7 dari 8` dialogue, completed in reverse Pak Budi → Bu Sari order) |
| [both-sellers-complete-kios-buah-1440x900.png](both-sellers-complete-kios-buah-1440x900.png) | Both sellers completed state (`Pak Budi selesai` hotspot + guidance pill + `Lihat hasil belajar →`) |
| [bu-sari-done-pak-budi-pending-1440x900.png](bu-sari-done-pak-budi-pending-1440x900.png) | One seller completed (`Bu Sari`) while `Pak Budi` remains active (`Lihat hasil belajar` gated) |
| [partial-both-sellers-1440x900.png](partial-both-sellers-1440x900.png) | Both sellers partially complete (`3 dari 3` ordered items, payment turns unfinished) |
| [recovered-session-1440x900.png](recovered-session-1440x900.png) · [recovered-session-390x844.png](recovered-session-390x844.png) | Reloaded mid-dialogue session restored to active Pak Budi Turn 1 with prior `Belum tepat.` feedback on desktop & mobile |
| [regression-dialogue-1280x720.png](regression-dialogue-1280x720.png) · [regression-dialogue-390x844.png](regression-dialogue-390x844.png) | Cross-viewport R12.3 bottom dialogue regression captures (`1280×720` & `390×844`) |

## Remaining limitations

- Automated AR camera validation uses simulated marker video in Chrome; physical webcam testing belongs to manual QA / R11.2.
- Formal Javanese language validation and unresolved original-asset licensing/attribution (`kios-buah.jpg`, `pak-budi.webp`) remain open.
- **R12.4** awaits human visual review before proceeding to **R11.2 — Final End-to-End QA**.
