# Assets

| File | Source |
|---|---|
| `public/models/arch.glb` | Made by `tools/build_models.py` from the ARCH studio images. Depth, base and sides are partly interpreted |
| `public/models/peak.glb` | Same script. Front from the listing photo; back, sides and base are invented |
| `images/studio/arch-*` | Real ARCH photos cleaned up with AI. The side view is AI, based on real photos |
| `images/studio/peak-*` | Listing photo cleaned up with AI. Side and back are AI |
| `images/interior/arch-main` | Real photo. Hand, tag and background removed with AI; leather colour corrected |
| `images/interior/arch-rear` | Real photo, cropped |
| `images/macro/arch-*` | Real photos, cropped |
| `images/macro/peak-*` | Crops of the PEAK studio image |
| `images/lifestyle/*`, `images/concept/*` | AI images (Higgsfield) |
| `assets/source/*` | Full-size inputs for the model script |

Rebuild a model: `python tools/build_models.py assets/source <out folder> arch`, then compress with `npx gltfpack -i in.glb -o out.glb -cc -kn -km -si 0.45`.
