import type { Vector3 } from "./types";

export interface Aabb {
  min: Vector3;
  max: Vector3;
}

export interface PhysicsBody {
  position: Vector3;
  velocity: Vector3;
  halfExtents: Vector3;
  mass?: number;
  restitution?: number;
  friction?: number;
}

const EPSILON = 1e-6;

function overlapsOnAxis(a: number, halfA: number, minB: number, maxB: number): boolean {
  return a + halfA > minB + EPSILON && a - halfA < maxB - EPSILON;
}

function overlapsOtherAxes(position: Vector3, half: Vector3, box: Aabb, axis: keyof Vector3): boolean {
  const axes: Array<keyof Vector3> = ["x", "y", "z"];
  return axes.filter((item) => item !== axis).every((item) =>
    overlapsOnAxis(position[item], half[item], box.min[item], box.max[item])
  );
}

/**
 * Resolves an animated (kinematic) character against static AABB colliders.
 * Motion is swept one axis at a time so a fast keyframe cannot tunnel through
 * a wall or table. Character position is its foot/root point.
 */
export function resolveKinematicPosition(
  previous: Vector3,
  desired: Vector3,
  halfExtents: Vector3,
  colliders: readonly Aabb[],
  groundY = 0
): Vector3 {
  const result = { ...desired };
  const axes: Array<keyof Vector3> = ["x", "z", "y"];

  for (const axis of axes) {
    const start = previous[axis];
    const end = result[axis];
    if (Math.abs(end - start) < EPSILON) continue;

    for (const box of colliders) {
      if (!overlapsOtherAxes(result, halfExtents, box, axis)) continue;
      const half = halfExtents[axis];
      const min = box.min[axis];
      const max = box.max[axis];
      if (end > start && start + half <= min + EPSILON && end + half > min) {
        result[axis] = Math.min(result[axis], min - half);
      } else if (end < start && start - half >= max - EPSILON && end - half < max) {
        result[axis] = Math.max(result[axis], max + half);
      }
    }
  }

  result.y = Math.max(result.y, groundY);
  return result;
}

/** Basic gravity + contact response for dynamic props, in metres and seconds. */
export function stepRigidBody(
  body: PhysicsBody,
  deltaSeconds: number,
  colliders: readonly Aabb[],
  gravity = 9.81,
  groundY = 0
): PhysicsBody {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return body;
  const dt = Math.min(deltaSeconds, 1 / 15);
  const mass = Math.max(body.mass ?? 1, EPSILON);
  const velocity = { ...body.velocity, y: body.velocity.y - gravity * dt };
  const desired = {
    x: body.position.x + velocity.x * dt,
    y: body.position.y + velocity.y * dt,
    z: body.position.z + velocity.z * dt
  };
  const bodyGroundY = groundY + body.halfExtents.y;
  const resolved = resolveKinematicPosition(body.position, desired, body.halfExtents, colliders, bodyGroundY);
  const hitGround = resolved.y > desired.y && desired.y < bodyGroundY;
  const nextVelocity = { ...velocity };
  if (hitGround) {
    nextVelocity.y = Math.abs(velocity.y) < 0.5 ? 0 : -velocity.y * (body.restitution ?? 0.05);
    const friction = Math.max(0, Math.min(1, body.friction ?? 0.35));
    nextVelocity.x *= 1 - friction * dt;
    nextVelocity.z *= 1 - friction * dt;
  }
  return { ...body, position: resolved, velocity: nextVelocity, mass };
}
