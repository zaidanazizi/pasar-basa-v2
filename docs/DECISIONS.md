# Decisions

## Approved and locked

| Decision | Source of detail |
| --- | --- |
| Build a greenfield Javanese learning application for middle and high school students. Preserve the original and audit it before reuse. | [Product](PRODUCT.md) |
| Follow one guided desktop journey with fixed stage order, flexible AR discovery order, local resume, contextual recovery, and accessibility. | [UX flow](UX-FLOW.md) |
| Apply the approved visual direction and follow each reference within its assigned scope. | [Design](DESIGN.md), [approved visual references](../references/README.md) |
| Prefer Aeonik only when licensed workspace webfonts are available. Use one locally bundled Geist Sans variable WOFF2 for the current app. | [Typography](DESIGN.md#typography) |
| Deliver Nadia through prerendered video and static images. Keep archived character source and make media optional for startup and progression. | [Character](CHARACTER.md) |
| Use a staggered display headline and a transparent native video loop for Nadia’s welcome greeting. Provide a pause control and a matching static fallback. The primary action moves directly to the briefing and saves that checkpoint. | [R06.1 review](reviews/r06.1/README.md) |
| R06 and R06.1 received human visual approval. | [R06.1 review](reviews/r06.1/README.md) |
| R07.1 received human visual approval. | [Briefing review](reviews/r07.1/README.md) |
| Use MindAR 1.2.5 with Three.js 0.160.1 for the image tracking foundation. Request camera access on explicit activation and resume saved AR stages with the camera off. | [R07.2 review](reviews/r07.2/README.md) |
| Complete vocabulary only after explicit confirmation. Offer a three-question recognition challenge after all three items are complete. | [R07.3 review](reviews/r07.3/README.md) |
| Use local Pannellum 2.5.7 for the audited entrance, corridor, and vegetable stall route. Save the last successfully rendered location. | [R08 review](reviews/r08/README.md) |
| Keep first-attempt accuracy independent of shopping completion. Use unique item IDs and require successful price and payment turns. | [R09 review](reviews/r09/README.md) |
| Report first-attempt accuracy only from recorded choices. Require confirmation to clear the learning checkpoint and start over. | [R10 review](reviews/r10/README.md) |
| Adopt React, Vite, TypeScript, Tailwind, semantic CSS tokens, and versioned LocalStorage for the foundation. | [Architecture](ARCHITECTURE.md) |
| Use the designated agent roles, the installed `apple-design` skill, and Playwright for browser QA. | [Agent guide](../AGENTS.md), [design](DESIGN.md#design-skill) |

## Provisional and pending

- Unit-test tooling remains provisional. [Validation before adoption](ARCHITECTURE.md#validation-before-adoption)
- R11.1 final human visual review passed. The project remains under feature freeze while the stable Git baseline awaits audit approval. [R11.1 review](reviews/r11.1/README.md)
- Formal language validation and outstanding asset attribution and licensing are pending. [Open items](reviews/r11.1/README.md#open-items)
- Selection of additional reused learning content and assets depends on the original-project audit and a review of learning coverage.
