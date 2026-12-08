# Visual constitution

The approved direction combines soft ambient color, minimal Apple-inspired components, and graphic stylized character art. Start with the desktop layout. Final screen designs still require review.

## References

`ui-reference.png` is the primary interface reference. Use the character images within their documented roles. [Approved reference guide](../references/README.md)

## Welcome composition

Set “Ayo, sinau” and “basa Jawa.” as centered oversized Geist lines, with Forest Dark on the second line, paired with a centered description and charcoal primary action below. Composite Nadia’s transparent media directly over the shared ambient canvas beside the right end of “basa Jawa.” so she appears to lean gently against the final period, sitting slightly in front of the title layer without ever obscuring any letter in “Jawa” or colliding with the action area. Keep Nadia decorative (`pointer-events: none`) with automatic WebP fallback for `prefers-reduced-motion: reduce`. On narrow screens (`<= 47.5rem`), stack the centered title, Nadia, and the action vertically. [R06.1 visual review](reviews/r06.1/README.md)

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

## Iconography

Superseding the initial thin stroke icons, the app uses one unified Phosphor Bold and Fill icon family via `@phosphor-icons/react@2.1.10` (`dist/ssr/*`) wrapped in [Icon.tsx](../src/components/ui/Icon.tsx): soft rounded geometry, bold visual weight, smooth silhouettes, rounded terminals and joins, and consistent optical sizing (`20 px` default, `24 px` inside `48 px` hero badges). Do not mix unrelated icon families or use emoji as interface icons. [R12.2 review and comparison](reviews/r12.2/README.md)

## VR hotspots

Navigation, conversation, and vocabulary hotspots are distinguished through both iconography and always-visible explicit labels—never color alone—and remain anchored to verified panorama coordinates. [R12.2 captures](reviews/r12.2/README.md)

- **Navigation hotspots:** bold rounded directional arrow (`ArrowUp`), neutral opaque circular badge, and always-visible destination pill (`Ke <Lokasi>`).
- **Conversation hotspots:** filled rounded speech-bubble icon (`ChatCircleDots`), forest-green opaque pill (`#25372A`), explicit seller action labels (“Ngobrol dengan Bu Sari” and “Ngobrol dengan Pak Budi”), face-clearance positioning, and a calmer completed state (`CheckCircle` + “Bu Sari selesai” / “Pak Budi selesai”).
- **Vocabulary hotspots:** filled rounded book icon (`BookOpen`) on a neutral opaque pill with explicit term and `Kosakata` sub-label.

## Bottom dialogue panel

In R12.3, replace the side seller dialogue layout with a compact, adaptive bottom-centered game-style conversation panel:

- Preserve visibility of the seller and surrounding panorama; avoid full-screen dimming, backdrop blur, and animated seller overlays.
- Use an opaque white rounded surface displaying seller identity, Javanese dialogue text, Indonesian translation where applicable, answer choices, and immediate learning feedback.
- Present answer choices horizontally when space permits and stack them on narrower viewports while preserving full keyboard accessibility.
- When entering a conversation, orient the panorama toward the verified seller position without abrupt camera movements (respecting `prefers-reduced-motion`).

## VR gaze orientation (Phase 2A)

Device orientation in the 360° VR market uses a mutually exclusive sensor ownership controller ([gazeOrientation.ts](../src/features/market/gazeOrientation.ts)) paired with the opt-in Gaze Mode toggle in [MarketExplorer.tsx](../src/features/market/MarketExplorer.tsx). Capability detection selects one of two mutually exclusive strategies:

