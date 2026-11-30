# R06.1 welcome media review

**Status · Technical validation passed. Human visual approval received for R06 and R06.1.** The updated graphic Nadia uses the existing staggered Geist headline and ambient canvas. Her transparent edges render directly over the background. The shared circular pause control sits beside Nadia and follows **Mulai belajar** in keyboard order.

## Character media

| Asset | Size | Observed format |
| --- | ---: | --- |
| [Supplied concept](../../../assets-source/nadia/concept-v2.png) | 1,292,911 bytes | Graphic cartoon still with a green background |
| [Supplied greeting](../../../assets-source/nadia/welcome-v2.webm) | 2,873,113 bytes | 1080 × 1920 VP9, 10.000 s, 24 fps, decoded alpha, stereo Opus |
| [Production greeting](../../../public/assets/nadia/welcome.webm) | 1,372,521 bytes | 720 × 1280 VP9, 10.000 s, 24 fps, decoded alpha, video only |
| [Production fallback](../../../public/assets/nadia/welcome-poster.webp) | 54,920 bytes | 720 × 1280 WebP, decoded alpha, first frame from the production greeting |

FFmpeg decoded the source through libvpx, resized it with area resampling, and encoded VP9 in `yuva420p` at CRF 29. The video derivative is 52.2% smaller. FFmpeg encoded the first frame as WebP at quality 89 with alpha. The first frame matches the video layout and folded-arm resting pose. All source assets were retained.

Chrome decoded fully transparent and partially transparent pixels in the supplied WebM, production WebM, and poster. The production opening frame had 579,731 fully transparent pixels out of 921,600. Seven sampled frames of each clip had zero pixels flagged by the strong-green check. The browser captures showed clean integration over the ambient canvas. The opening and closing frames share a resting pose with small eye and edge differences. The production foreground averaged a 1.8-level difference on a 255-level scale between those frames when composited over white. During live playback, Chrome presented 9.958 s → 0 s with a 29.1 ms gap.

## Browser evidence

| Capture | Evidence |
| --- | --- |
| Desktop and narrow layouts | [1440 × 900](welcome-1440x900.png) · [1280 × 720](welcome-1280x720.png) · [390 × 844](welcome-390x844.png) |
| Interaction and fallback | [Wave](greeting-frame.png) · [Keyboard pause](paused-keyboard.png) · [Reduced-motion still](reduced-motion.png) |
| Full cycle | [11.84 s browser recording](welcome-loop.webm) with the native loop, pause and resume, and briefing transition |

- Inspected desktop and narrow captures for clipping, headline clearance, proportions, and color seams. Checked 320 px width for horizontal overflow.
- Verified muted, inline autoplay and looping, keyboard pause and resume with visible focus, and the primary action during active playback. The action opened the briefing and saved the checkpoint. Reload restored the briefing and retained an unsupported checkpoint as stored.
- Reduced motion displayed the decoded poster without requesting the video. A failed video request and blocked autoplay also displayed the poster.
- Chrome reported no unexpected runtime errors. `npm run build` passed TypeScript and the production build. The production preview returned 404 for the playground and the superseded MP4 URL.

Playback and visual review used desktop Chrome. Other browser engines and physical mobile devices remain unverified. No dependency or Git staging changes were made.
