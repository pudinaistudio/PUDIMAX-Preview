export type MotionStyle = "feminine" | "masculine" | "neutral";

export interface NaturalMotionPose {
  leftArm: number;
  rightArm: number;
  leftHand: number;
  rightHand: number;
  leftLeg: number;
  rightLeg: number;
  leftKnee: number;
  rightKnee: number;
  leftFootLift: number;
  rightFootLift: number;
  hipSway: number;
  torsoLean: number;
  bodyBob: number;
  headYaw: number;
}

/**
 * Produces a restrained, continuous procedural walk pose.
 * Styles are artistic motion presets, not biological rules; callers may
 * choose any style for any character and can scale the result with intensity.
 */
export function sampleNaturalMotion(
  style: MotionStyle,
  phase: number,
  intensity = 1
): NaturalMotionPose {
  const amount = Math.max(0, Math.min(1.5, Number.isFinite(intensity) ? intensity : 0));
  const profile = {
    feminine: { arm: 0.29, leg: 0.34, sway: 0.075, lean: 0.018, bob: 0.022, head: 0.022, wrist: 0.13 },
    masculine: { arm: 0.36, leg: 0.39, sway: 0.035, lean: 0.012, bob: 0.028, head: 0.016, wrist: 0.09 },
    neutral: { arm: 0.33, leg: 0.36, sway: 0.05, lean: 0.015, bob: 0.025, head: 0.019, wrist: 0.11 }
  }[style];
  if (amount === 0) {
    return {
      leftArm: 0, rightArm: 0, leftHand: 0, rightHand: 0,
      leftLeg: 0, rightLeg: 0, leftKnee: 0, rightKnee: 0,
      leftFootLift: 0, rightFootLift: 0, hipSway: 0, torsoLean: 0,
      bodyBob: 0, headYaw: 0
    };
  }
  const cycle = Number.isFinite(phase) ? phase : 0;
  const stride = Math.sin(cycle);
  const counterStride = Math.sin(cycle + Math.PI);
  const doubleStep = Math.sin(cycle * 2);
  const settle = Math.cos(cycle * 2);

  return {
    leftArm: stride * profile.arm * amount,
    rightArm: counterStride * profile.arm * amount,
    leftHand: -stride * profile.wrist * amount,
    rightHand: stride * profile.wrist * amount,
    leftLeg: counterStride * profile.leg * amount,
    rightLeg: stride * profile.leg * amount,
    // Bend the swing knee and lift the foot only during the forward swing.
    leftKnee: Math.max(0, stride) ** 1.5 * 0.42 * amount,
    rightKnee: Math.max(0, counterStride) ** 1.5 * 0.42 * amount,
    leftFootLift: Math.max(0, stride) ** 1.7 * 0.16 * amount,
    rightFootLift: Math.max(0, counterStride) ** 1.7 * 0.16 * amount,
    hipSway: doubleStep * profile.sway * amount,
    torsoLean: stride * profile.lean * amount,
    bodyBob: (0.5 - 0.5 * settle) * profile.bob * amount,
    headYaw: -stride * profile.head * amount
  };
}
