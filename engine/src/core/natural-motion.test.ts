import { describe, expect, it } from "vitest";
import { sampleNaturalMotion } from "./natural-motion";

describe("sampleNaturalMotion", () => {
  it("returns finite values for every profile", () => {
    for (const style of ["feminine", "masculine", "neutral"] as const) {
      const pose = sampleNaturalMotion(style, 1.25);
      Object.values(pose).forEach((value) => expect(Number.isFinite(value)).toBe(true));
    }
  });

  it("allows a zero-intensity idle pose", () => {
    const pose = sampleNaturalMotion("feminine", 2.4, 0);
    Object.values(pose).forEach((value) => expect(value).toBeCloseTo(0, 12));
  });

  it("keeps style differences subtle and configurable", () => {
    const feminine = sampleNaturalMotion("feminine", Math.PI / 4);
    const masculine = sampleNaturalMotion("masculine", Math.PI / 4);
    expect(feminine.hipSway).not.toBe(masculine.hipSway);
    expect(Math.abs(feminine.hipSway)).toBeLessThan(0.1);
    expect(Math.abs(masculine.hipSway)).toBeLessThan(0.1);
    expect(Math.abs(feminine.chestYaw)).toBeLessThan(0.04);
  });

  it("is periodic across a complete stride cycle", () => {
    const start = sampleNaturalMotion("neutral", 0.7);
    const end = sampleNaturalMotion("neutral", 0.7 + Math.PI * 2);
    Object.keys(start).forEach((key) => {
      expect(start[key as keyof typeof start]).toBeCloseTo(end[key as keyof typeof end], 10);
    });
  });

  it("adds alternating knee flex and foot lift during swing", () => {
    const leftSwing = sampleNaturalMotion("neutral", Math.PI / 2);
    const rightSwing = sampleNaturalMotion("neutral", Math.PI * 1.5);
    expect(leftSwing.leftKnee).toBeGreaterThan(0);
    expect(leftSwing.leftFootLift).toBeGreaterThan(0);
    expect(leftSwing.rightKnee).toBeCloseTo(0, 10);
    expect(rightSwing.rightKnee).toBeGreaterThan(0);
    expect(rightSwing.rightFootLift).toBeGreaterThan(0);
  });

  it("adds subtle counter-rotation, head stabilization, and alternating foot roll", () => {
    const left = sampleNaturalMotion("neutral", Math.PI / 2);
    const right = sampleNaturalMotion("neutral", Math.PI * 1.5);
    expect(left.hipYaw).toBeGreaterThan(0);
    expect(left.chestYaw).toBeLessThan(0);
    expect(left.headPitch).toBeLessThanOrEqual(0);
    expect(left.leftFootRoll).not.toBeCloseTo(right.leftFootRoll, 4);
    expect(Math.abs(left.shoulderLift)).toBeLessThan(0.02);
  });

  it("clamps extreme intensity to a safe range", () => {
    const pose = sampleNaturalMotion("masculine", 1, 99);
    expect(Math.abs(pose.leftLeg)).toBeLessThanOrEqual(0.585);
    expect(Math.abs(pose.hipSway)).toBeLessThanOrEqual(0.053);
  });
});
