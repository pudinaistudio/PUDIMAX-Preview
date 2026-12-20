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
    expect(new HumanoidMotionRetargeter(root).mappedBoneCount).toBe(6);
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

  it("preserves a model's original rest rotation after reset", () => {
    const root = new THREE.Group();
    const arm = new THREE.Bone();
    arm.name = "LeftUpperArm";
    arm.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.4);
    root.add(arm);
    const rest = arm.quaternion.clone();
    const driver = new HumanoidMotionRetargeter(root);
    driver.apply(sampleNaturalMotion("neutral", 0.8));
    driver.reset();
    expect(arm.quaternion.angleTo(rest)).toBeLessThan(1e-7);
  });

  it("allows per-rig local axis calibration", () => {
    const root = new THREE.Group();
    const arm = new THREE.Bone();
    arm.name = "LeftUpperArm";
    root.add(arm);
    const driver = new HumanoidMotionRetargeter(root, {
      leftArm: new THREE.Vector3(0, 1, 0)
    });
    const pose = sampleNaturalMotion("neutral", Math.PI / 3);
    driver.apply(pose);
    const expected = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.leftArm * 0.72 + pose.shoulderLift);
    expect(arm.quaternion.angleTo(expected)).toBeLessThan(1e-7);
  });

  it("drives pelvis and foot bones with layered pose values", () => {
    const root = new THREE.Group();
    const hips = new THREE.Bone(); hips.name = "Hips"; root.add(hips);
    const foot = new THREE.Bone(); foot.name = "LeftFoot"; root.add(foot);
    const pose = sampleNaturalMotion("neutral", Math.PI / 4);
    const driver = new HumanoidMotionRetargeter(root);
    driver.apply(pose);
    expect(hips.quaternion.angleTo(new THREE.Quaternion())).toBeGreaterThan(0);
    expect(foot.quaternion.angleTo(new THREE.Quaternion())).toBeGreaterThan(0);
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
