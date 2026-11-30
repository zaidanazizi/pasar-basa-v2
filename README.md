# Pasar Basa 2.0

Pasar Basa is a desktop-first, browser-based Javanese language learning adventure for middle and high school students. Learners discover vocabulary with AR and carry it into a guided 360-degree virtual market mission.

This repository is the greenfield workspace for Pasar Basa 2.0. The app opens with Nadia’s welcome and a short mission briefing. See [project progress](docs/PROGRESS.md) for the current state.

## Run locally

Use Node.js 20.19+ on the Node 20 line, or 22.12+.

```sh
npm ci --ignore-scripts
npm run dev
npm run typecheck
npm run build
npm run preview
```

Open the URL printed by Vite. Choose **Mulai belajar** to enter the briefing, then reload to check checkpoint restoration.

Open `http://localhost:5173/playground/` while the dev server runs, or append `/playground/` to the URL Vite prints. [Playground review and captures](docs/reviews/r05.2/README.md)

| Topic | Document |
| --- | --- |
| Learners, vocabulary, and reuse audit | [Product](docs/PRODUCT.md) |
| Journey, accessibility, and recovery | [UX flow](docs/UX-FLOW.md) |
| Visual rules and references | [Design](docs/DESIGN.md) |
| Nadia's art direction and media strategy | [Character](docs/CHARACTER.md) |
| Application foundation and future integrations | [Architecture](docs/ARCHITECTURE.md) |
| Milestones and next assignment | [Roadmap](docs/ROADMAP.md) |
| Approval status | [Decisions](docs/DECISIONS.md) |

`references/` documents the visual references. Reference images, source media in `assets-source/`, and historical captures stay in the local archive. Only browser-ready assets belong in `public/assets/`. See the [baseline audit](docs/GIT-BASELINE.md) for asset permissions and the [validation scripts](scripts/README.md) for browser checks.
