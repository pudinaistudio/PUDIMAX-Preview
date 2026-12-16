import { ELSA_PROFILE } from "./characters";
import { createScene, addEntity } from "./scene";
import { createTimeline } from "./timeline";
import type { AnimationProject } from "./types";

export function createStarterProject(name = "Proyek Animasi Baru"): AnimationProject {
  const scene = addEntity(createScene("Scene Elsa"), {
    name: "Elsa",
    kind: "character",
    characterId: ELSA_PROFILE.id
  });
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name,
    scene,
    timeline: createTimeline(24, 240),
    characterProfiles: [ELSA_PROFILE]
  };
}
