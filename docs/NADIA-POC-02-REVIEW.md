# Nadia blockout visual review

**Status · Archived, visually rejected.** This report records the prior Blender experiment. Nadia holds her bag strap with one hand and lets the other hang loosely. The approved application direction uses prerendered video and static images. [Current character brief](CHARACTER.md)

## Evidence

| View | What to review |
| --- | --- |
| [Front](../assets-source/nadia-poc-02/renders/front.png) | Overall proportions, eye and smile treatment, open cardigan, color blocking, and skirt ornament. |
| [Three-quarter](../assets-source/nadia-poc-02/renders/three-quarter.png) | Cheek and nose volume, swept hair, bent elbow, and the grip on the shoulder strap. |
| [Side](../assets-source/nadia-poc-02/renders/side.png) | Head and nose profile, hair depth, shoulder and sleeve silhouette, and the skirt hem and shoe profile. |

The original Nadia illustration supplied the identity cues. The human style reference informed the anatomy, facial construction, and cloth and hair volumes. Studio lighting and a neutral background keep the review focused on the model. The UI reference governs the application interface only. [Reference authority](../references/README.md)

The first render review exposed abrupt hair roots, a gap between the raised hand and the strap, and garment clipping. The revised model adds a continuous back hair mass, tapers the temple lock roots, reduces iris projection, brings the strap into the posed grip, and adjusts the cardigan and ankle clearances. The relaxed hand has separately shaped fingertips. Batik-inspired marks and the bag ornament are simplified geometry with matte color.

The final renders show the strap contacting the raised hand and the skirt clearing the ankles. In profile, the hair locks read as distinct volumes, the eye surface is prominent, and some curled fingers are obscured by the grip. The notebook was omitted to keep the silhouette clear and the strap pose legible.

## Source and reproduction

- [Blender source](../assets-source/nadia-poc-02/nadia-blockout.blend)
- [Modeling script](../assets-source/nadia-poc-02/build_nadia.py)
- [Review render script](../assets-source/nadia-poc-02/render_review.py)

Build with Blender 5.3 in a fresh Blender MCP session. Set `root` to the asset directory in an isolated copy for reproduction.

```python
from pathlib import Path
import runpy
import bpy

root = Path("C:/rtywd/projects/pasar-basa-v2/assets-source/nadia-poc-02")
scene = runpy.run_path(str(root / "build_nadia.py"))["build"]()
bpy.data.libraries.write(
    str(root / "nadia-blockout.blend"), {scene}, fake_user=True, compress=True
)
```

Run the following from the workspace root to convert the isolated scene to a standalone Blender file and render the three 960 × 1160 PNGs.

```powershell
& "$env:ProgramFiles/Blender Foundation/Blender 5.3/blender.exe" `
    --background assets-source/nadia-poc-02/nadia-blockout.blend `
    --python-exit-code 1 --python assets-source/nadia-poc-02/render_review.py -- --save-source
```
