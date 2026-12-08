# First stable Git baseline

R11.1 final visual review is accepted. The first commit and private GitHub setup await approval of this audit. The local branch is `master` with no commits, no staged files, and no configured remotes.

## Proposed contents

| Include | Scope |
| --- | --- |
| Application and configuration | `src/`, `index.html`, `playground/`, both package manifests, TypeScript and Vite config, `.gitignore`, and `skills-lock.json` |
| Production media | All of `public/assets/`, including the compiled AR target, GLBs and credits, pronunciation, market panoramas, seller portrait, produce illustrations, Nadia derivatives, and Geist with its license |
| Documentation and evidence | `AGENTS.md`, root README, project and review Markdown, reference index, final R11.1 screenshots selected by the ignore rules, and one R10 comparison |
| Validation | Portable Chrome checks and local setup instructions under `scripts/` |

The build needs the production assets listed above. The proposed file set includes them so the build audit remains representative. Review the flagged files before staging or sharing the baseline. A private repository still stores copies of the assets.

## Local-only files

Dependencies, build output, npm and tool caches, browser automation scratch files and profiles, environment files and local credentials, and logs are ignored. The archived Blender experiment and raw Nadia media under `assets-source/`, installed local skill files, reference artwork, older screenshot sets, review recordings, and final captures exposing full marker faces stay in the local workspace. Historical Markdown still links to local evidence where appropriate. Required model, panorama, audio, and character files under `public/assets/` remain eligible for tracking.

The candidate filenames and text were checked for environment and credential files, private-key headers, common GitHub and API token patterns, AWS access keys, and credentials embedded in URLs. No matches were found in the proposed shared files. This was a pattern and filename scan.

## Assets requiring review before staging

| Asset | Evidence and open question |
| --- | --- |
| Geist Sans | SIL Open Font License 1.1 notice ships with the font. [Notice](../public/assets/fonts/geist/OFL.txt) |
| Cabai, Tomat, and Pisang GLBs | Embedded CC BY 4.0 provenance and author credits are retained in the runtime notice. [Model credits](../public/assets/ar/ATTRIBUTION.txt) |
| R12.2.1 vegetable GLBs (`bawang-merah`, `bawang-putih`, `kentang`, `parsley-bunch`) | Vinish.dev models (`bawang-putih`, `kentang`) carry embedded + webpage CC BY 4.0 attribution; Mint CC0 1.0 Universal models (`bawang-merah.glb` derivative of *Brown Shallot*, `parsley-bunch.glb` from *Fresh Parsley Bunch* as visual stand-in for Bayem) carry webpage CC0 dedication (no embedded GLB copyright field). [Model credits](../public/assets/ar/ATTRIBUTION.txt) · [R12.2.1 licenses](reviews/r12.2.1/ASSET-LICENSES.md) |
| Playground photograph and pronunciation | CC BY-SA 3.0 and 4.0 source and author credits are retained. [Development media credits](reviews/r05.2/README.md#development-media-credits) |
| Nadia production WebM and WebP | Derived from the supplied Nadia media. Confirm reuse and redistribution terms for the supplied media and its derivatives. [Media provenance](reviews/r06.1/README.md#character-media) |
| Market JPGs and Bu Sari portrait | Copied from the original project. Explicit redistribution terms were not located. The panorama photographs also show identifiable people. Confirm applicable permissions for the original files and captures that contain them. [Panorama audit](reviews/r08/README.md#original-asset-audit) · [Seller audit](reviews/r09/README.md#original-learning-content) |
| Produce SVGs | Original project illustrations used in briefing and results. No separate license notice was found. [Briefing asset audit](reviews/r07.1/README.md#content-and-asset-provenance) |
| AR target and production pronunciation MP3s | Original compiled target and three recorded pronunciations. Confirm rights for the marker artwork represented by the compiled target and for the recordings. The marker PNGs stay in the original workspace. [AR audit](reviews/r07.2/README.md#original-project-audit) · [Audio audit](reviews/r07.3/README.md#vocabulary-and-source-assets) |

R11.1 screenshots inherit any applicable underlying asset restrictions. Third-party visual reference images stay local. Formal Javanese language validation remains open separately. [Language review](reviews/r10/README.md#language-follow-up)

## Size and reproducibility

The proposed file set contains **121 files**, about **30.6 MB** before Git compression. The full local workspace was about **1.75 GB** before making the isolated verification copy, mainly from browser and media tooling, dependencies, and caches. Git has no objects yet, so the remote pack size is unmeasured.

| Largest proposed file | Bytes |
| --- | ---: |
| `public/assets/market/kios-sayur.jpg` | 2,278,969 |
| `public/assets/market/lorong.jpg` | 2,111,978 |
| `public/assets/ar/tomat.glb` | 1,923,032 |
| `docs/reviews/r11.1/market-stall.png` | 1,922,026 |
| `public/assets/ar/pisang.glb` | 1,877,080 |
| `public/assets/market/pintu.jpg` | 1,651,977 |

TypeScript and the production build passed in the workspace and in a clean, isolated copy of the proposed application files after `npm ci --ignore-scripts`. All 20 proposed public asset paths were accounted for in the clean build. Existing warnings identify the lazy AR chunk size and browser-externalized modules. Both portable Chrome checks passed against the preview. The checks use the local original markers and a local Playwright installation. Neither is required to build the app. [Browser validation](../scripts/README.md)

Suggested initial commit message

```text
chore: establish stable Pasar Basa 2.0 baseline
```
