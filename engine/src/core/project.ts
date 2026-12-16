import type { AnimationProject, CharacterProfile, SceneEntity, Vector3 } from "./types";

export interface ProjectStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

export const browserStorage: ProjectStorage = {
  get: (key) => localStorage.getItem(key),
  set: (key, value) => localStorage.setItem(key, value)
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isVector3(value: unknown): value is Vector3 {
  return isRecord(value) &&
    isFiniteNumber(value.x) && isFiniteNumber(value.y) && isFiniteNumber(value.z);
}

function isSceneEntity(value: unknown): value is SceneEntity {
  if (!isRecord(value)) return false;
  const categories = ["architecture", "furniture", "household", "decoration", "nature", "vehicle", "lighting", "environment"];
  const sources = ["pudimax-procedural", "user-import", "external-library"];
  return isString(value.id) && isString(value.name) &&
    (value.kind === "character" || value.kind === "object") &&
    isVector3(value.position) && isVector3(value.rotation) && isVector3(value.scale) &&
    (value.characterId === undefined || isString(value.characterId)) &&
    (value.assetId === undefined || isString(value.assetId)) &&
    (value.assetCategory === undefined || categories.includes(String(value.assetCategory))) &&
    (value.assetSource === undefined || sources.includes(String(value.assetSource))) &&
    (value.assetLicense === undefined || isString(value.assetLicense)) &&
    (value.materialOverride === undefined || (isRecord(value.materialOverride) &&
      (value.materialOverride.color === undefined || (typeof value.materialOverride.color === "string" && /^#[0-9a-fA-F]{6}$/.test(value.materialOverride.color))) &&
      (value.materialOverride.roughness === undefined || (isFiniteNumber(value.materialOverride.roughness) && value.materialOverride.roughness >= 0 && value.materialOverride.roughness <= 1)) &&
      (value.materialOverride.metalness === undefined || (isFiniteNumber(value.materialOverride.metalness) && value.materialOverride.metalness >= 0 && value.materialOverride.metalness <= 1)) &&
      (value.materialOverride.opacity === undefined || (isFiniteNumber(value.materialOverride.opacity) && value.materialOverride.opacity >= 0 && value.materialOverride.opacity <= 1))));
}

function isCharacterProfile(value: unknown): value is CharacterProfile {
  if (!isRecord(value) || !isRecord(value.appearance) || !isRecord(value.rig)) return false;
  return isString(value.id) && isString(value.displayName) &&
    isPositiveInteger(value.version) && isFiniteNumber(value.age) && value.age >= 0 &&
    isString(value.style) && isString(value.appearance.hair) &&
    isString(value.appearance.eyes) && isString(value.appearance.visualStyle) &&
    value.rig.type === "humanoid" &&
    (value.rig.status === "profile-only" || value.rig.status === "ready");
}

function hasUniqueIds(items: Array<{ id: string }>): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

function isValidProject(value: unknown): value is AnimationProject {
  if (!isRecord(value) || !isRecord(value.scene) || !isRecord(value.timeline)) return false;
  const scene = value.scene;
  const timeline = value.timeline;
  if (value.schemaVersion !== 1 || !isString(value.id) || !isString(value.name)) return false;
  if (!isString(scene.id) || !isString(scene.name) || scene.version !== 1 ||
      !isString(scene.createdAt) || !isString(scene.updatedAt) ||
      !Array.isArray(scene.entities) || !scene.entities.every(isSceneEntity) ||
      !hasUniqueIds(scene.entities as SceneEntity[])) return false;
  if (!isPositiveInteger(timeline.fps) || !isPositiveInteger(timeline.durationFrames) ||
      !Array.isArray(timeline.keyframes)) return false;

  const entities = scene.entities as SceneEntity[];
  const entityIds = new Set(entities.map((entity) => entity.id));
  const validKeyframes = timeline.keyframes.every((key) =>
    isRecord(key) && isString(key.id) && isString(key.entityId) &&
    entityIds.has(key.entityId) && typeof key.frame === "number" &&
    Number.isInteger(key.frame) && key.frame >= 0 && key.frame <= Number(timeline.durationFrames) &&
    (key.property === "position" || key.property === "rotation" || key.property === "scale") &&
    isVector3(key.value)
  );
  if (!validKeyframes || !Array.isArray(value.characterProfiles) ||
      !value.characterProfiles.every(isCharacterProfile)) return false;

  const profiles = value.characterProfiles as CharacterProfile[];
  if (!hasUniqueIds(profiles)) return false;
  const profileIds = new Set(profiles.map((profile) => profile.id));
  return entities.every((entity) =>
    (entity.characterId === undefined || profileIds.has(entity.characterId)) &&
    (entity.kind !== "character" || entity.characterId !== undefined) &&
    (entity.kind !== "object" || entity.characterId === undefined)
  );
}

export function serializeProject(project: AnimationProject): string {
  return JSON.stringify(project, null, 2);
}

export function parseProject(serialized: string): AnimationProject {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("File proyek bukan JSON yang valid.");
  }
  if (!isValidProject(parsed)) {
    throw new Error("Struktur proyek PUDIMAX tidak valid atau versinya tidak didukung.");
  }
  return parsed;
}

export function saveProject(project: AnimationProject, storage: ProjectStorage = browserStorage): void {
  storage.set(`pudimax:project:${project.id}`, serializeProject(project));
}

export function loadProject(id: string, storage: ProjectStorage = browserStorage): AnimationProject | null {
  const data = storage.get(`pudimax:project:${id}`);
  return data ? parseProject(data) : null;
}
