# R11.4 — Gemini TTS Automation: Phase 1 Audit & Proof-of-Concept Plan

**Status:** Phase 1 Audit & Planning complete; later reconciled with Phase 2 (`PHASE-2-POC.md`) and Phase 3 pre-flight hardening (`PHASE-3-HARDENING-REPORT.md`). **No live API calls made, no audio generated, no packages installed, and no production files modified.**

---

## 1. Existing Dialogue & Audio Architecture Audit

### 1.1 Dialogue Data Structures

| Source File | Scope | Structure | Current Audio Status |
| --- | --- | --- | --- |
| [`src/features/market/mission.ts`](../../../src/features/market/mission.ts) | **Bu Sari** (`kios-sayur`, 4 turns) & **Pak Budi** (`kios-buah`, 4 turns) | `sellers: Record<SellerId, SellerMeta>` where each `Turn` holds `{ line, translation, goal, item?, options: [response, explanation][], answer }`. | **No audio yet.** Seller lines render as text in `SellerPanel.tsx`. |
| [`src/features/ar/vocabulary.ts`](../../../src/features/ar/vocabulary.ts) | **7 AR vocabulary items** (`cabai`, `tomat`, `pisang`, `bawang-merah`, `bawang-putih`, `kentang`, `bayam`) | `vocabulary` array of `{ id, term, meaning, model, span? }`. | **7 MP3 files live** at `public/assets/ar/${id}.mp3`. |
| [`src/features/welcome/WelcomeScreen.tsx`](../../../src/features/welcome/WelcomeScreen.tsx) & `NadiaGreeting.tsx` | **Nadia** welcome screen | Muted looping WebM (`public/assets/nadia/welcome.webm`) + headline `"Ayo, sinau basa Jawa."` & subtitle. | **No spoken dialogue** (visual greeting only; not a TTS target). |
| [`src/features/briefing/MissionBriefing.tsx`](../../../src/features/briefing/MissionBriefing.tsx) | **Ibu** mission briefing | Static Indonesian heading/body + 3-item shopping list (`Cabai`, `Tomat`, `Pisang`). | **No spoken dialogue** (text briefing only). |

### 1.2 Seller Dialogue Inventory (`src/features/market/mission.ts`)

**Bu Sari (`bu-sari` · Kios Sayur · female market vendor, Javanese Krama):**
1. `bu-sari-t0`: `"Sugeng enjing, Mbak. Badhe tumbas menapa?"`
2. `bu-sari-t1`: `"Badhe tumbas menapa malih, Mbak?"`
3. `bu-sari-t2`: `"Sampun, Mbak."`
4. `bu-sari-t3`: `"Sedayanipun gangsal welas ewu rupiyah, Mbak."`

**Pak Budi (`pak-budi` · Kios Buah · male market vendor, Javanese Krama):**
1. `pak-budi-t0`: `"Sugeng enjing, Mbak. Badhe tumbas menapa?"`
2. `pak-budi-t1`: `"Badhe tumbas pinten, Mbak?"`
3. `pak-budi-t2`: `"Badhe dipunbungkus, Mbak?"`
4. `pak-budi-t3`: `"Sampun, Mbak. Sedayanipun sangang ewu rupiyah."`

*(Total: 8 seller turns across 2 distinct speaker personas, plus 7 AR single-word vocabulary items = 15 total candidate utterances across the whole app.)*

### 1.3 Existing Audio Assets, Naming & Playback
- **Naming convention:** `public/assets/ar/${id}.mp3` (kebab-case vocabulary IDs).
- **Audio encoding standard:** All 7 shipped MP3s (`cabai.mp3`, `tomat.mp3`, `pisang.mp3`, `bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3`) are **`48000 Hz`, mono, `64 kb/s` MP3** (~10–22 KB each).
- **Provenance status (per [`docs/reviews/r11.3/ASSET-INVENTORY.md`](../r11.3/ASSET-INVENTORY.md)):**
  - `cabai.mp3`, `tomat.mp3`, `pisang.mp3`: copied from original Pasar Basa repo (voice-actor/redistribution permission needs confirmation).
  - `bawang-merah.mp3`, `bawang-putih.mp3`, `kentang.mp3`, `bayam.mp3`: temporary R12.5 Google Translate TTS (`tl=jv`) files normalized via local `ffmpeg`; explicitly flagged for replacement before unrestricted public release.
