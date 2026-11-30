# Visual constitution

The approved direction combines soft ambient color, minimal Apple-inspired components, and graphic stylized character art. Start with the desktop layout. Final screen designs still require review.

## References

`ui-reference.png` is the primary interface reference. Use the character images within their documented roles. [Approved reference guide](../references/README.md)

## Welcome composition

Set “Ayo, sinau” and “basa Jawa.” as staggered oversized Geist lines, with Forest Dark on the second line. Composite Nadia’s transparent media directly over the shared ambient canvas beside the second line. Keep the text above the media layer and the charcoal action ready from the first render. Place the circular pause control beside Nadia and after the primary action in keyboard order. On narrow screens, stack the title, Nadia, and the action. [R06.1 visual review](reviews/r06.1/README.md)

## Palette

| Role | Color | Hex |
| --- | --- | --- |
| Base | Canvas | `#FFFFFF` |
| Base | Opaque surface | `#FFFFFF` |
| Base | Soft inset surface | `#FAFAFA` |
| Base | Secondary surface | `#F5F5F7` |
| Base | Subtle border | `#EDEDED` |
| Base | Primary text | `#111111` |
| Base | Secondary text | `#686868` |
| Brand | Forest Dark | `#25372A` |
| Brand | Forest | `#374B36` |
| Brand | Cream | `#F8F2E5` |
| Brand | Gold | `#D9AE62` |
| Brand | Terracotta | `#B5532F` |

## Ambient color

Use the exact brand palette above as source colors, primarily for heavily diffused fields over a predominantly white canvas. Match the broad, soft color transitions in the [UI reference](../references/ui-reference.png). Keep the fields organic, irregular, asymmetrical, subtle, and low-saturation. Avoid recognizable geometric shapes, hard edges, and visible gradient banding.

Use static CSS color fields with broad, overlapping falloffs. Let forest tones enter from the left and gold, cream, and terracotta soften the other edges, keeping the center predominantly white. Keep UI surfaces opaque and exclude animated gradient blobs. Solid brand colors are permitted in character clothing, learning assets, and justified semantic indicators.

## Typography

Use Geist Sans as the single app font. Aeonik has priority when legitimately licensed webfont files are already available in the workspace. R05.2.1 uses Vercel’s locally bundled variable WOFF2 because no eligible Aeonik files were found. The font and its SIL Open Font License 1.1 ship together. [Vercel release v1.9.2](https://github.com/vercel/geist-font/releases/tag/v1.9.2) · [Bundled license](../public/assets/fonts/geist/OFL.txt)

Set display and screen headings at 600, smaller headings at 575, body text at 400, and button labels at 550. Keep heading spacing mildly tight and body line height at 1.55. The welcome headline uses `--type-display-oversized` and `--leading-display-oversized` at desktop sizes. [Typography tokens](../src/styles/tokens.css)

## Interface rules

- Use a predominantly white canvas, opaque white components, ultra-subtle neutral borders, minimal shadows, and generous negative space. Use pill-shaped buttons, circular icon controls, and rounded panels with consistent geometry and spacing.
- Use neutral dark text and black or charcoal primary actions.
- Keep motion purposeful and responsive. Apply the [accessibility and reduced-motion rules](UX-FLOW.md). Low contrast is acceptable for decorative surfaces. Text and essential controls require accessible functional contrast across states.
- Exclude Liquid Glass, glassmorphism, translucent UI, CSS `backdrop-filter`, generic SaaS styling, full-page dark-green backgrounds, editorial serif typography, excessive cards, decorative badges, marketing landing pages, unnecessary navigation, and expensive decorative animation.

## Component review

Screen headings receive programmatic focus for announcements without a decorative outline. Interactive controls retain visible keyboard focus. Confirmed answers use the shared success color and a check icon. [R11.1 examples](reviews/r11.1/README.md)

Use the shared [semantic tokens](../src/styles/tokens.css) for type, spacing, radii, control sizes, shadows, focus, disabled states, and motion. Use an opaque charcoal pill for the dominant action, an opaque bordered pill for secondary actions, and a labeled circular control for icon-only actions. Keep press feedback immediate and preserve focus while an action is busy.

Use labels and icons alongside correct and incorrect colors. Keep learning progress readable in text. The static market, garden, and harvest backgrounds soften the canvas without changing the opacity of components. [Playground review](reviews/r05.2/README.md)

## Design skill

The primary UI/UX skill is `apple-design` by Emil Kowalski, available at `.agents/skills/apple-design/SKILL.md`. Apply its immediate feedback, restrained motion, typography, and reduced-motion guidance. Project design rules override conflicting recommendations, including translucency and glass. Additional design skills and UI component libraries require approval. [Emil Kowalski's skills repository](https://github.com/emilkowalski/skills)
