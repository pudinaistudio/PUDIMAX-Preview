import * as THREE from "three";
import type { NaturalMotionPose } from "./natural-motion";

type BoneRole = "leftArm" | "rightArm" | "leftForearm" | "rightForearm" | "leftLeg" | "rightLeg" | "leftShin" | "rightShin" | "spine" | "chest" | "neck" | "head";

interface BoneBinding {
  bone: THREE.Bone;
  role: BoneRole;
  previous: THREE.Quaternion;
}

const NAME_ALIASES: Record<BoneRole, string[]> = {
  leftArm: ["leftupperarm", "upperarm_l", "upperarml", "leftarm", "arml"],
  rightArm: ["rightupperarm", "upperarm_r", "upperarmr", "rightarm", "armr"],
  leftForearm: ["leftlowerarm", "lowerarm_l", "lowerarml", "leftforearm", "forearml"],
  rightForearm: ["rightlowerarm", "lowerarm_r", "lowerarmr", "rightforearm", "forearmr"],
  leftLeg: ["leftupleg", "thigh_l", "thighl", "leftthigh", "leftupperleg"],
  rightLeg: ["rightupleg", "thigh_r", "thighr", "rightthigh", "rightupperleg"],
  leftShin: ["leftleg", "calf_l", "calfl", "leftcalf", "leftlowerleg", "shinl"],
  rightShin: ["rightleg", "calf_r", "calfr", "rightcalf", "rightlowerleg", "shinr"],
  spine: ["spine", "spine1", "spine_01"],
  chest: ["chest", "spine2", "spine_02", "upperchest"],
  neck: ["neck"],
  head: ["head"]
};

function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function roleFor(name: string): BoneRole | null {
  const normalized = normalize(name);
  for (const [role, aliases] of Object.entries(NAME_ALIASES) as [BoneRole, string[]][]) {
    if (aliases.some((alias) => normalize(alias) === normalized)) return role;
  }
  return null;
}

/**
 * Adds a conservative procedural walk layer to common humanoid GLB skeleton names.
 * The previous layer is removed before each sample, so repeated scrubbing never accumulates rotation.
 * Unknown skeleton conventions are left untouched.
 */
export class HumanoidMotionRetargeter {
  private readonly bindings: BoneBinding[] = [];

  constructor(root: THREE.Object3D) {
    root.traverse((node) => {
      if (!(node instanceof THREE.Bone)) return;
      const role = roleFor(node.name);
      if (role) this.bindings.push({ bone: node, role, previous: new THREE.Quaternion() });
    });
  }

  get mappedBoneCount(): number {
    return this.bindings.length;
  }

  apply(pose: NaturalMotionPose): void {
    const identity = new THREE.Quaternion();
    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    for (const binding of this.bindings) {
      binding.bone.quaternion.multiply(binding.previous.clone().invert());
      let angle = 0;
      let axis = axisX;
      switch (binding.role) {
        case "leftArm": angle = pose.leftArm * 0.72; break;
        case "rightArm": angle = pose.rightArm * 0.72; break;
        case "leftForearm": angle = Math.max(0, pose.leftArm) * 0.18; break;
        case "rightForearm": angle = Math.max(0, pose.rightArm) * 0.18; break;
        case "leftLeg": angle = pose.leftLeg * 0.82; break;
        case "rightLeg": angle = pose.rightLeg * 0.82; break;
        case "leftShin": angle = Math.max(0, pose.leftLeg) * -0.38; break;
        case "rightShin": angle = Math.max(0, pose.rightLeg) * -0.38; break;
        case "spine": angle = pose.torsoLean * 0.35; break;
        case "chest": angle = pose.torsoLean * 0.65; break;
        case "neck": angle = pose.headYaw * 0.35; axis = axisY; break;
        case "head": angle = pose.headYaw * 0.65; axis = axisY; break;
      }
      const next = identity.clone().setFromAxisAngle(axis, angle);
      binding.bone.quaternion.multiply(next);
      binding.previous.copy(next);
    }
  }

  reset(): void {
    for (const binding of this.bindings) {
      binding.bone.quaternion.multiply(binding.previous.clone().invert());
      binding.previous.identity();
    }
  }
}
