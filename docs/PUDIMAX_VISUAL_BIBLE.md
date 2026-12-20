# PUDIMAX Visual Bible — Draft 0.1

Status: proposed production standard; not a final art approval.

## North star

PUDIMAX aims for a warm, hand-crafted fantasy feeling: expressive characters, organic environments, soft cinematic light, and emotionally readable acting. The direction may take broad inspiration from hand-painted animated worlds, but must remain an original PUDIMAX identity. Do not reproduce protected characters, logos, signature designs, or exact compositions from another studio.

## Five identity pillars

1. **PUDIMAX Face** — recognizable silhouettes, expressive eyes and brows, readable mouth shapes, and consistent facial proportions across shots.
2. **PUDIMAX Motion** — weight, balance, anticipation, follow-through, breathing, eye focus, and deliberate emotional timing.
3. **PUDIMAX World** — layered, organic environments with believable scale, contact, collision, and small ambient life.
4. **PUDIMAX Light** — motivated warm key light, soft fill, controlled contrast, contact shadows, and stable color response.
5. **PUDIMAX Soul** — every character has a distinct intention, temperament, rhythm, and emotional response; the rig is not a substitute for acting.

## Character design rules

- Keep a readable silhouette at thumbnail size; avoid noisy detail that hides the pose.
- Use stylized proportions consistently within a project. Age, body type, and species must remain distinct and respectful.
- Eyes, brows, mouth, and head direction should communicate emotion before dialogue.
- Hair and clothing need secondary motion appropriate to their mass and material.
- Character profiles must store reusable identity, rig mapping, material, and motion preferences separately.
- Motion presets are artistic options. They must be selectable for any character and never hard-coded by gender.

## Motion and acting rules

- Start motion with anticipation; transfer weight through hips and torso before extremities finish.
- Feet should plant during stance and avoid visible sliding. The center of mass should remain supported by the contact foot.
- Use overlap and follow-through for hands, head, hair, cloth, and accessories.
- Idle motion should be subtle: breathing, tiny posture adjustments, eye focus, and occasional blink—not constant bobbing.
- Acceleration and deceleration should use smooth curves; avoid abrupt linear starts/stops unless the action calls for it.
- Preserve deterministic sampling so scrubbing, preview, and offline rendering show the same pose at the same frame.
- Collision response must not allow characters or props to pass through solid surfaces.

## Physics and interaction

- Define mass, collision shape, friction, restitution, and gravity per relevant object.
- Character feet must meet the ground plane; shadows must reinforce contact rather than suggest floating.
- Props should respond consistently to gravity, support surfaces, pushes, and impacts.
- Use stable fixed-step simulation for physics, with render interpolation for smooth playback.
- Provide simple collision proxies for detailed meshes; do not rely on mesh complexity for every collision.
- Document any stylized exception to real-world physics at the scene or asset level.

## World, props, and materials

- Build scenes in layers: foreground, action plane, background, and atmospheric depth.
- Props need meaningful scale, pivot placement, collision bounds, and material presets.
- Use rounded or naturally varied forms where appropriate; avoid default primitive appearance in final shots.
- Materials should communicate their substance through roughness, specular response, translucency, and texture—not color alone.
- Add ambient movement sparingly: leaves, grass, fabric, drifting dust, water, or clouds only when they support the shot.

## Lighting and shadow

- Use a motivated key light, gentle fill, and optional rim or bounce light.
- Enable cast and receive shadows on characters, props, and ground surfaces.
- Prefer soft contact shadows with stable bias settings; inspect for acne, detached shadows, and excessive blur.
- Match shadow direction to the visible light source and preserve consistency across a shot.
- Use tone mapping and color management consistently between preview and export.
- Keep a mobile quality preset so shadow maps and post effects do not overwhelm Android devices.

## Camera and composition

- Favor clear staging and readable eye-lines.
- Keep important action inside a safe frame; avoid cutting hands, feet, or props needed to understand an interaction.
- Use camera movement with a clear motivation and smooth easing.
- Maintain consistent scale and lens behavior across connected shots.

## Export and quality gates

A shot is not ready for user review until:
- The selected character completes the intended action without foot sliding or visible joint popping.
- Body weight, anticipation, follow-through, and idle behavior read naturally.
- Character and props obey the scene's collision and gravity rules.
- Shadows visibly ground the character and props without flicker.
- Materials and lighting remain coherent throughout the timeline.
- Preview and exported frames match in timing and pose.
- Export format, resolution, frame rate, and audio inclusion are reported accurately.
- A test MP4 is produced and played back successfully before MP4 export is marked supported.

## Implementation sequence

1. Stabilize procedural motion and automated tests.
2. Add shadow-capable renderer and consistent material/color management.
3. Replace placeholder-only motion with a retargeting layer for GLB/VRM skeletons.
4. Add foot planting, stride timing, root motion, and animation blending.
5. Upgrade physics to fixed-step simulation with contact/friction and dynamic props.
6. Add facial controls, blink, eye direction, hair/cloth secondary motion.
7. Build richer reusable environment and prop assets.
8. Implement deterministic render/export pipeline, then validate MP4 and audio.

## Proposed PUDIMAX signature

A recurring organic shape language, warm highlight treatment, expressive eye/brow design, and subtle living-world motion can become recognizable PUDIMAX cues. These are proposals, not locked brand assets. Final motifs should be approved before they are applied across the library.
