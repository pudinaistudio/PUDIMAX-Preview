export type MotionStyle = "feminine" | "masculine" | "neutral";

export type Vector3 = { x: number; y: number; z: number };

export type SceneAssetCategory =
  | "architecture" | "furniture" | "household" | "decoration"
  | "nature" | "vehicle" | "lighting" | "environment";

export interface SceneEntity {
  id: string;
  name: string;
  kind: "character" | "object";
  position: Vector3;
  rotation: Vector3;
  scale: Vector3;
  characterId?: string;
  assetId?: string;
  assetCategory?: SceneAssetCategory;
  assetSource?: "pudimax-procedural" | "user-import" | "external-library";
  assetLicense?: string;
  materialOverride?: { color?: string; roughness?: number; metalness?: number; opacity?: number };
}

export interface SceneDocument {
  id: string;
  name: string;
  version: 1;
  createdAt: string;
  updatedAt: string;
  entities: SceneEntity[];
}

export interface CharacterProfile {
  id: string;
  displayName: string;
  version: number;
  style: string;
  age: number;
  motionStyle?: MotionStyle;
  appearance: {
    hair: string;
    eyes: string;
    visualStyle: string;
  };
  rig: {
    type: "humanoid";
    status: "profile-only" | "ready";
  };
}

export interface Keyframe {
  id: string;
  entityId: string;
  frame: number;
  property: "position" | "rotation" | "scale";
  value: Vector3;
}

export interface AnimationTimeline {
  fps: number;
  durationFrames: number;
  keyframes: Keyframe[];
}

export interface AnimationProject {
  schemaVersion: 1;
  id: string;
  name: string;
  scene: SceneDocument;
  timeline: AnimationTimeline;
  characterProfiles: CharacterProfile[];
}
