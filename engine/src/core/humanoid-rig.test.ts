import { describe, expect, it } from "vitest";
import { createHumanoidRig } from "./humanoid-rig";

describe("createHumanoidRig", () => {
  it("builds articulated knees and feet under each upper leg", () => {
    const rig = createHumanoidRig();
    expect(rig.leftShin.parent).toBe(rig.leftLeg);
    expect(rig.rightShin.parent).toBe(rig.rightLeg);
    expect(rig.leftFoot.parent).toBe(rig.leftShin);
    expect(rig.rightFoot.parent).toBe(rig.rightShin);
  });

  it("builds independently articulated elbows and attaches hands to forearms", () => {
    const rig = createHumanoidRig();
    expect(rig.leftForearm.parent).toBe(rig.leftArm);
    expect(rig.rightForearm.parent).toBe(rig.rightArm);
    expect(rig.leftHand.parent).toBe(rig.leftForearm);
    expect(rig.rightHand.parent).toBe(rig.rightForearm);
    rig.leftForearm.rotation.z = -0.2;
    rig.rightForearm.rotation.z = -0.1;
    expect(rig.leftForearm.rotation.z).not.toBe(rig.rightForearm.rotation.z);
  });

  it("keeps both feet as independently rotatable pivots", () => {
    const rig = createHumanoidRig();
    rig.leftFoot.rotation.z = 0.12;
    rig.rightFoot.rotation.z = -0.08;
    expect(rig.leftFoot.rotation.z).toBeCloseTo(0.12);
    expect(rig.rightFoot.rotation.z).toBeCloseTo(-0.08);
  });
});

  it("includes distinct eye landmarks and a modeled smile on the head", () => {
    const rig = createHumanoidRig();
    const names: string[] = [];
    rig.head.traverse((node) => names.push(node.name));
    expect(names).toContain("EyeWhite_L");
    expect(names).toContain("EyeWhite_R");
    expect(names).toContain("FacialSmile");
  });
