# R11.4 — Final Privacy & Implementation Audit (Gemini TTS PoC)

**Audit date:** 2026-12-07
**Audited artifacts:**
- `scripts/poc-gemini-tts.mjs` (lines 1–553)
- `docs/reviews/r11.4/PHASE-1-AUDIT.md` (lines 1–138)
- `docs/reviews/r11.4/PHASE-2-POC.md` (lines 1–123)
- Supporting configuration & source data: `.gitignore`, `vite.config.ts`, `src/features/market/mission.ts`, `src/features/ar/vocabulary.ts`

---

## Executive Summary

The R11.4 Gemini TTS proof-of-concept script (`scripts/poc-gemini-tts.mjs`) is **well-isolated from production assets and Git**, transmits only **6 public Indonesian/Javanese educational phrases** (zero user PII), and passes dry-run verification with **zero network calls and zero file writes**.

However, this final audit identifies **two FAIL findings** and **four WARNING findings** that should be resolved (or explicitly accepted by the project owner) before approving any live API run:

| Category | Check | Verdict | Key Finding |
| --- | --- | --- | --- |
| **1. API Request Privacy** | `store: false` stateless opt-out in request body | **FAIL** | `buildPayload()` (`scripts/poc-gemini-tts.mjs:238-263`) omits `store: false`; the Interactions API defaults to server-side storage (`store: true`). |
| **1. API Request Privacy** | Endpoint & transport header hygiene | **PASS** | Uses HTTPS `POST /v1beta/interactions` with `x-goog-api-key` header (not URL query string). |
| **2. Data Handling** | Transmitted text scope (zero PII) | **PASS** | Only 6 static repository educational strings + static persona style prompts are transmitted. |
| **2. Data Handling** | Local persistence & manifest contents | **WARNING** | Raw responses/headers/keys are not persisted, but unredacted exception strings (`error` / `lastError`) are written into `manifest.json` (`:530, :536`). |
| **3. Logging & Error Handling** | API key & auth header protection | **PASS** | `GEMINI_API_KEY` is read from env only (`:428`), never passed via CLI, never logged (`:386`), and headers are never printed. |
| **3. Logging & Error Handling** | Secret redaction & error sanitization | **WARNING** | Redaction regex (`/AIza[0-9A-Za-z\-_]+/g`) runs only on HTTP error bodies (`:343`), not on runtime `apiKey` values or general `catch` / FFmpeg errors (`:519-541, :551`). |
| **4. Output Validation** | WAV header, audio parameters & integrity checks | **FAIL** | Only checks `rawBuf.length >= 12` and 4-byte `'RIFF'` prefix (`:470`); does not verify `'WAVE'`, `fmt `/`data` chunks, sample rate, channels, bit depth, non-empty payload, or `mimeType` before blind PCM wrapping (`:471`). |
| **5. Execution Safeguards** | Dry-run zero network & zero disk writes | **PASS** | Verified statically (`:379-425`) and empirically (`node scripts/poc-gemini-tts.mjs --dry-run` → `EXIT=0`, `assets-source/r11.4-tts-poc` does not exist). |
| **5. Execution Safeguards** | Output isolation & Git / Vite exclusion | **PASS** | Hardcoded to `assets-source/r11.4-tts-poc/` (`:48, :206-217`), ignored by `.gitignore:34` (`/assets-source/`), and denied by `vite.config.ts:10`. |
| **5. Execution Safeguards** | Content-hash cache, atomic writes, retries & request limits | **WARNING** | No `fetch` timeout (`:328`), uncapped `Retry-After` delay (`:346-347`), no `.tmp` cleanup on failure (`:222-224, :480-486`), orphaned `.wav` if `--encode-mp3` fails (`:473-489`), and cache skips do not verify `wavSha256` (`:448`). |
| **6. Report Accuracy** | Consistency between `PHASE-1-AUDIT.md`, `PHASE-2-POC.md`, and code | **WARNING** | Sections 3, 4, and 6 of `PHASE-1-AUDIT.md` still document superseded `generateContent` / `gemini-2.5-flash-preview-tts` / `input.json` / `raw/` / `mp3/` / `32 tokens/sec`, contradicting `PHASE-1-AUDIT.md` Section 2.2, `PHASE-2-POC.md:17`, and the actual script. Several `PHASE-2-POC.md` claims overstate WAV validation and redaction coverage. |

