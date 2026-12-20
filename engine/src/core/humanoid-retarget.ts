import * as THREE from "three";
import type { NaturalMotionPose } from "./natural-motion";

type BoneRole = "hips" | "leftArm" | "rightArm" | "leftForearm" | "rightForearm" | "leftLeg" | "rightLeg" | "leftShin" | "rightShin" | "leftFoot" | "rightFoot" | "spine" | "chest" | "neck" | "head";

/** Optional per-rig local rotation axes for skeletons with different rest orientations. */
export type HumanoidBoneAxes = Partial<Record<BoneRole, THREE.Vector3>>;

interface BoneBinding {
  bone: THREE.Bone;
  role: BoneRole;
  axis: THREE.Vector3;
  secondaryAxis: THREE.Vector3;
  previous: THREE.Quaternion;
}

const NAME_ALIASES: Record<BoneRole, string[]> = {
  leftArm: ["leftupperarm", "upperarm_l", "upperarml", "leftarm", "arml", "lupperarm"],
  rightArm: ["rightupperarm", "upperarm_r", "upperarmr", "rightarm", "armr", "rupperarm"],
  leftForearm: ["leftlowerarm", "lowerarm_l", "lowerarml", "leftforearm", "forearml", "lforearm"],
  rightForearm: ["rightlowerarm", "lowerarm_r", "lowerarmr", "rightforearm", "forearmr", "rforearm"],
  leftLeg: ["leftupleg", "thigh_l", "thighl", "leftthigh", "leftupperleg", "lupleg", "lthigh"],
  rightLeg: ["rightupleg", "thigh_r", "thighr", "rightthigh", "rightupperleg", "rupleg", "rthigh"],
  leftShin: ["leftleg", "calf_l", "calfl", "leftcalf", "leftlowerleg", "shinl", "lcalf", "llowerleg"],
  rightShin: ["rightleg", "calf_r", "calfr", "rightcalf", "rightlowerleg", "shinr", "rcalf", "rlowerleg"],
  hips: ["hips", "pelvis", "hip"],
  leftFoot: ["leftfoot", "foot_l", "footl", "lfoot"],
  rightFoot: ["rightfoot", "foot_r", "footr", "rfoot"],
  spine: ["spine", "spine1", "spine_01"],
  chest: ["chest", "spine2", "spine_02", "upperchest"],
  neck: ["neck"],
  head: ["head"]
};

function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^mixamorig/, "").replace(/^armature/, "").replace(/^jbip/, "");
}

function roleFor(name: string): BoneRole | null {
  const normalized = normalize(name);
  for (const [role, aliases] of Object.entries(NAME_ALIASES) as [BoneRole, string[]][]) {
    if (aliases.some((alias) => normalize(alias) === normalized)) return role;
  }
  return null;
}

function defaultAxis(role: BoneRole): THREE.Vector3 {
  return role === "neck" || role === "head" || role === "hips"
    ? new THREE.Vector3(0, 1, 0)
    : new THREE.Vector3(1, 0, 0);
}

/**
 * Adds a conservative procedural walk layer to common humanoid GLB skeleton names.
 * A caller can override local rotation axes for a rig whose bone rest orientation differs
 * from the common convention. The previous layer is removed before each sample.
 */
export class HumanoidMotionRetargeter {
  private readonly bindings: BoneBinding[] = [];

  constructor(root: THREE.Object3D, axes: HumanoidBoneAxes = {}) {
    root.traverse((node) => {
      if (!(node instanceof THREE.Bone)) return;
      const role = roleFor(node.name);
      if (role) {
        const configuredAxis = axes[role];
        const axis = configuredAxis?.lengthSq()
          ? configuredAxis.clone().normalize()
          : defaultAxis(role);
        this.bindings.push({ bone: node, role, axis, secondaryAxis: role === "head" ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), previous: new THREE.Quaternion() });
      }
    });
  }

  get mappedBoneCount(): number {
    return this.bindings.length;
  }

  apply(pose: NaturalMotionPose): void {
    for (const binding of this.bindings) {
      binding.bone.quaternion.multiply(binding.previous.clone().invert());
      let angle = 0;
      let secondaryAngle = 0;
      switch (binding.role) {
        case "hips": angle = pose.hipYaw; break;
        case "leftArm": angle = pose.leftArm * 0.72 + pose.shoulderLift; break;
        case "rightArm": angle = pose.rightArm * 0.72 - pose.shoulderLift; break;
        case "leftForearm": angle = Math.max(0, pose.leftArm) * 0.18; break;
        case "rightForearm": angle = Math.max(0, pose.rightArm) * 0.18; break;
        case "leftLeg": angle = pose.leftLeg * 0.82; break;
        case "rightLeg": angle = pose.rightLeg * 0.82; break;
        case "leftShin": angle = -pose.leftKnee; break;
        case "rightShin": angle = -pose.rightKnee; break;
        case "leftFoot": angle = pose.leftFootLift + pose.leftFootRoll; break;
        case "rightFoot": angle = pose.rightFootLift + pose.rightFootRoll; break;
        case "spine": angle = pose.torsoLean * 0.35; break;
        case "chest": angle = pose.torsoLean * 0.65; secondaryAngle = pose.chestYaw; break;
        case "neck": angle = pose.headYaw * 0.35; break;
        case "head": angle = pose.headYaw * 0.65; secondaryAngle = pose.headPitch; break;
      }
      const next = new THREE.Quaternion().setFromAxisAngle(binding.axis, angle);
      if (secondaryAngle !== 0) next.multiply(new THREE.Quaternion().setFromAxisAngle(binding.secondaryAxis, secondaryAngle));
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
