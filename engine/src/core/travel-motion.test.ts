import { describe, expect, it } from "vitest";
import { addKeyframe, createTimeline } from "./timeline";
import { sampleTravelMotion } from "./travel-motion";

describe("sampleTravelMotion", () => {
  it("keeps the gait still when there is no position path", () => {
    const timeline = createTimeline();
    expect(sampleTravelMotion(timeline, "hero", 10)).toEqual({ phase: 0, moving: false, intensity: 0, distance: 0 });
  });

  it("derives phase from distance travelled, not elapsed time", () => {
    let timeline = createTimeline();
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 0, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 120, property: "position", value: { x: 1, y: 0, z: 0 } });
    const quarter = sampleTravelMotion(timeline, "hero", 30, 1);
    const half = sampleTravelMotion(timeline, "hero", 60, 1);
    expect(quarter.distance).toBeCloseTo(0.25);
    expect(quarter.phase).toBeCloseTo(Math.PI / 2);
    expect(half.phase).toBeCloseTo(Math.PI);
    expect(quarter.moving).toBe(true);
  });

  it("fades gait in and out smoothly at path boundaries", () => {
    let timeline = createTimeline();
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 0, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 100, property: "position", value: { x: 2, y: 0, z: 0 } });
    const start = sampleTravelMotion(timeline, "hero", 0);
    const early = sampleTravelMotion(timeline, "hero", 8);
    const middle = sampleTravelMotion(timeline, "hero", 50);
    const late = sampleTravelMotion(timeline, "hero", 92);
    const end = sampleTravelMotion(timeline, "hero", 100);
    expect(start.intensity).toBe(0);
    expect(early.intensity).toBeGreaterThan(0);
    expect(early.intensity).toBeLessThan(middle.intensity);
    expect(late.intensity).toBeLessThan(middle.intensity);
    expect(end.intensity).toBe(0);
    expect(end.moving).toBe(false);
  });

  it("keeps full gait through intermediate moving keyframes", () => {
    let timeline = createTimeline();
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 0, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 50, property: "position", value: { x: 1, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 100, property: "position", value: { x: 2, y: 0, z: 0 } });
    expect(sampleTravelMotion(timeline, "hero", 50).intensity).toBeCloseTo(1);
  });

  it("stops limb motion after the final position keyframe", () => {
    let timeline = createTimeline();
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 0, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 24, property: "position", value: { x: 1, y: 0, z: 0 } });
    const stopped = sampleTravelMotion(timeline, "hero", 24);
    expect(stopped.moving).toBe(false);
    expect(stopped.intensity).toBe(0);
    expect(stopped.distance).toBeCloseTo(1);
    expect(stopped.phase).toBeCloseTo((1 / 0.85) * Math.PI * 2);
  });

  it("ignores zero-distance holds between keyframes", () => {
    let timeline = createTimeline();
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 0, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 24, property: "position", value: { x: 0, y: 0, z: 0 } });
    timeline = addKeyframe(timeline, { entityId: "hero", frame: 48, property: "position", value: { x: 2, y: 0, z: 0 } });
    const sample = sampleTravelMotion(timeline, "hero", 36, 1);
    expect(sample.distance).toBeCloseTo(1);
    expect(sample.moving).toBe(true);
  });
});
