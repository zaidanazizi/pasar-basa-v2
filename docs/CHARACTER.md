# Nadia

Nadia is the main learning guide. Use character media on the welcome screen and optionally at moments where it supports guidance or feedback. Keep AR markers, the panorama, seller dialogue, and controls unobstructed.

## Approved art direction

- Use the [supplied Nadia concept](../assets-source/nadia/concept-v2.png) for the current graphic cartoon treatment. Use flat colors, minimal detail, restrained directional cel shading, and subtle depth.
- Use [Nadia’s original illustration](../references/nadia-original.png) for identity only. Preserve dark brown wavy hair, a batik-inspired hair ribbon, a cream blouse, an olive cardigan, a terracotta long skirt with batik accents, cream sneakers, a traditional shoulder bag, and a friendly, curious personality. A notebook is optional. The [human style reference](../references/tolans-human-style.png) remains a reference for the archived exploration.

## Browser delivery

Use prerendered animated video or static images. Show an approved static image when video is unavailable or reduced motion is requested. Omit the character if suitable media is missing. Keep instructions, feedback, and progression usable independently of media.

The procedural blockout was visually rejected. The image-to-3D pipeline was discontinued due to complexity and development cost. Preserve the Blender experiment at `assets-source/nadia-poc-02/` as archived source work. The app uses no character WebGL renderer, runtime skeleton, rigging, or Blender startup dependency. Actual 3D assets remain an option for AR learning objects.

The welcome uses a local transparent VP9 WebM with muted, inline looping playback and an accessible pause control. The matching first-frame WebP has the same transparent framing and serves as the fallback for reduced motion, blocked autoplay, or video failure. All supplied media remains in `assets-source/nadia/`. [Source inspection and payload sizes](reviews/r06.1/README.md#character-media)

## Seller characters

Animated seller character production is cancelled. Do not generate, model, rig, or animate Bu Sari or Pak Budi, and do not introduce seller WebM animations, animated overlays, or character rendering dependencies. Preserve Nadia’s existing welcome animation only. Seller presence in the market relies on the authentic 360-degree panorama scenes, verified seller hotspot anchors, static portraits where needed, and contextual conversations.
