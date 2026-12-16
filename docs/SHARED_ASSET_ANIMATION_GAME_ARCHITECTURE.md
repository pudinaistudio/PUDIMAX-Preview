# PUDIMAX Shared Character Pipeline: Animation + Game

## Goal

Build one reusable asset and character pipeline for PUDIMAX Animation Engine and a future PUDIMAX Game Engine. A character, prop, material, and animation should be authored/imported once and reused by both products.

## Architecture rules

1. **Canonical asset format: glTF 2.0 / GLB.** Use GLB for portable packaged assets (mesh, materials, textures, skeleton, animation clips). Keep source files such as Blender projects separately when available.
2. **Engine-independent asset metadata.** Store identity, category, age range (for fictional characters), style tags, license, attribution, source URL, rig profile, supported actions, and version in a sidecar JSON manifest. Do not bake product-specific logic into the model.
3. **Stable skeleton profiles.** Human characters should map to a documented humanoid bone profile (hips, spine, chest, neck, head, upper/lower arms, hands, upper/lower legs, feet). Record missing bones and retargeting needs instead of silently assuming compatibility.
4. **Animation clips are reusable data.** Name clips consistently (idle, walk, run, turn, sit, stand, jump, fall, talk, gestures). Preserve original clips and record any retargeted versions separately.
5. **Shared scene model.** Keep transforms, hierarchy, asset references, timeline/keyframes, and basic physics properties in a renderer-neutral scene document. The animation viewport and future game runtime consume the same scene data.
6. **Physics is a runtime service, not part of a character mesh.** Keep collision shapes, mass, friction, restitution, and interaction settings in metadata/scene components. Start with simple colliders; upgrade to a robust physics engine when justified.
7. **Separate rendering adapters.** The current browser preview may use Three.js. A future game runtime can use another renderer/engine, provided it reads the shared asset and scene contracts.
8. **No vendor lock-in.** Prefer open formats and permissive/free assets. Keep license and attribution records for every downloaded asset. Never redistribute an asset unless its license permits it.
9. **Mobile-first authoring, scalable runtime.** Android should be able to manage projects and preview optimized assets; heavy rendering or game builds may require a desktop/cloud machine later. Do not assume free cloud GPU capacity.

## Proposed repository layout

- `engine/src/core/`: shared scene, asset, character, animation, and physics contracts.
- `assets/characters/<character-id>/model.glb`: approved character model.
- `assets/characters/<character-id>/manifest.json`: metadata, license, rig profile, animation inventory.
- `assets/props/<asset-id>/`: reusable props and environment assets.
- `assets/animations/<clip-id>/`: shared animation clips when stored separately.
- `docs/ASSET_LICENSES.md`: source URLs, license evidence, attribution, modification notes.
- Future `game/`: game-specific input, camera, gameplay, UI, save system, and build targets; it must consume shared assets rather than fork them.

## Import acceptance checklist

- File parses as glTF/GLB and has no missing external textures.
- Mesh count, triangle count, dimensions, and materials are inspected.
- Character scale and ground contact are normalized without distorting proportions.
- Skeleton and skin weights are present for deformable characters.
- Bone names/profile are mapped; hand/finger bones are checked where needed.
- Animation clips are listed and previewed; root motion is identified.
- Collision proxy is created separately from render mesh.
- License and source are recorded before adding to the distributable library.
- Test in animation preview before marking the asset as approved.

## Milestones

### A. Shared asset foundation
- GLB/GLTF import, validation, preview, metadata manifest, license registry.
- Asset library categories: adult male, adult female, child, elder, animal, fantasy, props, environments.

### B. Character animation
- Humanoid rig profiles and retargeting.
- Idle/walk/run/turn/sit/stand and gesture clips.
- Facial expression and lip-sync tracks.
- Consistency controls for character appearance.

### C. Scene and physics
- Shared scene graph and transform format.
- Collision proxies and grounded movement.
- Object interaction, gravity, contact, and animation/physics blending.

### D. Game foundation
- Reuse the same character and prop library.
- Add game-only systems: player control, camera, input mapping, interaction, triggers, objectives, UI, save/load, and packaging.
- First game prototype should reuse the tested animation scene and assets; do not rebuild character assets.

## Current status

- A browser GLB/GLTF character importer has been added to the preview.
- The latest GitHub Actions build, tests, and Pages deployment completed successfully.
- This proves the code builds and deploys; it does **not** yet prove every downloaded GLB imports correctly or that the importer handles every rig/animation convention.
- Next implementation focus: asset manifest + license tracking + import validation/preview, then add a small curated set of free sample assets and test them.
