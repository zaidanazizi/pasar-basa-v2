# R11.4 — Phase 2: Automated Gemini TTS Proof of Concept

**Status:** PoC script implemented and **dry-run verified** — **zero real Gemini API calls made, zero audio files generated, zero packages installed, zero production files modified.** Stopping here for project-owner approval before running any live API request.

---

## 1. Official Documentation References & Phase 1 Corrections

Re-verified against current official Google AI documentation (`ai.google.dev`) before implementation:

- Speech Generation (TTS): `https://ai.google.dev/gemini-api/docs/speech-generation`
- Models Catalog: `https://ai.google.dev/gemini-api/docs/models`
- Pricing & Tiers: `https://ai.google.dev/gemini-api/docs/pricing`
- Billing & Rate Limits: `https://ai.google.dev/gemini-api/docs/billing` · `https://ai.google.dev/gemini-api/docs/rate-limits`

### Corrections Applied to Phase 1 Audit (`PHASE-1-AUDIT.md`)
- Replaced superseded `gemini-2.5-flash-preview-tts` / `generateContent` recommendation with the verified current **Gemini 3.8 Flash TTS family** (`gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts`) and the recommended **`POST https://generativelanguage.googleapis.com/v1beta/interactions`** endpoint.
- Updated audio format details: unary `v1beta/interactions` requests return standard **WAV (`audio/wav`, 24 kHz mono 16-bit PCM with RIFF header)** by default (with automatic raw-PCM WAV wrapping fallback if a raw `audio/l16` payload is returned).
- Updated pricing math to **25 audio tokens/sec** per current official Gemini 3.8 TTS pricing.

---

## 2. Verified Model IDs, Availability & Pricing

| Model ID | Role | Languages | Free Tier (AI Studio) | Paid Tier Pricing (per 1M tokens, 25 audio tokens/sec) |
| --- | --- | ---: | --- | --- |
| **`gemini-3.8-flash-tts`** *(default)* | Flagship studio-grade TTS, rich style/acting control | 132 (includes Javanese) | Yes (rate-limited; data may be reviewed to improve products) | Input: \$0.50 (\$1.00 from Jan 1, 2027) · Output audio: \$9.00 (\$18.00 from Jan 1, 2027) |
| **`gemini-3.8-flash-lite-tts`** *(comparison)* | High-throughput, low-latency, cost-efficient TTS | 103 | Yes (rate-limited; data may be reviewed to improve products) | Input: \$0.50 (\$1.00 from Jan 1, 2027) · Output audio: \$6.00 (\$12.00 from Jan 1, 2027) |

- **Billing note:** Consumer **Google AI Pro / Gemini Advanced** subscriptions are separate from Gemini API billing and do **not** cover API usage or grant API rate limits.
- **Comparison support:** `scripts/poc-gemini-tts.mjs` supports explicit `--model <id>` selection as well as `--compare` to generate both models side-by-side under separate deterministic filenames. Neither mode activates billing automatically.

---

## 3. API Implementation Details (`scripts/poc-gemini-tts.mjs`)

- **Zero new dependencies:** Built purely on Node 24 built-ins (`fetch`, `node:fs`, `node:path`, `node:crypto`, `node:child_process`). The `@google/genai` SDK is **not** needed for this PoC.
- **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- **Authentication:** `x-goog-api-key` header populated strictly from `process.env.GEMINI_API_KEY` (never hardcoded, never logged, never written to metadata/manifest, never passed via CLI arguments).
- **Request schema:**
  - `model`: explicitly selected verified model ID
  - `store`: `false` (documented Interactions API stateless flag controlling server-side interaction-state storage; separate from — and does **not** override — Google AI Studio Free Tier content-use/data-review terms; live acceptance on `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` still requires live confirmation)
  - `input`: `[{ type: "user_input", content: [{ type: "text", text, annotations: [{ type: "speech_metadata", style }] }] }]`
  - `response_format`: `{ type: "audio" }`
  - `generation_config`: `{ speech_config: [{ voice }] }`
