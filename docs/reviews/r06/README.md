# R06 welcome review

**Status · Historical technical review.** The welcome introduced an offset second headline line, a shared ambient canvas, and a direct transition to the mission briefing. The [R06.1 review](../r06.1/README.md) records the updated media and subsequent human visual approval for both phases.

## Character media

The supplied source is a portrait 480 × 854 H.264 MP4, profile `avc1.64001e`, with one video track and no audio track. It runs for 4.042 seconds and is 160,673 bytes. Decoded background samples were warm cream, approximately RGB (246, 237, 232). The video is opaque and shows Nadia front-on, full length. The greeting moves from an open-mouth expression through a blink and one wave, then settles with lowered arms and a smile.

| Browser asset | Bytes | Preparation |
| --- | ---: | --- |
| Historical `welcome.mp4` | 160,673 | Byte-identical to the [retained original MP4](../../../assets-source/nadia/welcome-original.mp4). |
| Historical `welcome-poster.webp` | 17,168 | Chrome decoded the resting frame at the end of playback. Canvas exported the original 480 × 854 dimensions to WebP at quality 0.88. |

The stage applies matching brightness, edge masks, and darken blending to the video and poster so the cream source matte merges into the canvas. It keeps the same media footprint before loading, during playback, and on fallback. The source files and their framing are preserved, including the mark in the supplied media bytes. No separate license for the workspace-supplied character media was found.

Normal playback is muted, inline, and non-looping, ending on the last decoded frame. When reduced motion is requested, playback is rejected, or video loading fails, the app uses the still. A failed poster leaves the action available without character media.

## Captures

| View | Evidence |
| --- | --- |
| Main desktop target | [1440 × 900](welcome-1440x900.png) |
| Minimum desktop target | [1280 × 720](welcome-1280x720.png) |
| Narrow layout | [390 × 844](welcome-390x844.png) |
| Playback states | [Initial frame](initial-frame.png) · [Wave](greeting-frame.png) · [Resting frame](resting-frame.png) |
| Static state | [Reduced motion](reduced-motion.png) |
| Transition | [Briefing with keyboard focus](mission-briefing.png) |
| Browser recording | [Greeting and briefing transition](welcome-demo.webm) |

## Validation

- Inspected the source frames and the rendered captures. The final pass softened the cream matte edge, separated Nadia’s hand from the headline punctuation at the minimum desktop width, and sized the briefing’s keyboard outline to its heading.
- Chrome through Playwright verified both desktop targets as single viewports. The 390, 320, and 768 px layouts showed no horizontal overflow or title clipping. The rendered headline used the local Geist WOFF2.
- Verified the action by mouse and keyboard, including with the video request held pending. The action focuses the briefing heading and saves `briefing`. Reload restores it. A stored later stage opens its named boundary and stays in storage. A checkpoint from an unsupported version is disclosed and preserved byte-for-byte.
- Verified the native playback attributes and final resting frame, autoplay rejection, video and poster request failure, and reduced motion with zero MP4 requests. No unexpected console or runtime errors occurred.
- TypeScript and the production build passed. Preview returned HTTP 404 for `/playground/`, while the dev server still serves it. No dependencies were added. On `master`, the workspace files are untracked and nothing was staged, committed, or pushed.

Playback and accessibility checks used Chrome. The supplied source is opaque and its native 480 px detail is visible at large display sizes. The full briefing and later learning activities remain outside R06.