- **Playback component ([`src/components/ui/AudioControl.tsx`](../../../src/components/ui/AudioControl.tsx)):** Reusable `<AudioControl src={...} word={...} />` using native `<audio preload="none">`, user-gesture play/pause toggle, unmount cleanup, error retry (`player.load()`), and accessible `role="status"` fallback (`Audio belum bisa diputar. Coba lagi.`). Currently mounted in `VocabularyPanel` (`CameraScreen.tsx`).

### 1.4 Recommended Initial Phase 2 PoC Test Subset (6 Utterances)
To evaluate voice naturalness, speaker differentiation, Javanese Krama phonology, and single-word pacing at minimal cost, Phase 2 should start with **6 representative entries**:
1. `bu-sari-t0`: `"Sugeng enjing, Mbak. Badhe tumbas menapa?"` (warm female Krama greeting + `dh` in *badhe*, rounded `a` in *menapa*)
2. `bu-sari-t3`: `"Sedayanipun gangsal welas ewu rupiyah, Mbak."` (longer Krama number phrase)
3. `pak-budi-t1`: `"Badhe tumbas pinten, Mbak?"` (friendly male Krama question)
4. `pak-budi-t3`: `"Sampun, Mbak. Sedayanipun sangang ewu rupiyah."` (male Krama closing + price)
5. `vocab-bawang-merah`: `"Brambang"` (single-word AR vocabulary comparison against R12.5 temp MP3)
6. `vocab-kentang`: `"Kenthang"` (single-word retroflex `th` test against R12.5 temp MP3)

---

## 2. Official Gemini TTS API Requirements

### 2.1 Official Documentation References
- Gemini API Speech Generation (Text-to-Speech): `https://ai.google.dev/gemini-api/docs/speech-generation`
- Gemini API Models: `https://ai.google.dev/gemini-api/docs/models`
- Gemini API Pricing & Tiers: `https://ai.google.dev/gemini-api/docs/pricing`
- Gemini API Billing & Rate Limits: `https://ai.google.dev/gemini-api/docs/billing` · `https://ai.google.dev/gemini-api/docs/rate-limits`

### 2.2 Verified Facts vs. Assumptions to Test in Phase 2

| Requirement | Verified Official Documentation Fact | Open Question / Phase 2 Verification |
| --- | --- | --- |
| **Available TTS models** | **`gemini-3.8-flash-tts`** (flagship studio-grade TTS, 132 languages including Javanese, rich style control) and **`gemini-3.8-flash-lite-tts`** (high-throughput, low-latency, cost-efficient TTS, 103 languages). Supersede earlier preview models (`gemini-2.5-flash-preview-tts`, `gemini-3.1-flash-tts-preview`). | Verify live access on user’s AI Studio key in Phase 2. |
| **API method & REST schema** | Official docs recommend **`POST https://generativelanguage.googleapis.com/v1beta/interactions`** (or `@google/genai >= 2.24.0` `client.interactions.create(...)`) with `model`, `input` (`type: "user_input"`, `text`, `annotations: [{ type: "speech_metadata", style }]`), `response_format: { type: "audio" }`, and `generation_config: { speech_config: [{ voice }] }`. Zero extra npm SDK required — Node 24’s built-in `fetch` calls REST directly. | Confirm live `v1beta/interactions` response envelope (`output_audio.data` / `steps[].content[]`). |
| **Voice configuration** | **30 prebuilt voices** across female and male profiles (e.g., `Kore`, `Zephyr`, `Leda`, `Aoede`, `Charon`, `Puck`, `Fenrir`), plus custom voice IDs (`voice_...`) and multi-speaker configs. | Audition `Kore` (Bu Sari), `Charon` (Pak Budi), and `Zephyr` (AR vocabulary). |
| **Style instructions & languages** | Supports structured `speech_metadata.style` natural-language instructions for tone, pacing, warmth, and register. Indonesian (`id-ID`) and Javanese (`jv` / `jv-ID`) are listed in Gemini speech language support (`gemini-3.8-flash-tts`: 132 languages; `gemini-3.8-flash-lite-tts`: 103 languages). | **Assumption to test:** Whether prompt-directed delivery produces natural **Javanese Krama** phonology (rather than Indonesian-accented reading) must be verified empirically in Phase 2, and whether `flash-lite-tts` also includes Javanese in its 103-language set. |
| **Audio output format** | Unary requests to `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` default to standard **WAV (`audio/wav`, 24 kHz mono 16-bit PCM with RIFF header)** returned as base64. Headerless `audio/l16` PCM is available as a streaming/explicit alternative. | Preserve original `.wav` for lossless inspection; optionally encode to project-standard `48000 Hz`, mono, `64 kb/s` MP3 using existing local `ffmpeg` if needed. |
| **Authentication** | API key from Google AI Studio passed via HTTP header `x-goog-api-key: $GEMINI_API_KEY` (never in URL query strings in logs). | Confirm user’s AI Studio key is active in local environment without committing it. |
| **Billing & Google AI Pro** | **Verified:** Consumer **Google AI Pro / Gemini Advanced** subscriptions are **completely separate** from Gemini Developer API billing and do **NOT** cover API usage or grant API rate limits. | Confirm whether Free Tier quota is sufficient for the 6-line PoC; never activate billing automatically. |
| **Publicly documented pricing** | Both **`gemini-3.8-flash-tts`** and **`gemini-3.8-flash-lite-tts`** offer a limited **Free Tier** on Google AI Studio (prompts/outputs may be reviewed to improve products). **Paid Tier** (at **25 audio tokens/sec**): `gemini-3.8-flash-tts` is **\$0.50/1M input** (\$1.00 from Jan 1, 2027) & **\$9.00/1M audio output** (\$18.00 from Jan 1, 2027); `gemini-3.8-flash-lite-tts` is **\$0.50/1M input** (\$1.00 from Jan 1, 2027) & **\$6.00/1M audio output** (\$12.00 from Jan 1, 2027). | Re-check live pricing page immediately before enabling any Paid Tier run. |