**Overall recommendation:** **Do not run live generation yet.** Apply a small, targeted pre-flight hardening patch to `scripts/poc-gemini-tts.mjs` (add `store: false`, real WAV/PCM validation, `fetch` timeout + bounded `Retry-After`, full secret redaction, and `.tmp`/MP3 cleanup) and reconcile the stale sections of `PHASE-1-AUDIT.md` before requesting final owner approval for live PoC testing.

---

## Detailed Findings by Category

### 1. API Request Privacy

#### 1.1 Exact Outgoing Request Body — **FAIL** (`store: false` missing)
- **Code reference:** `scripts/poc-gemini-tts.mjs:24`, `scripts/poc-gemini-tts.mjs:238-263`, `scripts/poc-gemini-tts.mjs:324-335`
- **Observed outgoing request:**
  - Method & URL: `POST https://generativelanguage.googleapis.com/v1beta/interactions` (`:24, :328-329`)
  - Headers: `Content-Type: application/json`, `x-goog-api-key: <process.env.GEMINI_API_KEY>` (`:330-333`)
  - JSON body produced by `buildPayload(model, sample)` (`:238-263`):
    ```json
    {
      "model": "<gemini-3.8-flash-tts | gemini-3.8-flash-lite-tts>",
      "input": [
        {
          "type": "user_input",
          "content": [
            {
              "type": "text",
              "text": "<sample.text>",
              "annotations": [
                {
                  "type": "speech_metadata",
                  "style": "<sample.style>"
                }
              ]
            }
          ]
        }
      ],
      "response_format": { "type": "audio" },
      "generation_config": {
        "speech_config": [{ "voice": "<Kore | Charon | Zephyr>" }]
      }
    }
    ```
- **Finding:** `store: false` is **not** included in `buildPayload()`.
- **API support & verification status (no invented guarantees):**
  - Neither `docs/reviews/r11.4/PHASE-1-AUDIT.md` nor `docs/reviews/r11.4/PHASE-2-POC.md` documents the `store` parameter at all.
  - Per Google's Gemini Interactions API (`/v1beta/interactions`) documentation (`ai.google.dev`), `store` is a documented optional boolean parameter on the Interactions API that defaults to `true` (retaining request/response state server-side for multi-turn `previous_interaction_id` chaining and `background: true` jobs) and accepts `store: false` for stateless requests where server-side interaction storage is disabled.
  - **Explicit uncertainties & limitations:**
    1. Because no live request has been executed, whether `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` on `POST /v1beta/interactions` accept and enforce `store: false` without error has **not** been empirically confirmed against the live API.
    2. Even if `store: false` is accepted, it only disables Interactions API server-side conversation storage. It does **not** override Google AI Studio **Free Tier** Terms of Service, under which prompts and outputs may still be reviewed or used to improve Google products (`PHASE-1-AUDIT.md:72`, `PHASE-2-POC.md:27-28`). Paid Tier is governed by separate Google API data-handling terms (no model training, limited abuse/safety retention).

#### 1.2 Transport & Credential Header Hygiene — **PASS**
- **Code reference:** `scripts/poc-gemini-tts.mjs:24`, `scripts/poc-gemini-tts.mjs:328-335`
- API endpoint uses HTTPS only; `x-goog-api-key` is sent in the HTTP request header rather than as a `?key=` URL query parameter, preventing accidental URL-based key leakage in proxy logs or error messages.

---

### 2. Data Handling

#### 2.1 Transmitted Dialogue & Vocabulary Text — **PASS**
- **Code reference:** `scripts/poc-gemini-tts.mjs:61-85`, `scripts/poc-gemini-tts.mjs:88-154`, `src/features/market/mission.ts:37,72,105,128`, `src/features/ar/vocabulary.ts:9,11`
- The script transmits **only** the following 6 static, public educational utterances verbatim from repository source files, paired with static English `PERSONA_CONFIG` style directives (`:61-84`) and prebuilt voice names (`Kore`, `Charon`, `Zephyr`):

