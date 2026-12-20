export type MotionStyle = "feminine" | "masculine" | "neutral";

export interface NaturalMotionPose {
  leftArm: number;
  rightArm: number;
  leftElbow: number;
  rightElbow: number;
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
  hipYaw: number;
  chestYaw: number;
  headPitch: number;
  leftFootRoll: number;
  rightFootRoll: number;
  shoulderLift: number;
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
      leftArm: 0, rightArm: 0, leftElbow: 0, rightElbow: 0, leftHand: 0, rightHand: 0,
      leftLeg: 0, rightLeg: 0, leftKnee: 0, rightKnee: 0,
      leftFootLift: 0, rightFootLift: 0, hipSway: 0, torsoLean: 0,
      bodyBob: 0, headYaw: 0, hipYaw: 0, chestYaw: 0,
      headPitch: 0, leftFootRoll: 0, rightFootRoll: 0, shoulderLift: 0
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
    // Elbows soften the arm swing without locking into a fixed mechanical angle.
    leftElbow: (0.045 + Math.max(0, stride) * 0.16) * amount,
    rightElbow: (0.045 + Math.max(0, counterStride) * 0.16) * amount,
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
    headYaw: -stride * profile.head * amount,
    // Pelvis and chest counter-rotate slightly to soften the mechanical gait.
    hipYaw: doubleStep * 0.035 * amount,
    chestYaw: -doubleStep * 0.024 * amount,
    // Keep the head more level while the torso pitches; feet roll through toe-off.
    headPitch: -Math.abs(stride) * 0.012 * amount,
    leftFootRoll: Math.max(0, -stride) * 0.11 * amount - Math.max(0, stride) * 0.035 * amount,
    rightFootRoll: Math.max(0, -counterStride) * 0.11 * amount - Math.max(0, counterStride) * 0.035 * amount,
    shoulderLift: doubleStep * 0.018 * amount
  };
}
