# R11.4 — Phase 3 & 3.1: Gemini TTS Pre-Flight Hardening Report

**Date:** 2026-12-08 (Phase 3.1 update; initial Phase 3 on 2026-12-07)
**Branch:** `r12.1-multi-seller-foundation` (preserved uncommitted; no branch changes, commits, or pushes)
**Scope:** Pre-flight hardening (Phase 3 + Phase 3.1) of the isolated R11.4 Gemini TTS proof of concept and reconciliation of R11.4 documentation. **Zero live API requests, zero audio generation, zero API key operations, zero dependency installations, and zero production application changes.**

---

## 1. Exact Files Changed

| File | Change Summary |
| --- | --- |
| `scripts/poc-gemini-tts.mjs` | Added `store: false` to `buildPayload()` and `contentHash()`; added strict base64 decoding (`decodeStrictBase64`), safe RIFF/WAVE/`fmt `/`data` WAV validation (`parseAndValidateWav`), and strict signed 16-bit little-endian PCM normalization (`validateAndNormalizeAudio`, accepting only `audio/l16` / `audio/pcm` and rejecting unsupported MIME/endian/codec/bit-depth parameters); added centralized secret/path sanitization (`redactSecrets`) with case-insensitive Windows repo & user-profile path redaction, redaction **before** 300-char error-body truncation, and no full dialogue logging in dry-run; added 30 s `AbortSignal.timeout`, clamped `Retry-After` (`MAX_RETRY_AFTER_MS = 60_000`, numeric + HTTP-date), explicit `--max-retries` and `--max-http-attempts` flags for strict 1-attempt smoke-test guarantees, staged atomic output promotion preserving previously valid WAVs on `--force` MP3 failure (`executeJob` / `encodeMp3Atomic`), WAV SHA-256 verification on cache lookup (`checkCachedWav`), and Windows cross-drive `assertIsolatedPath()` fixes; fixed mixed-model `--compare` dry-run cost estimation; exported pure helpers with entrypoint guard for offline unit testing. |
| `scripts/check-r11.4-tts-poc.mjs` | Added 100% offline unit & regression test suite (Node.js built-ins only, zero external dependencies, zero network calls, zero writes to `assets-source/` or `public/`) covering all 12 Phase 3 + Phase 3.1 hardening scenarios. |
| `docs/reviews/r11.4/PHASE-1-AUDIT.md` | Reconciled outdated Sections 3, 4, and 6 (removed contradictory `generateContent`, `gemini-2.5-flash-preview-tts`, `32 tokens/sec`, `input.json`, `raw/`, `mp3/`, `.env.local`, and `--out` references) so the entire document aligns with Phase 2 and Phase 3. |
| `docs/reviews/r11.4/PHASE-2-POC.md` | Documented `store: false` and its limitations; corrected overstated WAV validation and error-redaction claims; updated `--compare` Paid Tier cost estimate (`~$0.00641 USD`). |
| `docs/reviews/r11.4/FINAL-PRIVACY-AUDIT.md` | Added Phase 3 remediation status table mapping all 2 FAIL and 4 WARNING findings to their implemented fixes and automated tests. |
| `docs/reviews/r11.4/PHASE-3-HARDENING-REPORT.md` | Created this hardening report and GO / NO-GO recommendation. |

**Unchanged by design:** All production source files under `src/` and `public/`, all voice assignments (`Kore`, `Charon`, `Zephyr`), all dialogue content in `src/features/market/mission.ts` and `src/features/ar/vocabulary.ts`, `package.json`, `package-lock.json`, and `assets-source/r11.4-tts-poc/` (confirmed non-existent on disk).

---

## 2. Hardening Measures Implemented

1. **Interactions API `store: false` (`scripts/poc-gemini-tts.mjs:313-315, :352-380`):**
   - Added `store: false` to `buildPayload()` (documented stateless option on `POST /v1beta/interactions`) and included `store: false` in `contentHash()`.
   - Clearly distinguished **interaction-state storage** from **Free Tier content-use terms**: `store: false` disables Interactions API server-side interaction-state storage when accepted by the endpoint, but it is completely separate from — and does **not** override — Google AI Studio Free Tier data-use policies under which prompts/outputs may be reviewed or used to improve Google products. Live acceptance on `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` also remains to be confirmed on the first approved live smoke test.