| Sample ID | Exact Transmitted `text` | Source File & Line |
| --- | --- | --- |
| `bu-sari-t0` | `"Sugeng enjing, Mbak. Badhe tumbas menapa?"` | `src/features/market/mission.ts:37` |
| `bu-sari-t3` | `"Sedayanipun gangsal welas ewu rupiyah, Mbak."` | `src/features/market/mission.ts:72` |
| `pak-budi-t1` | `"Badhe tumbas pinten, Mbak?"` | `src/features/market/mission.ts:105` |
| `pak-budi-t3` | `"Sampun, Mbak. Sedayanipun sangang ewu rupiyah."` | `src/features/market/mission.ts:128` |
| `vocab-bawang-merah` | `"Brambang"` | `src/features/ar/vocabulary.ts:9` |
| `vocab-kentang` | `"Kenthang"` | `src/features/ar/vocabulary.ts:11` |

- **Verified exclusions:** No learner session data, no `localStorage` checkpoints, no user PII, no local filesystem paths, no environment variables, and no Git metadata are included in the outgoing API payload.

#### 2.2 Local Persistence & Manifest/Cache Inspection — **WARNING**
- **Code reference:** `scripts/poc-gemini-tts.mjs:48-51`, `scripts/poc-gemini-tts.mjs:473-542`
- **Current filesystem state:** Confirmed `assets-source/r11.4-tts-poc` does **not** exist (`Test-Path` returned `False`). No cached files or manifests currently exist.
- **Where files would be written on a live run:** Strictly inside `assets-source/r11.4-tts-poc/`:
  - `audio/<sample-id>__<model-id>.wav` (and `.mp3` only when `--encode-mp3` is explicitly passed) (`:368-369, :473, :486`)
  - `metadata/<sample-id>__<model-id>.json` (`:370, :512`)
  - `manifest.json` (`:51, :515, :541`)
- **What is NOT persisted:** Raw HTTP request objects, HTTP headers, `GEMINI_API_KEY`, and raw Gemini JSON responses (including raw base64 or server `interaction_id`s) are not saved to disk.
- **Warning (`manifest.json` failure entries, `:518-541`):**
  - Success records (`:492-511`) contain only deterministic job metadata (`id`, `key`, `category`, `persona`, `sourcePath`, `text`, `model`, `voice`, `style`, `contentHash`, `status`, `responseMimeType`, `wrappedPcmToWav`, `wavFile`, `mp3File`, `wavBytes`, `wavSha256`, `generatedAt`). None of these fields contain secrets or PII.
  - Failure records (`:523-539`) persist `error: message` / `lastError: message` verbatim from `catch (error)`. If an error originates outside `callGeminiTts` (for example, `execFileSync` failing on local FFmpeg at `:481-485` or a runtime `fetch` failure), local absolute paths (including Windows username/workspace paths) or unredacted upstream strings could be persisted to `manifest.json`.

---

### 3. Logging and Error Handling

#### 3.1 API Key & Authorization Header Protection — **PASS**
- **Code reference:** `scripts/poc-gemini-tts.mjs:330-333`, `scripts/poc-gemini-tts.mjs:386`, `scripts/poc-gemini-tts.mjs:428-436`
- `GEMINI_API_KEY` is read exclusively from `process.env.GEMINI_API_KEY?.trim()` (`:428`).
- CLI argument parsing (`:156-204`) does not accept any API key flag (preventing shell history / process-list exposure).
- Dry-run logs only `present in environment (redacted)` or `not set (not required for dry-run)` (`:386`).
- Missing-key error (`:430-435`) prints only a placeholder (`<your-ai-studio-api-key>`).
- Request headers (`:330-333`) are never logged.

