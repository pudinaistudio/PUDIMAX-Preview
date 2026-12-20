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

  it("keeps both feet as independently rotatable pivots", () => {
    const rig = createHumanoidRig();
    rig.leftFoot.rotation.z = 0.12;
    rig.rightFoot.rotation.z = -0.08;
    expect(rig.leftFoot.rotation.z).toBeCloseTo(0.12);
    expect(rig.rightFoot.rotation.z).toBeCloseTo(-0.08);
  });
});