2. **Strict WAV & Signed 16-bit LE PCM Validation (`scripts/poc-gemini-tts.mjs:421-624`):**
   - `decodeStrictBase64()` (`:421-434`) rejects non-string, empty/whitespace, or malformed base64 payloads.
   - `parseAndValidateWav()` (`:456-544`) validates `RIFF` and `WAVE` signatures, RIFF chunk bounds, safe chunk iteration across optional metadata chunks, `fmt ` and `data` chunk presence, linear PCM format (`1`), `24000 Hz` sample rate, mono (`1` channel), `16`-bit depth, consistent `byteRate`/`blockAlign`, frame alignment, and non-empty audio payload (`dataBytes > 0`), and computes `durationSec`.
   - `validateAndNormalizeAudio()` (`:559-624`) accepts raw PCM wrapping **only** for `audio/l16` or `audio/pcm` (documented as signed 16-bit little-endian PCM), explicitly rejects non-little-endian (`endianness=big`), unsigned, unsupported codecs, wrong bit depths, wrong `rate=`/`channels=`, odd-byte payloads, and all other non-WAV MIME types (`audio/mpeg`, `audio/x-raw`, `audio/ogg;codec=pcm`, `application/octet-stream`, etc.).
3. **Centralized Secret & Windows Path Redaction (`scripts/poc-gemini-tts.mjs:170-204, :678-693, :887-904, :962-990, :1010-1016`):**
   - `redactSecrets()` (`:187-204`) sanitizes runtime `apiKey`, `AIza...` keys, `Bearer ...` tokens, `x-goog-api-key` / `authorization` header patterns, `?key=` query strings, case-insensitive Windows `repoRoot` paths, `os.homedir()`, and Windows `C:\Users\<user>` profile paths across HTTP errors, per-job `catch` logs, `manifest.json` failure records, and top-level error exits.
   - HTTP error bodies in `callGeminiTts()` (`:684-685`) are redacted **before** 300-character truncation so secrets crossing the truncation boundary cannot leak partial prefixes.
   - Dry-run output (`:899`) prints source path and character count only (`(N chars)`) instead of full dialogue text.
4. **Network Safeguards & 1-Attempt Smoke-Test Guarantee (`scripts/poc-gemini-tts.mjs:30-32, :206-267, :626-705, :922-960`):**
   - Enforces `FETCH_TIMEOUT_MS = 30_000` via `AbortSignal.timeout()` on every `fetch` call (`:672`).
   - Parses numeric and HTTP-date `Retry-After` headers via `parseRetryAfterMs()` (`:626-645`), clamping wait times to `MAX_RETRY_AFTER_MS = 60_000`.
   - Distinguishes job cap (`--max-requests`) from retry/HTTP attempt caps via `--max-retries <N>` (default `2`; `0` disables retries) and `--max-http-attempts <N>` (hard global cap across all outgoing `fetch` calls and retries). Running with `--max-requests 1 --max-retries 0 --max-http-attempts 1` mathematically guarantees **at most 1 HTTP attempt**.
5. **Non-Destructive Atomic Staging, Cross-Drive Isolation & Cache Integrity (`scripts/poc-gemini-tts.mjs:269-344, :707-830`):**
   - `assertIsolatedPath()` (`:279-293`) uses drive-aware, case-insensitive path containment on Windows (`isOutsidePath`, `:269-277`) so cross-drive isolated roots do not false-positive against `public/` or `dist/`, while still rejecting any write outside `allowedRoot` or inside `public/`/`dist/`.
   - `executeJob()` (`:736-830`) stages new `.wav`, optional `.mp3` (via `encodeMp3Atomic`, `:707-734`), and metadata `.json` to temporary files and promotes them atomically only after all steps succeed. On any failure (including `--force` + `--encode-mp3` failure), all temp files are cleaned up and any previously valid `.wav`/`.mp3`/metadata files remain untouched, with `manifest.json` verified against on-disk WAV SHA-256 (`:966`).
   - `checkCachedWav()` (`:321-344`) verifies that cached `.wav` files exist, are non-empty, and match their recorded `wavSha256` before accepting a cache hit.

---

## 3. Verification & Test Results