#### 3.2 Secret Redaction & Logged Content — **WARNING**
- **Code reference:** `scripts/poc-gemini-tts.mjs:341-352`, `scripts/poc-gemini-tts.mjs:412`, `scripts/poc-gemini-tts.mjs:519-520`, `scripts/poc-gemini-tts.mjs:530,536`, `scripts/poc-gemini-tts.mjs:551`
- **Redaction gaps:**
  1. Redaction (`rawErr.slice(0, 300).replace(/AIza[0-9A-Za-z\-_]+/g, '[REDACTED]')`, `:343`) is applied **only** to HTTP non-OK response bodies inside `callGeminiTts()`. It is **not** applied in the per-job `catch` block (`:519-541`) or the top-level `.catch` handler (`:550-553`).
  2. The regex only redacts strings matching `AIza[0-9A-Za-z\-_]+`. It does not redact the literal runtime `apiKey` value (if non-`AIza` format), `Bearer` tokens, or `x-goog-api-key` header fragments.
  3. On `--encode-mp3` failure, `execFileSync` (`:481-485`) throws an error whose `.message` includes the full local command path (`LOCAL_FFMPEG`, `job.wavPath`, `tmpMp3`), which is logged to stderr (`:520`) and saved to `manifest.json` (`:530, :536`).
- **Dialogue text in logs:**
  - In `--dry-run`, full dialogue/vocabulary text is intentionally printed to stdout (`:412`: `Text: "${job.sample.text}"`).
  - In live execution (`:465, :516`), full dialogue text is not logged to stdout, though an upstream HTTP error body could theoretically echo part of the input within the 300-character excerpt (`:343`).
  - Because all 6 utterances are public educational phrases from the repo, this poses no PII risk today, but should be kept in mind if the script is ever repurposed for private scripts.

---

### 4. Output Validation

#### 4.1 WAV Format, Audio Parameters & File Integrity — **FAIL**
- **Code reference:** `scripts/poc-gemini-tts.mjs:265-322`, `scripts/poc-gemini-tts.mjs:468-489`
- **What the script currently does:**
  ```js
  const { base64, mimeType } = extractAudioFromResponse(responseJson)
  const rawBuf = Buffer.from(base64, 'base64')
  const isRiffWav = rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF'
  const wavBuf = isRiffWav ? rawBuf : wrapPcmAsWav(rawBuf, 24000, 1, 16)
  ```
- **Specific validation gaps identified:**
  1. **No base64 or empty-payload validation (`:468-469`):** `Buffer.from(base64, 'base64')` silently strips invalid characters and can yield a `0`-byte buffer. `wrapPcmAsWav(rawBuf, 24000, 1, 16)` would then produce a `44`-byte header-only `.wav` with `0` audio samples and mark the job `status: 'ok'`.
  2. **Incomplete WAV container validation (`:470`):** Checks only `rawBuf.length >= 12` and bytes `0..3 === 'RIFF'`. It does **not** check:
     - Bytes `8..11 === 'WAVE'` (non-WAV RIFF files such as WebP or AVI would pass `:470`).
     - Presence and validity of the `fmt ` chunk and `data` chunk.
     - Audio format tag (`1` = linear PCM), sample rate (expected `24000 Hz`), channel count (expected `1` mono), or bit depth (expected `16`-bit).
     - RIFF chunk size (`offset 4`) and `data` subchunk size consistency against `rawBuf.length` (cannot detect truncated files).
     - Minimum non-zero audio data length / duration (cannot detect empty or corrupt 0-sample WAVs).
  3. **Unsafe blind PCM fallback (`:471`, `:304-322`):** When `isRiffWav` is `false`, the script unconditionally wraps `rawBuf` as **24 kHz, 1-channel, 16-bit PCM** without inspecting `mimeType`!
     - If the API returns compressed audio (`audio/mpeg`, `audio/mp3`, `audio/ogg`, `audio/opus`) or unexpected text/JSON, wrapping it in a PCM WAV header creates an unplayable/corrupt `.wav` marked `status: 'ok'`.
     - If the API returns `audio/l16;rate=16000` or `rate=48000`, hardcoding `24000` produces wrong playback speed/pitch.
     - Odd-byte PCM buffers are not rejected (16-bit PCM requires even byte length).
  4. **No MP3 verification (`:481-488`):** When `--encode-mp3` is enabled, the script checks only that `execFileSync` exits `0`, without checking that `job.mp3Path` exists and is non-empty.
  5. **No integrity verification on cache reuse (`:448`):** Cache hits verify `fs.existsSync(job.wavPath)` only — they do not verify file size `> 0` or matching `prev.wavSha256`.

