import type { AnimationTimeline, Vector3 } from "./types";

export interface TravelMotionSample {
  phase: number;
  moving: boolean;
  distance: number;
}

const EPSILON = 1e-6;

/**
 * Derives walk cadence from keyed root travel rather than elapsed timeline time.
 * This keeps the gait synchronized with the character's actual path and stops
 * the limbs when the path is holding at either endpoint.
 */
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

  if (keys.length < 2) return { phase: 0, moving: false, distance: 0 };

  let distance = 0;
  let moving = false;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const from = keys[index]!;
    const to = keys[index + 1]!;
    const dx = to.value.x - from.value.x;
    const dy = to.value.y - from.value.y;
    const dz = to.value.z - from.value.z;
    const segmentLength = Math.hypot(dx, dy, dz);
    if (segmentLength <= EPSILON) continue;

    if (frame >= to.frame) {
      distance += segmentLength;
      continue;
    }
    if (frame > from.frame) {
      const progress = Math.max(0, Math.min(1, (frame - from.frame) / (to.frame - from.frame)));
      distance += segmentLength * progress;
      moving = true;
    }
    break;
  }

  return {
    phase: (distance / strideLength) * Math.PI * 2,
    moving,
    distance
  };
}
