import type { SceneDocument, SceneEntity, Vector3 } from "./types";

const zero: Vector3 = { x: 0, y: 0, z: 0 };
const one: Vector3 = { x: 1, y: 1, z: 1 };

export function createScene(name = "Scene 01"): SceneDocument {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    version: 1,
    createdAt: now,
    updatedAt: now,
    entities: []
  };
}

export function addEntity(
  scene: SceneDocument,
  input: { name: string; kind: SceneEntity["kind"]; characterId?: string }
): SceneDocument {
  const entity: SceneEntity = {
    id: crypto.randomUUID(),
    name: input.name,
    kind: input.kind,
    ...(input.characterId ? { characterId: input.characterId } : {}),
    position: { ...zero },
    rotation: { ...zero },
    scale: { ...one }
  };
  return { ...scene, updatedAt: new Date().toISOString(), entities: [...scene.entities, entity] };
}
