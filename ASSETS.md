# Assets

| File | Source |
|---|---|
| `public/models/arch.glb` | Made by `tools/build_models.py` from the ARCH studio images. Depth, base and sides are partly interpreted |
| `public/models/peak.glb` | Made by `tools/build_peak.py` from photos of the real PEAK, front and back. Depth, base and sides are partly interpreted |
| `images/studio/arch-*` | Real ARCH photos cleaned up with AI. The side view is AI, based on real photos |
| `images/studio/peak-*` | Front: real photo cleaned up with AI. Side and back: renders of the 3D model |
| `images/interior/arch-main` | Real photo. Hand, tag and background removed with AI; leather colour corrected |
| `images/interior/arch-rear` | Real photo, cropped |
| `images/interior/peak-*` | Real photos. Lining print, labels and part of the background removed by hand |
| `images/macro/arch-*` | Real photos, cropped |
| `images/macro/peak-*` | Real photos, cropped |
| `images/lifestyle/*`, `images/concept/*` | AI images (Higgsfield). The real PEAK was placed into `duo-finale`, `peak-weekend` and `og.jpg` afterwards |
| `assets/source/*` | Full-size inputs for the model script |

Rebuild PEAK: `python tools/build_peak.py assets/source <out folder>`. Rebuild ARCH: `python tools/build_models.py assets/source <out folder> arch`, then compress with `npx gltfpack -i in.glb -o out.glb -cc -kn -km -si 0.45`.