---

### 5. Execution Safeguards

#### 5.1 Dry-Run Zero Network & Zero File Writes — **PASS**
- **Code reference:** `scripts/poc-gemini-tts.mjs:379-425`
- **Static verification:** When `--dry-run` is passed, `main()` runs only read-only checks (`assertIsolatedPath`, `fs.existsSync`, `loadManifest`) and returns at `:424`, strictly before `GEMINI_API_KEY` enforcement (`:428`), `callGeminiTts` / `fetch` (`:328, :467`), and all filesystem writes (`:473, :512, :515, :541`).
- **Empirical verification:** Executed `node scripts/poc-gemini-tts.mjs --dry-run` without `GEMINI_API_KEY` set: exited with code `0`, printed 6 planned jobs, and confirmed `Test-Path assets-source\r11.4-tts-poc` remained `False`.

#### 5.2 Output Isolation & Git / Vite Exclusion — **PASS**
- **Code reference:** `scripts/poc-gemini-tts.mjs:48-51, :206-217`, `.gitignore:34`, `vite.config.ts:10`
- `OUTPUT_ROOT` is hardcoded to `assets-source/r11.4-tts-poc/` (`:48`); there is no CLI flag to redirect output elsewhere (`:156-204`).
- `assertIsolatedPath()` (`:206-217`) explicitly rejects paths resolving outside `OUTPUT_ROOT` or inside `public/` or `dist/`.
- Verified via `git check-ignore -v`: `.gitignore:34` (`/assets-source/`) ignores generated audio and manifest paths (`assets-source/r11.4-tts-poc/audio/test.wav` and `assets-source/r11.4-tts-poc/manifest.json`).
- Verified in `vite.config.ts:10`: `'**/assets-source/**'` is listed in `server.fs.deny`, preventing Vite dev serving.

#### 5.3 Content-Hash Cache, Atomic Writes, Retry & Request Limits — **WARNING**
- **Content-hash cache (`:227-229, :371, :396, :448-457`):**
  - **Strengths:** SHA-256 hashes `{ model, voice, style, text }` cleanly; unchanged cached entries and pre-existing output files are skipped unless `--force` is passed.
  - **Gaps:** Does not include `store` (once added) in the cache hash; does not verify `wavSha256` on cache hit; and running `--encode-mp3` after a WAV-only run skips cached jobs without encoding MP3 unless `--force` (which forces an unnecessary new API call).
- **Atomic writes (`:219-225, :479-486`):**
  - **Strengths:** Uses `<path>.<pid>.tmp` + `fs.renameSync()` for WAV, metadata, and manifest writes, and `<mp3Path>.<pid>.tmp.mp3` + `fs.renameSync()` for MP3.
  - **Gaps:**
    1. No `try/finally` cleanup of temporary `.tmp` / `.tmp.mp3` files if writing or FFmpeg encoding fails.
    2. **Partial-failure orphan bug (`:473-489, :518-543`):** If `writeFileAtomic(job.wavPath, wavBuf)` succeeds (`:473`) and `--encode-mp3` subsequently throws (`:481-486`), the `catch` block records `status: 'failed'` in `manifest.json` while leaving `job.wavPath` on disk. On the next run without `--force`, `:453` (`fileExists && !opts.force`) skips the failed job permanently until `--force` is passed.
- **Retry limits & request limits (`:163, :194-196, :326-353, :458-462`):**
  - **Strengths:** Bounded `maxRetries = 2` (`:326`) retrying only HTTP `429` and `500–599` (`:344`), never `400/401/403`; `--max-requests` defaults to `6` (`:163`) and requires a positive integer (`:194`).
  - **Gaps:**
    1. **No request timeout (`:328`):** `fetch(API_ENDPOINT, ...)` passes no `AbortSignal.timeout(...)`; a stalled upstream socket could hang indefinitely.
    2. **Uncapped `Retry-After` (`:346-347`):** Accepts any positive numeric `Retry-After` header in seconds without a maximum clamp (e.g., `60s`), and ignores HTTP-date `Retry-After` values.
    3. **Request cap counts jobs, not HTTP retries (`:458-464`):** With `maxRequests = 6` and `maxRetries = 2`, worst-case HTTP requests on repeated 429/5xx is up to `18` calls (still bounded, though worth noting). `--max-requests` also has no explicit upper clamp beyond total job count (`6` single-model / `12` `--compare`).