- **Response handling & WAV validation:** Checks `output_audio.data`, `steps[type=model_output].content[type=audio].data`, and `outputs[type=audio].data`; strictly decodes base64; validates `RIFF`/`WAVE` signatures, `fmt ` and `data` chunks, linear PCM format (`1`), `24000 Hz`, mono (`1` channel), signed `16`-bit little-endian samples, and non-empty audio payload. Wraps raw PCM **only** for `audio/l16` or `audio/pcm` after validating signed 16-bit little-endian parameters (never guesses or wraps unsupported MIME types). Preserves original `.wav` by default; optional `--encode-mp3` encodes normalized `48000 Hz`, mono, `64 kb/s` MP3 only if existing local FFmpeg is detected (does not install FFmpeg), staging outputs atomically so any previously valid `.wav` is preserved if `--force` MP3 encoding fails.

---

## 4. Six Representative Samples & Voice Configurations

All 6 texts are read verbatim from existing source files (no rewriting, translating, or editing):

| Sample ID | Category | Source Path | Exact Source Text | Voice | Style Goal |
| --- | --- | --- | --- | --- | --- |
| `bu-sari-t0` | Seller dialogue | `src/features/market/mission.ts` (`sellers["bu-sari"].turns[0].line`) | `"Sugeng enjing, Mbak. Badhe tumbas menapa?"` | `Kore` | Warm, polite female vendor speaking Javanese Krama at natural pace |
| `bu-sari-t3` | Seller dialogue | `src/features/market/mission.ts` (`sellers["bu-sari"].turns[3].line`) | `"Sedayanipun gangsal welas ewu rupiyah, Mbak."` | `Kore` | Warm, polite female vendor speaking Javanese Krama at natural pace |
| `pak-budi-t1` | Seller dialogue | `src/features/market/mission.ts` (`sellers["pak-budi"].turns[1].line`) | `"Badhe tumbas pinten, Mbak?"` | `Charon` | Friendly, mature male vendor speaking Javanese Krama at natural pace |
| `pak-budi-t3` | Seller dialogue | `src/features/market/mission.ts` (`sellers["pak-budi"].turns[3].line`) | `"Sampun, Mbak. Sedayanipun sangang ewu rupiyah."` | `Charon` | Friendly, mature male vendor speaking Javanese Krama at natural pace |
| `vocab-bawang-merah` | AR vocabulary | `src/features/ar/vocabulary.ts` (`id: "bawang-merah"`) | `"Brambang"` | `Zephyr` | Clear, calm female instructor pronouncing single Javanese word |
| `vocab-kentang` | AR vocabulary | `src/features/ar/vocabulary.ts` (`id: "kentang"`) | `"Kenthang"` | `Zephyr` | Clear, calm female instructor pronouncing single Javanese word |

All style prompts explicitly instruct: natural Javanese pronunciation, appropriate Krama register where relevant, clear articulation, natural conversational pacing, **no translation or paraphrasing**, **no additional spoken words**, and **no background music or sound effects**.

---

## 5. Security, Cost & Isolation Safeguards

- **Strict output isolation:** Every write is asserted by `assertIsolatedPath()` to resolve strictly inside `assets-source/r11.4-tts-poc/` (already gitignored via `/assets-source/` in `.gitignore` and blocked from Vite dev serving in `vite.config.ts`). Writes to `public/` or `dist/` are unconditionally rejected.
- **Output structure:**
  ```text
  assets-source/
    r11.4-tts-poc/
      audio/
        <sample-id>__<model-id>.wav
      metadata/
        <sample-id>__<model-id>.json
      manifest.json
  ```
