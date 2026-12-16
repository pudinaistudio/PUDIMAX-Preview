import { describe, expect, it } from "vitest";
import { ELSA_PROFILE, YOLA_PROFILE, getCharacterProfile } from "../src/core/characters";
import { createStarterProject } from "../src/core/engine";
import { parseProject, serializeProject } from "../src/core/project";
import { addKeyframe, createTimeline, sampleVector3AtFrame } from "../src/core/timeline";
import { addCharacterProfile, createCharacterProfile, duplicateCharacterProfile, removeCharacterProfile, updateCharacterProfile } from "../src/core/character-library";
import { addAssetInstance, BUILTIN_ASSETS, createLivingRoomSet, getAssetDefinition } from "../src/core/asset-library";

describe("PUDIMAX Animation Engine Core", () => {
  it("creates a starter project with Elsa as a distinct profile", () => {
    const project = createStarterProject();
    expect(project.scene.entities[0]?.characterId).toBe("elsa");
    expect(getCharacterProfile("elsa")?.id).not.toBe(YOLA_PROFILE.id);
    expect(ELSA_PROFILE.age).toBe(18);
  });

  it("adds and replaces a keyframe at the same entity, frame and property", () => {
    const timeline = createTimeline(24, 100);
    const first = addKeyframe(timeline, { entityId: "elsa-1", frame: 12, property: "position", value: { x: 0, y: 1, z: 0 } });
    const second = addKeyframe(first, { entityId: "elsa-1", frame: 12, property: "position", value: { x: 0, y: 2, z: 0 } });
    expect(second.keyframes).toHaveLength(1);
    expect(second.keyframes[0]?.value.y).toBe(2);
  });

  it("rejects keyframes outside the timeline and non-finite values", () => {
    const timeline = createTimeline(24, 10);
    expect(() => addKeyframe(timeline, {
      entityId: "x", frame: 11, property: "position", value: { x: 0, y: 0, z: 0 }
    })).toThrow();
    expect(() => addKeyframe(timeline, {
      entityId: "x", frame: 2, property: "position", value: { x: Number.NaN, y: 0, z: 0 }
    })).toThrow();
  });

  it("requires integer positive timeline settings", () => {
    expect(() => createTimeline(0, 10)).toThrow();
    expect(() => createTimeline(24, 2.5)).toThrow();
  });

  it("samples a linear value between keyframes and holds endpoints", () => {
    let timeline = createTimeline(24, 100);
    timeline = addKeyframe(timeline, {
      entityId: "elsa-1", frame: 10, property: "position", value: { x: 0, y: 0, z: 0 }
    });
    timeline = addKeyframe(timeline, {
      entityId: "elsa-1", frame: 30, property: "position", value: { x: 10, y: 4, z: -2 }
    });
    expect(sampleVector3AtFrame(timeline, "elsa-1", "position", 20)).toEqual({ x: 5, y: 2, z: -1 });
    expect(sampleVector3AtFrame(timeline, "elsa-1", "position", 0)).toEqual({ x: 0, y: 0, z: 0 });
    expect(sampleVector3AtFrame(timeline, "elsa-1", "position", 40)).toEqual({ x: 10, y: 4, z: -2 });
  });

  it("returns undefined when no matching animation track exists", () => {
    expect(sampleVector3AtFrame(createTimeline(), "missing", "position", 0)).toBeUndefined();
  });

  it("serializes and restores a project", () => {
    const project = createStarterProject();
    expect(parseProject(serializeProject(project))).toEqual(project);
  });

  it("rejects malformed JSON and structurally invalid projects", () => {
    expect(() => parseProject("{not-json")).toThrow();
    expect(() => parseProject(JSON.stringify({
      schemaVersion: 1,
      id: "bad-project",
      name: "Broken",
      scene: { entities: [] },
      timeline: { fps: 24, durationFrames: 240, keyframes: [] },
      characterProfiles: []
    }))).toThrow();
  });

  it("rejects keyframes that reference missing entities", () => {
    const project = createStarterProject();
    const invalid = {
      ...project,
      timeline: {
        ...project.timeline,
        keyframes: [{
          id: "bad-key",
          entityId: "missing-entity",
          frame: 0,
          property: "position",
          value: { x: 0, y: 0, z: 0 }
        }]
      }
    };
    expect(() => parseProject(JSON.stringify(invalid))).toThrow();
  });
  it("rejects duplicate character IDs and broken character references", () => {
    const project = createStarterProject();
    const duplicate = {
      ...project,
      characterProfiles: [...project.characterProfiles, { ...project.characterProfiles[0]! }]
    };
    expect(() => parseProject(JSON.stringify(duplicate))).toThrow();

    const brokenReference = {
      ...project,
      scene: {
        ...project.scene,
        entities: project.scene.entities.map((entity, index) =>
          index === 0 ? { ...entity, characterId: "missing-profile" } : entity
        )
      }
    };
    expect(() => parseProject(JSON.stringify(brokenReference))).toThrow();
  });

  it("rejects non-finite character age values", () => {
    const project = createStarterProject();
    const invalid = {
      ...project,
      characterProfiles: project.characterProfiles.map((profile) =>
        profile.id === "elsa" ? { ...profile, age: Number.POSITIVE_INFINITY } : profile
      )
    };
    expect(() => parseProject(JSON.stringify(invalid))).toThrow();
  });

});

