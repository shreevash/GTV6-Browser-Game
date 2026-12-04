# Free Asset Acquisition Policy

GTV6 uses free, rights-cleared assets only. A download being free does not automatically mean the asset can be redistributed inside a game.

## Preferred source libraries

- **Poly Haven** — https://polyhaven.com/
  - The publisher states that its HDRIs, textures and 3D models are CC0.
  - Suitable for environment lighting, PBR materials and selected props/models.
  - Official licence: https://polyhaven.com/license
- **ambientCG** — https://ambientcg.com/
  - The publisher states that downloadable materials, models and other assets are CC0 1.0.
  - Suitable for roads, concrete, plaster, metal, wood, stone and other PBR surfaces.
  - Official licence: https://docs.ambientcg.com/license/
- **Kenney free asset packs** — https://kenney.nl/assets
  - Kenney states that assets on the individual asset pages are public-domain CC0.
  - Use only packs that are explicitly marked free and CC0 on their own asset page. The all-in-one bundle and paid tools are not assumed to be free.
  - Licence/FAQ: https://kenney.nl/support

## Intake checklist

Before any asset enters the game:
1. Open the exact asset page and verify its licence; do not infer a pack's licence from the library homepage.
2. Record the original source URL, creator/publisher, licence identifier, attribution requirement and date checked in `ASSET_REGISTER.csv`.
3. Keep the original downloaded file and provenance notes.
4. Inspect mesh topology, scale, pivot, texture dimensions, material count, animation, file size and mobile rendering cost.
5. Convert and optimise only after preserving the source; validate the final GLB in the browser.
6. Never use ripped game assets, copied maps, extracted audio or assets whose creator/licence cannot be verified.

## Current status

The first playable slice uses original procedural geometry created in this repository. The libraries above are approved candidate sources, not a claim that external assets have already been downloaded or integrated.