---

### 6. Report Accuracy (`PHASE-1-AUDIT.md` & `PHASE-2-POC.md` vs. Implementation) — **WARNING**

Cross-checking both reports against `scripts/poc-gemini-tts.mjs` identified the following **outdated, inconsistent, or overly confident claims**:

| Document & Line(s) | Claim in Report | Actual Code / Verified Reality | Severity |
| --- | --- | --- | --- |
| `PHASE-1-AUDIT.md:3, :78` | `"no scripts implemented"` / `scripts/poc-gemini-tts.mjs — (not yet created)` | `scripts/poc-gemini-tts.mjs` is now implemented (553 lines). Status note is historical/stale relative to the Phase 2 update applied to Section 2.2. | Outdated |
| `PHASE-1-AUDIT.md:82, :85-86, :97-104` | Describes reading `assets-source/r11.4-tts-poc/input.json`, calling `POST .../models/{model}:generateContent` with `responseModalities: ["AUDIO"]`, `prebuiltVoiceConfig.voiceName`, `inlineData.data`, and writing `raw/<id>.wav` & `mp3/<id>.mp3`. | Contradicts `PHASE-1-AUDIT.md:66` and `scripts/poc-gemini-tts.mjs:19, :24, :49-50, :88-154, :238-263`, which read directly from `mission.ts` & `vocabulary.ts`, call `POST /v1beta/interactions`, and write `audio/<id>__<model>.wav` & `metadata/<id>__<model>.json`. | Outdated / Contradictory |
| `PHASE-1-AUDIT.md:87` | Lists `durationSec` in `manifest.json`. | `scripts/poc-gemini-tts.mjs:492-511` does not compute or write `durationSec`. | Outdated |
| `PHASE-1-AUDIT.md:115-116` | Mentions loading `.env.local` in memory and rejecting `--out` paths inside `public/` or `dist/`. | `scripts/poc-gemini-tts.mjs` does **not** load `.env.local` (reads `process.env.GEMINI_API_KEY` only, `:428`) and has **no `--out` flag** (`:156-204`). | Outdated |
| `PHASE-1-AUDIT.md:118, :134` | Projects costs and recommends Phase 2 using **`gemini-2.5-flash-preview-tts`** at **`$10.00/1M`** and **`~32 tokens/sec`**. | Directly contradicts `PHASE-1-AUDIT.md:65, :72` (`gemini-3.8-flash-tts`, `$9.00/1M`, `25 audio tokens/sec`) and `PHASE-2-POC.md:17-28`. | Outdated / Contradictory |
| `PHASE-2-POC.md:17, :19` | States Phase 1 corrections replaced `gemini-2.5-flash-preview-tts` / `generateContent` and updated pricing math to `25 audio tokens/sec`. | Only Section 2.2 of `PHASE-1-AUDIT.md` was updated; Sections 3.1, 4, and 6 were left with the superseded API and pricing. | Inaccurate |
| `PHASE-2-POC.md:38-44` | Lists the `v1beta/interactions` request schema without mentioning `store` / `store: false`. | Omits the fact that `/v1beta/interactions` defaults to `store: true` (server-side interaction retention) unless `store: false` is sent. | Privacy omission |
| `PHASE-2-POC.md:45` | Claims script `"inspects for RIFF WAV header and wraps raw 24 kHz 16-bit mono PCM if needed"`. | Overstates validation: `:470-471` only checks the 4-byte `'RIFF'` prefix and blindly wraps any non-`'RIFF'` payload as 24 kHz 16-bit mono PCM without checking `'WAVE'`, `fmt `/`data`, or `mimeType`. | Overly confident |
| `PHASE-2-POC.md:80` | Claims `"failures are logged with key-pattern redaction"`. | Overstates coverage: redaction (`:343`) runs only on HTTP response bodies in `callGeminiTts`, not on non-HTTP exceptions or runtime `apiKey` values in `:519-541, :551`. | Overly confident |
| `PHASE-2-POC.md:83` vs `scripts/poc-gemini-tts.mjs:419-420` | Reports two-model `--compare` Paid Tier estimate as `~$0.0064–$0.0077 USD`. | Script `:419` prices all `--compare` jobs using `opts.models[0]` (`$9.00/1M`) only, ignoring the lower `$6.00/1M` rate for `flash-lite-tts` (and omitting negligible input text tokens). | Minor inaccuracy |