| Command | Result | Details |
| --- | --- | --- |
| `node scripts/check-r11.4-tts-poc.mjs` | **PASS (12/12)** | Verified `store: false` serialization; valid & invalid WAV headers/chunks (incl. extra `JUNK` chunk, `WEBP`, missing `fmt `/`data`, truncation, non-PCM); strict signed 16-bit LE `audio/l16` validation & unsupported MIME/endian/codec rejection; wrong sample rate/channels/bit depth & empty/odd-byte payloads; centralized secret redaction incl. Windows drive-letter casing, user-profile paths, and pre-truncation 300-char boundary; 40 ms `fetch` timeout & 60 s `Retry-After` clamping + bounded retries; atomic `.tmp` cleanup; cache SHA-256 verification & mismatch rejection; MP3 failure cleanup on fresh runs and preservation of previously valid WAV on `--force` MP3 failure; `--max-retries 0` & `--max-http-attempts 1` one-attempt guarantee; Windows cross-drive `assertIsolatedPath()`; dry-run zero network, zero writes, and zero full dialogue logging. |
| `npm run typecheck` | **PASS** | `0` TypeScript errors. |
| `npm run build` | **PASS** | Production bundle built cleanly (`dist/`). |
| `node scripts/check-assessment-unit.mjs` | **PASS (8/8)** | All assessment, persistence/recovery, and 4-scene / 15-hotspot invariants passed. |
| `node scripts/check-assessment.cjs` | **PASS (9/9)** | Multi-seller browser assessment, reload recovery, and cross-viewport (`1440×900`, `1280×720`, `390×844`) regression passed. |
| `node scripts/check-vr-vocab-hotspots.cjs verify` | **PASS** | All 7 produce SVG illustrations verified (`0` generic book icons), all 7 dialogs verified, `0` overlaps across all 11 desktop & mobile views (`kios-sayur` + `kios-buah`). |

---

## 4. Unresolved Limitations

1. **Unverified live `store: false` acceptance:** Official Interactions API documentation supports `store: false`, but whether `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` accept `store: false` on `POST /v1beta/interactions` without error cannot be confirmed without a live API call.
2. **Google AI Studio Free Tier data-use terms:** `store: false` controls Interactions API server-side conversation storage only; it does **not** override Free Tier terms under which prompts/outputs may be reviewed or used to improve Google products. (All 6 PoC utterances are public educational phrases with zero PII.)
3. **Unverified live response envelope & MIME type:** The exact live response structure (`output_audio` vs. `steps` vs. `outputs`) and returned `mime_type` / WAV format must be confirmed on the first live smoke test.
4. **Javanese Krama phonological quality:** Prompt instructions cannot guarantee native-like Javanese retroflex consonants (`dh`/`th`) or rounded `/ɔ/` vowels; formal native-speaker auditioning remains mandatory before any future production promotion.

---

## 5. Recommendation for Future Live PoC: **GO (Conditional)**

**Recommendation: GO** for an **owner-approved, two-step live PoC**, subject to the following conditions:
1. **Step 1 — 1-sample, 1-attempt live smoke test first:** Run `node scripts/poc-gemini-tts.mjs --ids bu-sari-t0 --max-requests 1 --max-retries 0 --max-http-attempts 1` with the owner's local session `GEMINI_API_KEY` to empirically verify (a) live acceptance of `store: false`, (b) response envelope & strict 24 kHz mono signed 16-bit LE WAV validation, and (c) audio playback quality — with at most 1 outgoing HTTP attempt guaranteed.
2. **Step 2 — 6-sample PoC (and optional `--compare`):** Only if Step 1 succeeds cleanly, run `--max-requests 6` (or `--compare --max-requests 12`) and perform human + native-speaker Javanese Krama auditioning before considering any future production asset promotion.
3. **Privacy tier choice:** Because all 6 phrases are public educational strings (zero PII), Free Tier is acceptable for the PoC if the project owner consents to Free Tier terms; otherwise use a Paid Tier AI Studio key.

---

## Strict Compliance Statement

During R11.4 Phase 3 pre-flight hardening, **no live API request was made, no audio was generated, no API key was created, modified, or exposed, no dependencies were installed, no production application files were modified, no Git branch was changed, and no commit or push occurred.** `assets-source/r11.4-tts-poc/` remains non-existent on disk.
