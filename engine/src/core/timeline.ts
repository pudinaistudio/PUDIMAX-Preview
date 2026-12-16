import type { AnimationTimeline, Keyframe, Vector3 } from "./types";

export type AnimatedProperty = Keyframe["property"];

function assertFiniteVector(value: Vector3): void {
  if (![value.x, value.y, value.z].every(Number.isFinite)) {
    throw new Error("Nilai keyframe harus berupa angka yang valid.");
  }
}

export function createTimeline(fps = 24, durationFrames = 240): AnimationTimeline {
  if (!Number.isInteger(fps) || fps <= 0 || !Number.isInteger(durationFrames) || durationFrames <= 0) {
    throw new Error("FPS dan durasi frame harus bilangan bulat lebih dari nol.");
  }
  return { fps, durationFrames, keyframes: [] };
}

export function addKeyframe(
  timeline: AnimationTimeline,
  input: Omit<Keyframe, "id">
): AnimationTimeline {
  if (!input.entityId.trim()) throw new Error("ID entity wajib diisi.");
  if (!Number.isInteger(input.frame) || input.frame < 0 || input.frame > timeline.durationFrames) {
    throw new Error("Frame berada di luar durasi timeline.");
  }
  assertFiniteVector(input.value);

  const value: Vector3 = { ...input.value };
  const keyframe: Keyframe = { ...input, value, id: crypto.randomUUID() };
  const keyframes = [
    ...timeline.keyframes.filter((item) =>
      !(item.entityId === input.entityId && item.frame === input.frame && item.property === input.property)
    ),
    keyframe
  ].sort((a, b) => a.frame - b.frame);
  return { ...timeline, keyframes };
}

/**
 * Samples a property at a frame using linear interpolation between surrounding
 * keyframes. Values before/after the keyed range hold the nearest endpoint.
 * Returns undefined when the entity/property has no keyframes.
 */
export function sampleVector3AtFrame(
  timeline: AnimationTimeline,
  entityId: string,
  property: AnimatedProperty,
  frame: number
): Vector3 | undefined {
  if (!Number.isFinite(frame)) throw new Error("Frame sampling harus berupa angka valid.");

  const keys = timeline.keyframes
    .filter((key) => key.entityId === entityId && key.property === property)
    .sort((a, b) => a.frame - b.frame);

  if (keys.length === 0) return undefined;
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;

  if (frame <= first.frame) return { ...first.value };
  if (frame >= last.frame) return { ...last.value };

  for (let index = 0; index < keys.length - 1; index += 1) {
    const from = keys[index]!;
    const to = keys[index + 1]!;
    if (frame >= from.frame && frame <= to.frame) {
      const span = to.frame - from.frame;
      const t = span === 0 ? 0 : (frame - from.frame) / span;
      return {
        x: from.value.x + (to.value.x - from.value.x) * t,
        y: from.value.y + (to.value.y - from.value.y) * t,
        z: from.value.z + (to.value.z - from.value.z) * t
      };
    }
  }

  return { ...last.value };
}
