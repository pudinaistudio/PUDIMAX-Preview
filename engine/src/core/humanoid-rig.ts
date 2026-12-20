import * as THREE from "three";

export interface HumanoidRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  head: THREE.Group;
}

function joint(radius: number, color: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
  );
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
  palm.position.y = -0.055;
  hand.add(palm);

  const fingerLengths = [0.13, 0.16, 0.15, 0.12];
  for (let i = 0; i < fingerLengths.length; i++) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, fingerLengths[i], 3, 6),
      material
    );
    finger.position.set(-0.06 + i * 0.04, -0.19 - (i === 1 ? 0.015 : 0), 0.015);
    hand.add(finger);
  }

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.085, 3, 6), material);
  thumb.position.set(-0.105, -0.12, 0.025);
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

  // Layered eyes and a small curved smile give the temporary rig readable expression.
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.32 });
  const irisMaterial = new THREE.MeshStandardMaterial({ color: 0x76513b, roughness: 0.28 });
  const pupilMaterial = new THREE.MeshStandardMaterial({ color: 0x211a19, roughness: 0.2 });
  const glintMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMaterial = new THREE.MeshStandardMaterial({ color: 0x68452f, roughness: 0.85 });
  for (const x of [-0.105, 0.105]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), eyeWhite);
    eye.scale.set(1, 1.12, 0.62);
    eye.name = x < 0 ? "EyeWhite_L" : "EyeWhite_R";
    eye.position.set(x, 0.14, 0.247);
    head.add(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 10), irisMaterial);
    iris.scale.z = 0.48;
    iris.position.set(x, 0.137, 0.278);
    head.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), pupilMaterial);
    pupil.scale.z = 0.45;
    pupil.position.set(x, 0.137, 0.29);
    head.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), glintMaterial);
    glint.position.set(x - 0.008, 0.15, 0.297);
    head.add(glint);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.055, 3, 6), browMaterial);
    brow.position.set(x, 0.215, 0.245);
    brow.rotation.z = x < 0 ? -0.12 : 0.12;
    head.add(brow);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb98269, roughness: 0.7 }));
  nose.scale.set(0.72, 0.8, 0.55);
  nose.position.set(0, 0.075, 0.274);
  head.add(nose);
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.055, 0.018, 0.265),
    new THREE.Vector3(-0.028, 0.002, 0.282),
    new THREE.Vector3(0, -0.003, 0.286),
    new THREE.Vector3(0.028, 0.002, 0.282),
    new THREE.Vector3(0.055, 0.018, 0.265)
  ]);
  const smile = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 12, 0.006, 5, false),
    new THREE.MeshStandardMaterial({ color: 0x75433f, roughness: 0.65 })
  );
  smile.name = "FacialSmile";
  head.add(smile);
  head.position.y = 1.56;
  root.add(head);

  const leftArm = limb(0.38, 0.105, skin);
  leftArm.position.set(-0.37, 1.35, 0);
  const rightArm = limb(0.38, 0.105, skin);
  rightArm.position.set(0.37, 1.35, 0);
  const leftForearm = limb(0.34, 0.09, skin);
  const rightForearm = limb(0.34, 0.09, skin);
  leftForearm.position.y = -0.38;
  rightForearm.position.y = -0.38;
  leftArm.add(joint(0.115, skin), joint(0.09, skin), leftForearm);
  rightArm.add(joint(0.115, skin), joint(0.09, skin), rightForearm);
  const leftHand = createHand(skin);
  const rightHand = createHand(skin);
  leftHand.position.y = -0.34;
  rightHand.position.y = -0.34;
  leftForearm.add(leftHand);
  rightForearm.add(rightHand);
  root.add(leftArm, rightArm);

  const leftLeg = limb(0.32, 0.13, dark);
  leftLeg.position.set(-0.16, 0.62, 0);
  const rightLeg = limb(0.39, 0.13, dark);
  rightLeg.position.set(0.16, 0.62, 0);
  const leftShin = limb(0.26, 0.105, dark);
  const rightShin = limb(0.38, 0.105, dark);
  leftShin.position.y = -0.32;
  rightShin.position.y = -0.32;
  const leftFoot = new THREE.Group();
  const rightFoot = new THREE.Group();
  for (const footGroup of [leftFoot, rightFoot]) {
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.13, 0.36),
      new THREE.MeshStandardMaterial({ color: dark, roughness: 0.78 })
    );
    shoe.position.set(0, 0.025, 0.09);
    footGroup.add(shoe);
  }
  leftFoot.position.y = -0.26;
  rightFoot.position.y = -0.26;
  leftShin.add(leftFoot);
  rightShin.add(rightFoot);
  leftLeg.add(joint(0.14, outfit), leftShin);
  rightLeg.add(joint(0.14, outfit), rightShin);
  leftShin.add(joint(0.085, dark));
  rightShin.add(joint(0.085, dark));
  root.add(leftLeg, rightLeg);

  return { root, leftArm, rightArm, leftForearm, rightForearm, leftHand, rightHand, leftLeg, rightLeg, leftShin, rightShin, leftFoot, rightFoot, head };
}