describe("Creator-first character library", () => {
  const draft = { displayName: "Mira", age: 24, style: "stylized-3d", hair: "silver bob", eyes: "green", visualStyle: "soft cinematic 3D" };
  it("creates a user character without changing Elsa", () => {
    const project = createStarterProject();
    const updated = addCharacterProfile(project, createCharacterProfile(draft, "mira-001"));
    expect(updated.characterProfiles.map((item) => item.id)).toContain("mira-001");
    expect(updated.characterProfiles.find((item) => item.id === "elsa")).toEqual(ELSA_PROFILE);
    expect(project.characterProfiles).toHaveLength(1);
  });
  it("updates by stable ID and increments version", () => {
    const project = addCharacterProfile(createStarterProject(), createCharacterProfile(draft, "mira-001"));
    const updated = updateCharacterProfile(project, "mira-001", { ...draft, displayName: "Mira Nova" });
    expect(updated.characterProfiles.find((item) => item.id === "mira-001")?.displayName).toBe("Mira Nova");
    expect(updated.characterProfiles.find((item) => item.id === "mira-001")?.version).toBe(2);
  });
  it("duplicates into an independent profile", () => {
    const project = addCharacterProfile(createStarterProject(), createCharacterProfile(draft, "mira-001"));
    const duplicated = duplicateCharacterProfile(project, "mira-001", "mira-002");
    expect(duplicated.characterProfiles.find((item) => item.id === "mira-002")?.displayName).toBe("Mira Copy");
  });
  it("prevents deleting a character referenced by a scene", () => {
    expect(() => removeCharacterProfile(createStarterProject(), "elsa")).toThrow(/sedang digunakan/);
  });
  it("rejects empty names and invalid ages", () => {
    expect(() => createCharacterProfile({ ...draft, displayName: " " }, "bad")).toThrow();
    expect(() => createCharacterProfile({ ...draft, age: -1 }, "bad")).toThrow();
    expect(() => createCharacterProfile({ ...draft, age: 151 }, "bad")).toThrow();
  });
});