---

## Remaining Risks & Limitations

1. **Server-side retention & Free Tier data review:** Until `store: false` is added and tested live, `/v1beta/interactions` defaults to server-side interaction storage (`store: true`). Separately, using a Google AI Studio Free Tier key permits Google to review/use prompts and outputs to improve products regardless of `store: false`.
2. **Unverified live API envelope & model access:** The exact response shape (`output_audio` vs. `steps` vs. `outputs`), returned `mimeType`, Free Tier rate limits, and acceptance of `store: false` on `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` have not yet been tested against the live endpoint.
3. **Silent/corrupt audio acceptance risk:** Without full WAV header parsing (`RIFF`/`WAVE`/`fmt `/`data`), `mimeType` validation before PCM wrapping, and non-zero sample verification, a malformed or non-PCM response could be written as a broken `.wav` and cached as `status: 'ok'`.
4. **Javanese Krama linguistic fidelity:** As already noted in both Phase 1 and Phase 2 reports, prompt instructions cannot guarantee accurate Javanese retroflex consonants (`dh`/`th`) or rounded `/ɔ/` vowels; native-speaker auditioning remains mandatory before any future production promotion.
5. **Network hang risk:** Lack of an explicit `fetch` timeout and uncapped `Retry-After` could stall a local run indefinitely during upstream outages.

---

## Clear Recommendation for Next Step

**Recommended next step: Perform one small, targeted pre-flight hardening pass (no live API calls yet) before requesting project-owner approval for live PoC execution:**

1. **Add `store: false` to `buildPayload()`** in `scripts/poc-gemini-tts.mjs` (and include `store` in the content hash), and note in the run log that live confirmation of `store: false` acceptance on `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` is the first check during the approved live run.
2. **Add strict WAV & PCM validation** in `scripts/poc-gemini-tts.mjs`:
   - Reject empty or invalid base64 payloads.
   - For WAV payloads, parse and verify `RIFF`, `WAVE`, `fmt ` (PCM tag `1`, expected sample rate/channels/bit depth), `data` chunk presence, non-zero audio bytes, and buffer-size integrity; record verified `sampleRate`, `channels`, `bitsPerSample`, and `durationSec` in metadata/manifest.
   - Only wrap raw PCM when `mimeType` explicitly indicates PCM (`audio/l16` / `audio/pcm`), parse `rate=` if present, reject odd byte lengths, and fail cleanly on unexpected formats (such as MP3/OGG/text).
3. **Harden error redaction, timeouts, and atomic cleanup:**
   - Centralize a `redactSecrets(text, apiKey)` helper applied to **all** stderr logs and `manifest.json` error fields (redacting exact `apiKey`, `AIza...`, `Bearer ...`, and `x-goog-api-key`).
   - Add `AbortSignal.timeout(30_000)` to `fetch` and clamp `Retry-After` to a safe ceiling (e.g., `<= 60_000 ms`).
   - Clean up `.tmp` / `.tmp.mp3` in `try/finally`, and avoid leaving an unrecorded `.wav` if `--encode-mp3` fails.
4. **Reconcile `PHASE-1-AUDIT.md` and `PHASE-2-POC.md`** (or explicitly mark Sections 3–6 of `PHASE-1-AUDIT.md` as historical pre-Phase-2 notes superseded by `PHASE-2-POC.md`) so no contradictory `generateContent` / `gemini-2.5-flash-preview-tts` guidance remains.
5. **Only after those fixes pass `--dry-run` verification and project-owner sign-off**, proceed to a capped 1-sample smoke test (confirming `store: false`, live response envelope, and WAV validation) followed by the 6-sample PoC run.

