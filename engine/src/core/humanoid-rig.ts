import * as THREE from "three";

export interface HumanoidRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
}

function limb(length: number, radius: number, color: number): THREE.Group {
  const pivot = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.05, length - radius * 2), 4, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
  );
  mesh.position.y = -length / 2;
  pivot.add(mesh);
  return pivot;
}

function createHand(skin: number): THREE.Group {
  const hand = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.76 });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), material);
  palm.scale.set(0.82, 1.15, 0.48);
  palm.position.y = -0.73;
  hand.add(palm);

  // Four individually visible fingers, with a shorter thumb angled outward.
  const fingerLengths = [0.13, 0.16, 0.15, 0.12];
  for (let i = 0; i < fingerLengths.length; i++) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, fingerLengths[i], 3, 6),
      material
    );
    finger.position.set(-0.06 + i * 0.04, -0.86 - (i === 1 ? 0.015 : 0), 0.015);
    hand.add(finger);
  }

  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.023, 0.085, 3, 6),
    material
  );
  thumb.position.set(-0.105, -0.79, 0.025);
  thumb.rotation.z = -0.72;
  hand.add(thumb);
  return hand;
}

/** Lightweight articulated placeholder rig. Replace geometry with Elsa's final model later. */
export function createHumanoidRig(): HumanoidRig {
  const root = new THREE.Group();
  const skin = 0xc99575;
  const outfit = 0x8b6b9e;
  const dark = 0x493b45;

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.29, 0.62, 5, 12),
    new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.68 })
  );
  torso.position.y = 1.05;
  root.add(torso);

  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 16, 12),
    new THREE.MeshStandardMaterial({ color: outfit })
  );
  pelvis.position.y = 0.62;
  pelvis.scale.set(1, 0.72, 0.82);
  root.add(pelvis);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: skin })
  );
  neck.position.y = 1.48;
  root.add(neck);

  const head = new THREE.Group();
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 24, 18),
    new THREE.MeshStandardMaterial({ color: skin, roughness: 0.78 })
  );
  skull.scale.set(0.88, 1.08, 0.92);
  skull.position.y = 0.12;
  head.add(skull);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: 0x68452f, roughness: 0.9 })
  );
  hair.position.y = 0.2;
  hair.scale.set(1.02, 1.15, 1.02);
  head.add(hair);

  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x4b3327, roughness: 0.35 });
  for (const x of [-0.105, 0.105]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), eyeMaterial);
    eye.position.set(x, 0.14, 0.25);
    head.add(eye);
  }
  head.position.y = 1.56;
  root.add(head);

  const leftArm = limb(0.67, 0.105, skin);
  leftArm.position.set(-0.37, 1.35, 0);
  const rightArm = limb(0.67, 0.105, skin);
  rightArm.position.set(0.37, 1.35, 0);
  const leftHand = createHand(skin);
  const rightHand = createHand(skin);
  leftHand.position.set(0, -0.67, 0);
  rightHand.position.set(0, -0.67, 0);
  leftArm.add(leftHand);
  rightArm.add(rightHand);
  root.add(leftArm, rightArm);

  const leftLeg = limb(0.72, 0.13, dark);
  leftLeg.position.set(-0.16, 0.62, 0);
  const rightLeg = limb(0.72, 0.13, dark);
  rightLeg.position.set(0.16, 0.62, 0);
  root.add(leftLeg, rightLeg);

  for (const [x, color] of [[-0.16, dark], [0.16, dark]] as const) {
    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.34),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
    );
    foot.position.set(x, 0.08, 0.09);
    root.add(foot);
  }

  return { root, leftArm, rightArm, leftHand, rightHand, leftLeg, rightLeg, head };
}