- **Strategy A — Permission-gated browsers (`app-owned`, e.g. iOS Safari / iPadOS):**
  - Selected whenever `DeviceOrientationEvent.requestPermission` or `DeviceMotionEvent.requestPermission` is exposed.
  - The application is the sole owner of a single `deviceorientation` listener across **both** `panorama` and `interface` modes and **never** calls Pannellum `startOrientation()` (avoiding Pannellum 2.5.7's unguarded internal `requestPermission().then(...)` call, lost transient user activation on scene/panel transitions, and late-resolving listener leaks).
  - Permission is requested at most once, directly inside an explicit trusted user click (never in a `useEffect` or automatic retry loop). A granted result persists even if transitions occur while the permission dialog is open, without auto-activating an obsolete viewer; the active UI reconciles the latest desired state.
  - In `panorama` mode, verified finite sensor samples are converted via Pannellum-aligned screen-compensated quaternions and applied to the current viewer through `lookAt(pitch, yaw, undefined, false)` outside React render cycles. In `interface` mode, panorama camera updates stop and the same single listener emits normalized head-tilt samples for Phase 2B.
- **Strategy B — Non-permission browsers (`pannellum-builtin`, e.g. Android Chrome / desktop):**
  - Preserves Pannellum's synchronous built-in orientation ownership in `panorama` mode (`startOrientation()` / `stopOrientation()`).
  - Entering `interface` mode stops Pannellum first, verifies `!viewer.isOrientationActive()`, and only then attaches one application `deviceorientation` listener. Returning to `panorama` mode removes the application listener first and only then calls `startOrientation()`.
- **Lifecycle & fallback:** Disabling Gaze Mode, hiding the tab (`visibilitychange`), destroying a scene viewer (before `viewer.destroy()`, since Pannellum 2.5.7's `destroy()` does not call `stopOrientation()`), or unmounting `MarketExplorer` cleans up all sensor listeners. Distinguishes `unsupported`, `insecure-context`, `permission-required`, `permission-denied`, `sensor-unavailable`, and `ready`, falling back cleanly to manual touch, mouse, and keyboard controls with an inline status notice inside `.market-guidance`. A compact toolbar recenter button appears only while `interface` orientation is active.
- **Phase 2B — Interface gaze cursor & screen-space dwell:**
  - **Cursor mapping ([gazeCursor.ts](../src/features/market/gazeCursor.ts), [useInterfaceGaze.ts](../src/features/market/useInterfaceGaze.ts), [GazeCursor.tsx](../src/components/ui/GazeCursor.tsx)):** Consumes `NormalizedOrientationSample` from the Phase 2A controller (never attaches a second `deviceorientation` listener) and positions a fixed `40×40` non-interactive (`pointer-events: none`) viewport cursor via direct DOM `translate3d` updates outside React render cycles. Provisional configurable defaults: `±24°` horizontal range, `±18°` vertical range, `1.5°` deadzone, `0.28` EMA smoothing alpha, `60 px` max single-event step, and `16 px` viewport edge padding. Respects `prefers-reduced-motion`, rejects invalid/non-finite readings, and resets to viewport center on overlay transitions, screen-orientation changes, and recenter.
  - **Eligible opt-in targets (`data-gaze-target="interface"` + stable `data-gaze-id`):** SellerPanel choices (`seller:<id>:step:<n>:choice:<i>`), advance/finish button (`seller:<id>:step:<n>:advance`), completion actions (`seller:<id>:continue` / `seller:<id>:results`), SellerPanel close (`seller:<id>:close`), Dialog continue & close (`market:dialog:continue` / `market:dialog:close`), and panorama error recovery (`market:error:retry` / `market:error:previous`). Explicitly excluded by default: audio play/pause, volume sliders, sound popover, help, back/exit, Gaze Mode toggle, recenter, zoom, decorative elements, and disabled/hidden/inert/non-interactive controls.
  - **Shared mutually exclusive dwell ([useGazeDwell.ts](../src/features/market/useGazeDwell.ts)):** A single dwell engine switches cleanly between `panorama` (fixed center reticle) and `interface` (screen-space cursor), enforcing `1200 ms` `performance.now()` dwell, `idle` → `dwelling` → `locked`, lock-before-click, `350 ms` re-arm cooldown, `450 ms` transition grace period, and exactly one `playInteractionTap()` SFX per activation. When a native `<dialog open>` is active, `<GazeCursor />` renders inside the dialog's top-layer context via [Dialog.tsx](../src/components/ui/Dialog.tsx) and hit-testing strictly rejects elements outside the open dialog.
  - **Fallback:** When sensor permission is denied, unsupported, or unavailable, `<GazeCursor />` is never rendered, Phase 1 center-reticle panorama gaze remains available, and all native touch, mouse, and keyboard interactions remain intact.
- **Pending physical-device validation:** Sensor accuracy, real iOS Safari / iPadOS permission dialog behavior, Android Chrome ergonomics, portrait/landscape rotation transitions, and physical camera/cursor tuning (`±24°`, `±18°`, `1.5°` deadzone, `0.28` EMA, `60 px` step) have only been verified with deterministic mocks and headless Chromium and still require real-device validation.

## Design skill

The primary UI/UX skill is `apple-design` by Emil Kowalski, available at `.agents/skills/apple-design/SKILL.md`. Apply its immediate feedback, restrained motion, typography, and reduced-motion guidance. Project design rules override conflicting recommendations, including translucency and glass. Additional design skills and UI component libraries require approval. [Emil Kowalski's skills repository](https://github.com/emilkowalski/skills)