- **Duplicate & overwrite protection:** SHA-256 content hash of `{ model, voice, style, text, store }` plus on-disk WAV SHA-256 integrity verification (`wavSha256`) are checked against `manifest.json`; unchanged verified entries and existing output files are skipped unless `--force` is explicitly supplied.
- **Atomic writes, timeouts & safe retries:** Outputs stage to temporary `.tmp` / `.stage.mp3` paths and promote atomically only after generation, validation, and optional MP3 encoding succeed — preserving any previously valid `.wav` if `--force` MP3 encoding fails and cleaning up all temp files on failure. Outgoing `fetch` calls enforce a 30 s timeout (`AbortSignal.timeout`); HTTP `429` and `5xx` retry at most `--max-retries` times (default `2`; `0` disables retries) with `Retry-After` clamped to 60 s / bounded exponential backoff, and `--max-http-attempts <N>` enforces a hard global cap on total outgoing HTTP attempts across the run. Centralized `redactSecrets()` sanitizes console output, errors (redacting secrets **before** 300-char truncation), and `manifest.json` failure records (redacting runtime `apiKey`, `AIza...`, `Bearer`, `x-goog-api-key`, `authorization`, `?key=`, case-insensitive Windows repo paths, and user-profile paths); full dialogue payloads are not logged.
- **Estimated PoC cost (audio output tokens only; input text tokens are negligible at < \$0.0002):**
  - Single model (6 clips, ~17 s audio ≈ 427 audio tokens): **\$0.00** on Free Tier; **~\$0.00384 USD** on Paid Tier (`gemini-3.8-flash-tts`).
  - Two-model comparison (12 clips, ~34 s audio ≈ 854 audio tokens): **\$0.00** on Free Tier; **~\$0.00641 USD** on Paid Tier (summing `gemini-3.8-flash-tts` at \$9.00/1M + `gemini-3.8-flash-lite-tts` at \$6.00/1M).

---

## 6. Dry-Run Verification Results

Executed:
1. `node scripts/poc-gemini-tts.mjs --dry-run` — **PASS**
   - Discovered all 6 exact source samples (`bu-sari-t0`, `bu-sari-t3`, `pak-budi-t1`, `pak-budi-t3`, `vocab-bawang-merah`, `vocab-kentang`).
   - Assigned distinct voices (`Kore`, `Charon`, `Zephyr`), computed SHA-256 content hashes, verified isolated output paths under `assets-source/r11.4-tts-poc/audio/`, detected local FFmpeg as available for optional `--encode-mp3`, made **0 API calls**, and wrote **0 files**.
2. `node scripts/poc-gemini-tts.mjs --compare --dry-run --max-requests 12` — **PASS**
   - Planned all 12 deterministic jobs (`6 × gemini-3.8-flash-tts` + `6 × gemini-3.8-flash-lite-tts`), made **0 API calls**, and wrote **0 files**.
3. Missing `GEMINI_API_KEY` & invalid `--model` guard checks — **PASS** (exit code 1 with clear remediation message, zero network requests).

---

## 7. Exact Commands for Real Generation (After Project-Owner Approval)

In PowerShell (setting the key only in the current shell session — never committing it):

```powershell
$env:GEMINI_API_KEY = "<your-ai-studio-api-key>"

# Option A: Single-model PoC (6 requests, default gemini-3.8-flash-tts)
node scripts/poc-gemini-tts.mjs --model gemini-3.8-flash-tts --max-requests 6

# Option B: Side-by-side comparison of Flash vs Flash-Lite (12 requests total)
node scripts/poc-gemini-tts.mjs --compare --max-requests 12

# Optional: add --encode-mp3 to also generate 48kHz mono 64kbps MP3 copies via local FFmpeg
```

---

## 8. Remaining Uncertainties About Javanese Pronunciation Quality

Prompt instructions **do not guarantee** linguistically accurate Javanese Krama. Real auditioning after Phase 2 generation must verify:
1. Authentic Javanese retroflex consonants (`dh` in *badhe*, `th` in *kenthang*) and rounded `/ɔ/` (`å`) vowels (*menapa*, *sedayanipun*).
2. Whether `gemini-3.8-flash-lite-tts` (103 languages) supports Javanese with comparable fidelity to `gemini-3.8-flash-tts` (132 languages).
3. Whether `v1beta/interactions` on the user’s AI Studio Free Tier key returns `audio/wav` cleanly without extra spoken preamble or rate-limit blocks.
4. Formal native-speaker Javanese review before any future promotion to `public/assets/`.