describe("Scene asset library", () => {
  it("provides a useful starter catalog across scene categories", () => {
    const categories = new Set(BUILTIN_ASSETS.map((asset) => asset.category));
    expect(BUILTIN_ASSETS.length).toBeGreaterThanOrEqual(15);
    expect(categories).toContain("architecture");
    expect(categories).toContain("furniture");
    expect(categories).toContain("household");
    expect(categories).toContain("nature");
    expect(getAssetDefinition("sofa")?.name).toBe("Sofa");
  });

  it("adds an object instance with stable asset provenance and independent transforms", () => {
    const project = createStarterProject();
    const sofa = getAssetDefinition("sofa")!;
    const updatedScene = addAssetInstance(project.scene, sofa, "Sofa ruang keluarga", "sofa-001");
    const instance = updatedScene.entities.find((entity) => entity.id === "sofa-001");
    expect(instance?.kind).toBe("object");
    expect(instance?.assetId).toBe("sofa");
    expect(instance?.assetCategory).toBe("furniture");
    expect(instance?.assetSource).toBe("pudimax-procedural");
    expect(instance?.assetLicense).toBe("procedural");
    expect(project.scene.entities).toHaveLength(1);
  });

  it("creates a furnished living room set with reusable asset references", () => {
    const project = createStarterProject();
    const scene = createLivingRoomSet(project.scene);
    const newObjects = scene.entities.filter((entity) => entity.kind === "object");
    expect(newObjects).toHaveLength(11);
    expect(newObjects.map((entity) => entity.assetId)).toContain("room-floor");
    expect(newObjects.map((entity) => entity.assetId)).toContain("sofa");
    expect(newObjects.map((entity) => entity.assetId)).toContain("room-door");
    expect(new Set(newObjects.map((entity) => entity.id)).size).toBe(11);
    expect(project.scene.entities).toHaveLength(1);
    expect(parseProject(serializeProject({ ...project, scene }))).toEqual({ ...project, scene });
  });

  it("round-trips editable material overrides and rejects out-of-range values", () => {
    const project = createStarterProject();
    const scene = addAssetInstance(project.scene, getAssetDefinition("sofa")!, "Sofa", "sofa-material");
    const edited = { ...project, scene: { ...scene, entities: scene.entities.map((entity) => entity.id === "sofa-material" ? { ...entity, materialOverride: { color: "#ff8844", roughness: 0.4, metalness: 0.1, opacity: 0.9 } } : entity) } };
    expect(parseProject(serializeProject(edited))).toEqual(edited);
    const invalid = { ...edited, scene: { ...edited.scene, entities: edited.scene.entities.map((entity) => entity.id === "sofa-material" ? { ...entity, materialOverride: { roughness: 2 } } : entity) } };
    expect(() => parseProject(JSON.stringify(invalid))).toThrow();
  });

  it("rejects duplicate scene entity IDs for asset instances", () => {
    const project = createStarterProject();
    expect(() => addAssetInstance(project.scene, getAssetDefinition("table")!, "Meja", project.scene.entities[0]!.id)).toThrow();
  });

  it("round-trips scene asset references and rejects invalid provenance", () => {
    const project = createStarterProject();
    const scene = addAssetInstance(project.scene, getAssetDefinition("plant")!, "Tanaman", "plant-001");
    const withAsset = { ...project, scene };
    expect(parseProject(serializeProject(withAsset))).toEqual(withAsset);

    const invalid = {
      ...withAsset,
      scene: {
        ...scene,
        entities: scene.entities.map((entity) =>
          entity.id === "plant-001" ? { ...entity, assetCategory: "unknown-category" } : entity
        )
      }
    };
    expect(() => parseProject(JSON.stringify(invalid))).toThrow();
  });
});


import { resolveKinematicPosition, stepRigidBody, type Aabb } from "../src/core/physics";

describe("Physics and collision", () => {
  const table: Aabb = {
    min: { x: -0.6, y: 0.74, z: -0.375 },
    max: { x: 0.6, y: 0.86, z: 0.375 }
  };
  const characterHalf = { x: 0.35, y: 0.9, z: 0.35 };

  it("stops a character at a table instead of allowing pass-through", () => {
    const resolved = resolveKinematicPosition(
      { x: -1.35, y: 0, z: 0 },
      { x: 1.35, y: 0, z: 0 },
      characterHalf,
      [table]
    );
    expect(resolved.x).toBeCloseTo(-0.95, 5);
    expect(resolved.y).toBe(0);
  });

  it("keeps a character grounded and allows motion away from a collider", () => {
    const resolved = resolveKinematicPosition(
      { x: -0.95, y: 0, z: 0 },
      { x: -1.5, y: -2, z: 0 },
      characterHalf,
      [table]
    );
    expect(resolved.x).toBe(-1.5);
    expect(resolved.y).toBe(0);
  });

  it("applies gravity and resolves a falling body against the ground", () => {
    const body = {
      position: { x: 0, y: 0.05, z: 0 },
      velocity: { x: 0, y: -1, z: 0 },
      halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
      restitution: 0,
      friction: 0.5
    };
    const next = stepRigidBody(body, 1 / 30, []);
    expect(next.position.y).toBeCloseTo(0.2, 5);
    expect(next.velocity.y).toBe(0);
  });

  it("does not tunnel through a wall during a large keyframe move", () => {
    const wall: Aabb = {
      min: { x: 0, y: 0, z: -2 },
      max: { x: 0.2, y: 3, z: 2 }
    };
    const resolved = resolveKinematicPosition(
      { x: -2, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      characterHalf,
      [wall]
    );
    expect(resolved.x).toBeCloseTo(-0.35, 5);
  });
});
