import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { sampleNaturalMotion } from "./natural-motion";
import { HumanoidMotionRetargeter } from "./humanoid-retarget";

describe("HumanoidMotionRetargeter", () => {
  it("maps common humanoid GLB bone names", () => {
    const root = new THREE.Group();
    ["Hips", "LeftUpperArm", "RightUpperArm", "LeftUpperLeg", "RightUpperLeg", "Head"].forEach((name) => {
      const bone = new THREE.Bone();
      bone.name = name;
      root.add(bone);
    });
    expect(new HumanoidMotionRetargeter(root).mappedBoneCount).toBe(5);
  });

  it("applies motion without accumulating rotations when scrubbing", () => {
    const root = new THREE.Group();
    const arm = new THREE.Bone();
    arm.name = "LeftUpperArm";
    root.add(arm);
    const driver = new HumanoidMotionRetargeter(root);
    const pose = sampleNaturalMotion("neutral", Math.PI / 3);
    driver.apply(pose);
    const first = arm.quaternion.clone();
    driver.apply(pose);
    expect(arm.quaternion.angleTo(first)).toBeLessThan(1e-7);
    driver.reset();
    expect(arm.quaternion.angleTo(new THREE.Quaternion())).toBeLessThan(1e-7);
  });

  it("leaves unknown skeleton naming conventions untouched", () => {
    const root = new THREE.Group();
    const bone = new THREE.Bone();
    bone.name = "mixamorig:LeftHandIndex1";
    root.add(bone);
    const driver = new HumanoidMotionRetargeter(root);
    driver.apply(sampleNaturalMotion("neutral", 1));
    expect(driver.mappedBoneCount).toBe(0);
    expect(bone.quaternion.angleTo(new THREE.Quaternion())).toBeLessThan(1e-7);
  });

  it("recognizes Mixamo and VRM humanoid bone aliases", () => {
    const root = new THREE.Group();
    ["mixamorigLeftArm", "mixamorigRightForeArm", "J_Bip_L_UpperArm", "J_Bip_R_LowerLeg"].forEach((name) => {
      const bone = new THREE.Bone();
      bone.name = name;
      root.add(bone);
    });
    expect(new HumanoidMotionRetargeter(root).mappedBoneCount).toBe(4);
  });

});