---

## Phase 3 & Phase 3.1 Pre-Flight Hardening Remediation Status

All confirmed **FAIL** and **WARNING** findings from this audit were addressed in the Phase 3 and Phase 3.1 pre-flight hardening passes (see [PHASE-3-HARDENING-REPORT.md](PHASE-3-HARDENING-REPORT.md)) without making any live API requests or modifying production application code:

| Original Audit Finding | Original Verdict | Remediation Status | Verification |
| --- | --- | --- | --- |
| `store: false` omitted from `buildPayload()` | **FAIL** | **REMEDIATED** (`store: false` added to `buildPayload()` and `contentHash()`; explicitly distinguished from Google AI Studio Free Tier content-use terms — `store: false` controls Interactions API server-side interaction-state storage only and does not override Free Tier data-use policy) | `check-r11.4-tts-poc.mjs` (`request-serialization-store-false`) |
| Incomplete WAV/PCM validation & blind PCM wrapping | **FAIL** | **REMEDIATED** (strict base64 decode, RIFF/WAVE + `fmt ` + `data` chunk validation, 24 kHz mono signed 16-bit little-endian PCM + non-empty check; raw PCM wrapped only for explicit `audio/l16` / `audio/pcm` after validating signed 16-bit LE parameters, rejecting unsupported MIME types) | `check-r11.4-tts-poc.mjs` (`wav-valid-and-invalid-headers-chunks`, `wav-invalid-params-and-empty-payload`) |
| Incomplete secret redaction & unredacted manifest errors | **WARNING** | **REMEDIATED** (centralized `redactSecrets()` across HTTP errors, per-job `catch`, top-level `catch`, and `manifest.json`; redacts secrets **before** 300-char truncation; case-insensitive Windows repo & user-profile path redaction; dry-run no longer logs full dialogue payloads) | `check-r11.4-tts-poc.mjs` (`secret-redaction`, `dry-run-zero-network-zero-writes-no-dialogue-log`) |
| Missing `fetch` timeout, uncapped `Retry-After` & retry-amplified request cap | **WARNING** | **REMEDIATED** (`FETCH_TIMEOUT_MS = 30_000` via `AbortSignal.timeout`, `MAX_RETRY_AFTER_MS = 60_000` clamping numeric & HTTP-date headers, explicit `--max-retries` and `--max-http-attempts` flags enabling a strict 1-HTTP-attempt smoke-test mode) | `check-r11.4-tts-poc.mjs` (`fetch-timeout-and-retry-after-clamping`, `one-attempt-smoke-test-limits`) |
| Temp-file cleanup, MP3 partial-WAV cleanup, cross-drive isolation & cache SHA-256 check | **WARNING** | **REMEDIATED** (staged `.tmp` / `.stage.mp3` atomic promotion preserves any previously valid WAV on `--force` MP3 failure and keeps `manifest.json` consistent with disk; `checkCachedWav()` verifies on-disk WAV SHA-256; `assertIsolatedPath()` handles Windows cross-drive paths accurately) | `check-r11.4-tts-poc.mjs` (`atomic-write-temp-cleanup`, `cache-sha256-verification-and-mismatch`, `mp3-encoding-failure-cleans-partial-wav-and-tmp`, `force-mp3-failure-preserves-existing-valid-wav`, `windows-cross-drive-path-isolation`) |
| Outdated/overstated claims in `PHASE-1-AUDIT.md` & `PHASE-2-POC.md` | **WARNING** | **REMEDIATED** (Sections 3, 4, 6 of `PHASE-1-AUDIT.md`, Sections 3 & 5 of `PHASE-2-POC.md`, and warning counts/line references across R11.4 reports reconciled with actual hardened implementation) | Reviewed in `PHASE-3-HARDENING-REPORT.md` |

---

## Strict Compliance Statement

**Audit-only confirmation:** During this audit, **no live API request was made, no audio was generated, no API key was requested, created, modified, or exposed, no dependencies were installed, no production application code or TTS script was modified, no Git branch was changed, and no commit or push occurred.** Only this audit report (`docs/reviews/r11.4/FINAL-PRIVACY-AUDIT.md`) was created.
