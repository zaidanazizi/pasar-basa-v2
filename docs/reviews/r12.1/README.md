# R12.1 multi-seller mission foundation

**Automated validation passed on branch `r12.1-multi-seller-foundation`.** The stable `main` baseline (`811a32c`) remains untouched. Animated seller character production is cancelled per the R12 direction update; Nadia’s existing welcome animation is preserved.

## Scope completed

- Expanded the virtual market tour from three scenes to four verified equirectangular panoramas: `Pintu Masuk` (`pintu`), `Lorong Pasar` (`lorong`), `Kios Sayur` (`kios-sayur`), and `Kios Buah` (`kios-buah`).
- Restored two independent seller transactions with seller-specific dialogue, scene anchors, completion states, assessment, and version 1 checkpoint persistence:
  - **Bu Sari (`kios-sayur`)** — 4 turns: order cabai (`lombok`), add tomat, ask total price (`Pinten reginipun sedaya, Bu?`), and pay and thank (`gangsal welas ewu rupiyah` / Rp15.000).
  - **Pak Budi (`kios-buah`)** — 4 turns: order pisang (`kula badhe tumbas pisang`), specify three bananas (`Tiga kemawon, Pak.`), request wrapping (`Inggih, Pak. Nyuwun dipunbungkus.`), and pay and thank (`sangang ewu rupiyah` / Rp9.000).
- Preserved independent seller order (learners can complete Bu Sari or Pak Budi in either order), understandable completed states on both seller hotspots and stall controls, and combined mission completion requiring both transactions to finish before unlocking learning results.
- Updated first-attempt assessment across all 8 dialogue turns (`4 + 4`) alongside the 3 vocabulary challenge questions, keeping completion counts and first-attempt accuracy independent.
- Protected checkpoint recovery against malformed turn histories, incompatible legacy single-seller R11.1 `mission` payloads, and unsupported checkpoint versions.
- Deferred global iconography and VR hotspot visual redesign to **R12.2** and the bottom-centered dialogue layout + smooth seller orientation to **R12.3**.

## Reused original assets

Copied byte-for-byte from the read-only original Pasar Basa workspace:

| Asset | Destination | Bytes | SHA-256 | Open note |
| --- | --- | ---: | --- | --- |
| Fruit stall panorama | `public/assets/market/kios-buah.jpg` | 1,821,600 | `6F272FB4...` | Same unresolved original-project redistribution/licensing notice as the other market panoramas; shows identifiable people |
| Pak Budi portrait | `public/assets/market/pak-budi.webp` | 76,944 | `1FA4973D...` | Same unresolved original-project portrait license notice as `bu-sari.webp` |

Verified panorama coordinates retained from the R08 audit:

| Scene | Spot | Pitch | Yaw |
| --- | --- | ---: | ---: |
| `kios-sayur` | Route to `kios-buah` | −1.76 | −90.80 |
| `kios-buah` | Route to `kios-sayur` | −2.09 | −161.00 |
| `kios-buah` | Vocabulary `Gedhang` (pisang) | −21.83 | 39.76 |
| `kios-buah` | Seller `Pak Budi` | −19.11 | 15.12 |

## Validation

- `npm run build` (`tsc --noEmit && vite build`) passed with the existing MindAR externalization and chunk-size warnings. No new runtime dependencies were added.
- `node scripts/check-polish.cjs` passed against production `vite preview`: welcome loop/pause/resume/fallback, keyboard focus, challenge states, and reduced motion.
- `node scripts/check-journey.cjs` passed against production `vite preview` in Chrome for both perfect and retry journeys:
  - Full AR discovery, vocabulary challenge, and camera/canvas cleanup.
  - Four-scene navigation (`pintu` → `lorong` → `kios-sayur` → `kios-buah` and back), including keyboard panorama panning (`ArrowLeft`) to reach and activate the off-screen `Ke Kios Buah` hotspot and `Gedhang` vocabulary dialog.
  - Independent Bu Sari and Pak Budi transactions, reload/close-reopen persistence mid-dialogue at both stalls, live viewer reuse (`data-viewer-test`), inert panorama during dialogue, completed hotspot state (`data-completed="true"`), and completion gating until both sellers finish.
  - Learning results showing `3 dari 3` vocabulary, `3 dari 3` items bought, and first-attempt dialogue metrics of `8 dari 8` (perfect) and `6 dari 8` (retry).
  - Recovery for uncertain first attempts (`Data tidak tersedia`), legacy R11.1 flat `mission` checkpoints (safe downgrade to `vr-exploration`), and unsupported version `99` protection.
- Visual inspection of generated local captures (`test-results/journey/`) confirmed Kios Buah rendering, Pak Budi portrait/dialogue, Bu Sari completed state, mission completion, and 1280 × 720 results fit.

## Pending items

- **Formal Javanese language validation:** confirm Bu Sari and Pak Budi dialogue registers, especially the choice-adapted Pak Budi Turn 1 quantity response (`Tiga kemawon, Pak.` vs. `Telu wae, Pak.` / `Kalih kemawon, Pak.`).
- **Asset licensing / permissions:** confirm redistribution rights for `kios-buah.jpg` and `pak-budi.webp` alongside the existing open original-asset items in [GIT-BASELINE.md](../../GIT-BASELINE.md).
- **Upcoming phases:** R12.2 (Global Iconography and VR Hotspots), R12.3 (Bottom Dialogue Experience), R12.4 (Assessment and Regression Testing), R11.2, and R11.3.