---

## 3. Proposed Isolated Automation Workflow

### 3.1 Implemented Script Architecture (`scripts/poc-gemini-tts.mjs`)

Zero new npm dependencies: uses Node 24 built-in `fetch`, `node:crypto`, `node:fs`, `node:child_process` (calling the existing local `ffmpeg` binary for optional MP3 encoding).

1. **Input loading:** Reads the 6 PoC utterances verbatim from `src/features/market/mission.ts` and `src/features/ar/vocabulary.ts` (no separate `input.json` required; zero dialogue rewriting).
2. **Hash & skip check:** Computes `sha256(model + voice + style + text + store)` per entry. If `manifest.json` already records `status: "ok"` with the exact same content hash and the on-disk `.wav` matches the recorded `wavSha256`, **skip** unless `--force` is passed.
3. **Dry-run & cap guard:** Supports `--dry-run` (prints planned entries and estimated token/cost without network calls, file writes, or full dialogue text logs), `--ids <csv>`, `--compare`, and `--max-requests <N>` (default `6`).
4. **API request:** Sends `POST https://generativelanguage.googleapis.com/v1beta/interactions` with `x-goog-api-key: process.env.GEMINI_API_KEY`, `store: false`, `input` (`user_input` + `speech_metadata.style`), `response_format: { type: "audio" }`, and `generation_config.speech_config: [{ voice }]`, protected by a 30 s `AbortSignal.timeout`.
5. **Decode, validate & optional encode:** Strictly decodes base64, validates RIFF/WAVE + `fmt ` + `data` chunks (24 kHz mono 16-bit PCM, non-empty payload; wraps raw PCM only when MIME explicitly indicates PCM), writes `audio/<id>__<model>.wav`, and optionally encodes a normalized `48000 Hz`, mono, `64 kb/s` MP3 to `audio/<id>__<model>.mp3` via local `ffmpeg` when `--encode-mp3` is passed.
6. **Atomic write & manifest update:** Writes outputs to `<file>.<pid>.<rand>.tmp` then renames on success (cleaning up `.tmp` on failure and removing partial `.wav` if optional MP3 encoding fails). Writes per-clip metadata to `metadata/<id>__<model>.json` and updates `manifest.json` with verified WAV parameters (`sampleRate`, `channels`, `bitsPerSample`, `durationSec`, `wavSha256`).
7. **Non-destructive failure handling:** On HTTP 429/5xx, retries with bounded exponential backoff (max 2 retries, clamping `Retry-After` to 60 s). On permanent failure, applies centralized secret redaction across logs and `manifest.json`, marks `status: "failed"`, and **never** overwrites or deletes any prior successful audio file.

### 3.2 Experimental Folder Structure (100% Isolated from Production)

Placed under `/assets-source/`, which is **already excluded** from Git (`.gitignore:34`) and Vite dev serving (`vite.config.ts:10`), guaranteeing zero accidental leakage into `public/assets/` or `dist/`:

```text
assets-source/
  r11.4-tts-poc/
    manifest.json                      # Generation ledger, content hashes, WAV SHA-256, status
    audio/                             # 24 kHz 16-bit mono PCM WAV (+ optional --encode-mp3)
      bu-sari-t0__gemini-3.8-flash-tts.wav
      ...
    metadata/                          # Per-clip JSON metadata records
      bu-sari-t0__gemini-3.8-flash-tts.json
      ...
```

