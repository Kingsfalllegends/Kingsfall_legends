# Animated combat models
The existing painted card art remains unchanged. This optional layer accepts genuine textured and animated GLB models, not flat card images.

## First asset: Baby Dragon
Reference: `legends-art(1).webp`, zero-based column 2, row 0, atlas 9 × 4 (160 × 160 pixels per tile).
Preserve the green scales, large dark green eyes, pale golden belly, small horns, wings, and baby proportions. Remove the card frame and painted background. Do not register an approximate or unapproved replacement.

Model requirements:
- Self-contained textured GLB; mobile-friendly geometry and textures.
- A named attack animation including wing motion, head/jaw movement and recovery. No baked flames: the arena already draws elemental effects.
- Orient the attack toward screen-right in the specified camera orbit.
- Verify silhouette, scale and mouth position against the reference before adding to the manifest.
- Each growth stage, evolution, and fusion has its own exact card key. Never reuse the baby asset for an adult without approval.

After producing and reviewing the asset, place it in `models/dragon.glb` and add a real entry to `manifest.json`, for example:

```json
{
  "version": 1,
  "cards": {
    "dragon": {
      "src": "models/dragon.glb",
      "attack": "Attack",
      "orbit": "90deg 75deg auto",
      "mouth": [0.32, -0.06]
    }
  }
}
```

The example is not a registered model. The actual manifest starts empty. Clip name, orbit and normalized mouth offset must be calibrated on the delivered model. The viewer is loaded from a pinned CDN only when models are registered. Until assets are available, or if WebGL/network/animation loading fails, the existing effects remain available. Reduced motion bypasses animation. Real browser and mobile tests are required before approving an asset.
