import type { AnimationTimeline } from "./types";

export interface TravelMotionSample {
  phase: number;
  moving: boolean;
  intensity: number;
  distance: number;
}

const EPSILON = 1e-6;
const RAMP_FRACTION = 0.16;

function smoothstep(value: number): number {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

/** Distance-driven gait with soft start/stop fades to avoid abrupt limb activation. */
export function sampleTravelMotion(
  timeline: AnimationTimeline,
  entityId: string,
  frame: number,
  strideLength = 0.85
): TravelMotionSample {
  if (!Number.isFinite(frame)) throw new Error("Frame sampling harus berupa angka valid.");
  if (!Number.isFinite(strideLength) || strideLength <= 0) {
    throw new Error("Panjang langkah harus lebih besar dari nol.");
  }
  const keys = timeline.keyframes
    .filter((key) => key.entityId === entityId && key.property === "position")
    .sort((a, b) => a.frame - b.frame);
  if (keys.length < 2) return { phase: 0, moving: false, intensity: 0, distance: 0 };

  const lengths = keys.slice(0, -1).map((from, index) => {
    const to = keys[index + 1]!;
    return to.frame > from.frame
      ? Math.hypot(to.value.x - from.value.x, to.value.y - from.value.y, to.value.z - from.value.z)
      : 0;
  });
  const active = lengths.map((length, index) => length > EPSILON ? index : -1).filter((index) => index >= 0);
  if (active.length === 0) return { phase: 0, moving: false, intensity: 0, distance: 0 };

  const first = active[0]!;
  const last = active[active.length - 1]!;
  let distance = 0;
  let intensity = 0;
  for (let index = 0; index < lengths.length; index += 1) {
    const from = keys[index]!;
    const to = keys[index + 1]!;
    const length = lengths[index]!;
    if (length <= EPSILON) continue;
    if (frame >= to.frame) {
      distance += length;
      continue;
    }
    if (frame >= from.frame) {
      const progress = Math.max(0, Math.min(1, (frame - from.frame) / (to.frame - from.frame)));
      distance += length * progress;
      let fade = 1;
      if (index === first) fade = Math.min(fade, smoothstep(progress / RAMP_FRACTION));
      if (index === last) fade = Math.min(fade, smoothstep((1 - progress) / RAMP_FRACTION));
      intensity = fade;
    }
    break;
  }
  return {
    phase: (distance / strideLength) * Math.PI * 2,
    moving: intensity > EPSILON,
    intensity,
    distance
  };
}