Production promotion (if ever approved in a later milestone) remains a **separate, explicit human-reviewed copy step** after native-speaker auditory approval — never performed automatically by the TTS script.

---

## 4. Security & Cost Evaluation

| Risk Area | Mitigation Strategy |
| --- | --- |
| **API key exposure** | Read exclusively from `process.env.GEMINI_API_KEY` (never from CLI flags or committed files). Never log request headers, never write keys into `manifest.json` or reports, and apply centralized secret redaction across logs and error records. Verify `.env` and `.env.*` remain gitignored (`.gitignore:17-18`). |
| **Accidental overwrite of production audio** | Hardcode output root to `assets-source/r11.4-tts-poc/` (no `--out` override) and enforce `assertIsolatedPath()` rejecting any path outside `assets-source/r11.4-tts-poc/` or inside `public/` or `dist/`. |
| **Accidental duplicate billing / runaway loops** | Content-hash + WAV SHA-256 verification in `manifest.json` skips unchanged lines; `--dry-run` previews requests before spending; `--max-requests` hard cap (default `6` for PoC); bounded fetch timeout (30 s), clamped `Retry-After` (max 60 s), and max 2 retries on 429/5xx (never retry 400/401/403). |
| **Cost projection** | Using `gemini-3.8-flash-tts` Paid Tier rates (\$0.50/1M input, \$9.00/1M audio output at 25 audio tokens/sec): **6-line PoC** (~17 s audio ≈ 427 audio tokens) costs **~\$0.0038 USD** (two-model `--compare` with `gemini-3.8-flash-lite-tts` at \$6.00/1M costs **~\$0.0064 USD**); **full 15-line app batch** (~45 s audio ≈ 1,125 audio tokens) costs **~\$0.010 USD** per full regeneration. Free Tier (if available on the user’s AI Studio key) costs \$0.00, subject to daily rate limits and Google’s Free Tier data-review terms. |
| **Data privacy** | All Pasar Basa lines are public educational Javanese market phrases (zero user PII). Outgoing requests include `store: false` for Interactions API stateless mode (live model acceptance still to be confirmed; does not override Free Tier data-review terms). |

---

## 5. Known Limitations for Javanese Krama Speech

1. **Phonological accuracy risk:** Javanese distinguishes dental `d`/`t` from retroflex `dh`/`th` (*badhe*, *gedhang*, *kenthang*) and uses rounded open-mid `/ɔ/` (`å`) in open final/penultimate `a` syllables (*menapa*, *sedaya*, *tiga*, *kula*). General multilingual TTS models frequently drift toward Indonesian `/a/` pronunciation or soften retroflex stops.
2. **Single-word vs. sentence prosody:** Short single-word AR prompts (*"Brambang"*, *"Kenthang"*) can sound abrupt or over-inflected unless guided by a concise style instruction (e.g., *"Speak clearly as a single vocabulary pronunciation in polite Javanese, natural neutral ending"*).
3. **Speaker consistency across batch calls:** Independent API calls with the same `voiceName` can still vary slightly in pacing or pitch; keeping the style instruction template identical per persona (`bu-sari` vs. `pak-budi`) minimizes drift, and human auditioning remains mandatory.
4. **Native-speaker gate:** Even if Gemini TTS sounds fluent, **formal Javanese native-speaker review remains required** before replacing any production audio or adding seller voice to the app.

---

## 6. Recommended Next Step (Reconciled with Phase 2 & Phase 3 Hardening)

1. **Project-owner decision:** Confirm whether to proceed to an approved live PoC using `gemini-3.8-flash-tts` (and optionally `gemini-3.8-flash-lite-tts` via `--compare`) on a local `GEMINI_API_KEY` (starting with a 1-sample smoke test to confirm live `store: false` acceptance and response envelope, followed by the 6-sample PoC).
2. **Completed pre-flight deliverables:**
   - Implemented and hardened standalone `scripts/poc-gemini-tts.mjs` (zero new npm packages, `store: false`, strict WAV/PCM validation, centralized secret redaction, fetch timeout, clamped `Retry-After`, WAV SHA-256 cache checks, and atomic/partial-failure cleanup) plus offline test suite `scripts/check-r11.4-tts-poc.mjs`.
   - Perform human + native-speaker Javanese pronunciation audition after any approved live run before deciding whether to expand to full batch automation.
