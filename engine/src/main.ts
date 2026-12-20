import * as THREE from "three";
import { createStarterProject } from "./core/engine";
import { addEntity } from "./core/scene";
import { addAssetInstance, BUILTIN_ASSETS, createLivingRoomSet, getAssetDefinition } from "./core/asset-library";
import { addCharacterProfile, createCharacterProfile } from "./core/character-library";
import { addKeyframe, sampleVector3AtFrame } from "./core/timeline";
import { resolveKinematicPosition, type Aabb } from "./core/physics";
import { createHumanoidRig } from "./core/humanoid-rig";
import { sampleNaturalMotion } from "./core/natural-motion";
import { sampleTravelMotion } from "./core/travel-motion";
import { HumanoidMotionRetargeter } from "./core/humanoid-retarget";
import { loadCharacterModel } from "./core/gltf-character";
import { loadProject, parseProject, saveProject, serializeProject } from "./core/project";
import type { AnimationProject, Vector3 } from "./core/types";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Elemen aplikasi tidak ditemukan.");

let project: AnimationProject = createStarterProject();
let frame = 0;
let selectedEntityId = project.scene.entities[0]?.id ?? "";
let playing = false;
let lastTick = 0;
let animationRequest = 0;

app.innerHTML = `
  <header><div><p class="eyebrow">PUDIMAX / ENGINE LAB</p><h1>Animation Engine</h1><p class="muted">Fondasi prototipe — Fase 1</p></div><span class="status">CORE ACTIVE</span></header>
  <main>
    <section class="preview panel"><div class="section-head"><h2>Viewport 3D</h2><span class="muted">Three.js preview</span></div><div id="viewport"></div></section>
    <section class="panel controls">
      <div class="section-head"><h2>Project</h2><span id="project-id" class="muted"></span></div>
      <p id="project-name"></p><p id="character-info" class="muted"></p>
      <div class="actions"><button id="new-keyframe">Tambah keyframe posisi</button><button id="save">Simpan proyek</button><button id="load" class="secondary">Muat proyek</button><button id="export-project" class="secondary">Ekspor JSON</button><button id="import-project" class="secondary">Impor JSON</button><input id="project-file" type="file" accept="application/json,.json" hidden /></div>
      <p id="feedback" class="feedback" aria-live="polite">Proyek contoh siap.</p>
    </section>
    <section class="panel">
      <div class="section-head"><h2>Pembuat Karakter</h2><span class="muted">Profil karakter baru</span></div>
      <form id="character-form" class="character-form">
        <label>Nama karakter<input name="displayName" required maxlength="60" placeholder="Contoh: Mira" /></label>
        <label>Usia fiksi<input name="age" type="number" min="0" max="150" step="1" value="18" required /></label>
        <label>Rambut<input name="hair" required placeholder="Contoh: rambut perak bergelombang" /></label>
        <label>Mata<input name="eyes" required placeholder="Contoh: hijau" /></label>
        <label>Gaya karakter<input name="style" required placeholder="Contoh: stylized-3d" /></label>
        <label>Gaya visual<input name="visualStyle" required placeholder="Contoh: 3D anime sinematik" /></label>
        <label>Profil gerak<select name="motionStyle"><option value="neutral">Netral / fleksibel</option><option value="feminine">Feminin / lembut</option><option value="masculine">Maskulin / mantap</option></select></label>
        <button type="submit">Buat karakter dan tambahkan ke scene</button>
      </form>
      <form id="character-model-form" class="asset-form">
        <label>Model karakter 3D (.GLB / .GLTF)<input id="character-model-file" type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" required /></label>
        <button type="submit">Pasang model 3D ke karakter terpilih</button>
        <p id="character-model-status" class="muted" aria-live="polite">Model 3D berkualitas tinggi dapat dipasang di sini. Format GLB mandiri paling disarankan.</p>
      </form>
      <div class="section-head library-heading"><h2>Karakter dalam proyek</h2><span id="character-count" class="muted"></span></div>
      <div id="character-library" class="character-library"></div>
    </section>
    <section class="panel">
      <div class="section-head"><h2>Perpustakaan Objek & Lingkungan</h2><span class="muted">Aset prosedural awal</span></div>
      <form id="asset-form" class="asset-form">
        <label>Kategori<select id="asset-category" name="category"><option value="all">Semua kategori</option><option value="architecture">Bangunan</option><option value="furniture">Furnitur</option><option value="household">Perlengkapan rumah</option><option value="decoration">Dekorasi</option><option value="nature">Alam</option><option value="vehicle">Kendaraan</option><option value="lighting">Pencahayaan</option><option value="environment">Lingkungan</option></select></label>
        <label>Objek<select id="asset-choice" name="assetId"></select></label>
        <label>Nama objek (opsional)<input id="asset-name" maxlength="60" placeholder="Contoh: Sofa ruang keluarga" /></label>
        <button type="submit">Tambahkan objek ke scene</button>
        <button id="add-room-set" type="button" class="secondary">Buat set ruang keluarga</button>
      </form>
      <div class="section-head library-heading"><h2>Objek dalam scene</h2><span id="object-count" class="muted"></span></div>
      <div id="scene-object-list" class="scene-object-list"></div>
      <form id="object-editor" class="object-editor">
        <h3>Properti objek terpilih</h3>
        <label>Nama<input name="name" maxlength="60" required /></label>
        <label>Warna<input name="color" type="color" value="#71869a" /></label>
        <label>Kekasaran <span>0–1</span><input name="roughness" type="number" min="0" max="1" step="0.05" /></label>
        <label>Metallic <span>0–1</span><input name="metalness" type="number" min="0" max="1" step="0.05" /></label>
        <label>Opacity <span>0–1</span><input name="opacity" type="number" min="0" max="1" step="0.05" /></label>
        <div class="transform-fields"><strong>Posisi (X / Y / Z)</strong><input name="px" type="number" step="0.1" /><input name="py" type="number" step="0.1" /><input name="pz" type="number" step="0.1" /></div>
        <div class="transform-fields"><strong>Skala (X / Y / Z)</strong><input name="sx" type="number" min="0.01" step="0.1" /><input name="sy" type="number" min="0.01" step="0.1" /><input name="sz" type="number" min="0.01" step="0.1" /></div>
        <button type="submit">Terapkan properti objek</button>
      </form>
    </section>
    <section class="panel">
      <div class="section-head"><h2>Timeline</h2><span id="timeline-info" class="muted"></span></div>
      <div class="playback">
        <div class="actions"><button id="play">Putar</button><button id="pause" class="secondary">Jeda</button><button id="stop" class="secondary">Berhenti</button></div>
        <strong id="frame-label">Frame 0 / 240</strong>
      </div>
      <input id="frame-scrubber" class="scrubber" type="range" min="0" max="240" value="0" step="1" aria-label="Posisi frame timeline" />
      <div id="keyframes" class="keyframes"></div>
      <div class="video-export">
        <div><strong>Uji ekspor video</strong><p class="muted">Merekam viewport 3D dan gerakan timeline menjadi WebM. Durasi mengikuti panjang timeline.</p></div>
        <button id="prepare-video-test" class="secondary">Siapkan scene uji otomatis</button>
        <button id="export-video">Rekam video WebM</button>
        <p id="video-status" class="muted" aria-live="polite">Belum ada video yang direkam. Audio dan lip sync belum termasuk dalam uji tahap ini.</p>
      </div>
    </section>
  </main>
  <footer>Physics awal: gravitasi lantai dan tabrakan AABB karakter terhadap objek statis. Rig humanoid prosedural sementara dengan kepala, badan, sendi bahu/siku/pinggul/lutut, tangan berjari, telapak kaki yang terhubung ke tungkai, dan ayunan langkah dasar. Model final Elsa, facial rig, lip sync, dan simulasi benda kompleks belum diimplementasikan.</footer>
`;

const viewport = document.querySelector<HTMLDivElement>("#viewport")!;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#101827");
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(3, 2.2, 5);
camera.lookAt(0, 1, 0);
// Android-first quality profile: reduce GPU fill-rate and shadow cost on phones,
 // while preserving the higher-quality desktop preview.
const isCompactDevice = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
const renderer = new THREE.WebGLRenderer({ antialias: !isCompactDevice, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.25 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isCompactDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
viewport.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xfff1dc, 0x46536a, 1.65));
const keyLight = new THREE.DirectionalLight(0xffe2bd, 2.4);
keyLight.position.set(3, 6, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(isCompactDevice ? 512 : 1024, isCompactDevice ? 512 : 1024);
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 18;
keyLight.shadow.bias = -0.00015;
keyLight.shadow.normalBias = 0.025;
keyLight.shadow.radius = 4;
scene.add(keyLight);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: 0x263449, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.03;
floor.receiveShadow = true;
scene.add(floor);
const humanoidRig = createHumanoidRig();
const placeholder = humanoidRig.root;
placeholder.traverse((node) => {
  if (node instanceof THREE.Mesh) {
    node.castShadow = true;
    node.receiveShadow = true;
  }
});
let activeCharacterVisual: THREE.Object3D = placeholder;
let characterMixer: THREE.AnimationMixer | null = null;
let characterAction: THREE.AnimationAction | null = null;
let characterMotionRetargeter: HumanoidMotionRetargeter | null = null;
let activeMotionPose = sampleNaturalMotion("neutral", 0, 0);
const animationClock = new THREE.Clock();
scene.add(placeholder);
const objectNodes = new Map<string, THREE.Group>();

function createAssetGeometry(assetId: string): THREE.BufferGeometry | null {
  const asset = getAssetDefinition(assetId);
  if (!asset) return null;
  switch (asset.geometry) {
    case "box": return new THREE.BoxGeometry(asset.size.x, asset.size.y, asset.size.z);
    case "sphere": return new THREE.SphereGeometry(0.5, 20, 14);
    case "cylinder": return new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
    case "cone": return new THREE.ConeGeometry(0.5, 1, 18);
    case "plane": return new THREE.PlaneGeometry(asset.size.x, asset.size.z);
  }
}

function syncSceneObjects() {
  objectNodes.forEach((node) => {
    scene.remove(node);
    node.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const material = child.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material.dispose();
      }
    });
  });
  objectNodes.clear();

  project.scene.entities.filter((entity) => entity.kind === "object" && entity.assetId).forEach((entity) => {
    const asset = getAssetDefinition(entity.assetId!);
    const geometry = createAssetGeometry(entity.assetId!);
    if (!asset || !geometry) return;
    const group = new THREE.Group();
    group.name = entity.name;
    const material = new THREE.MeshStandardMaterial({
      color: entity.materialOverride?.color ?? asset.color,
      roughness: entity.materialOverride?.roughness ?? (asset.material === "metal" ? 0.38 : asset.material === "glass" ? 0.18 : 0.78),
      metalness: entity.materialOverride?.metalness ?? (asset.material === "metal" ? 0.62 : 0.02),
      transparent: (entity.materialOverride?.opacity ?? (asset.material === "glass" ? 0.55 : 1)) < 1,
      opacity: entity.materialOverride?.opacity ?? (asset.material === "glass" ? 0.55 : 1)
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (asset.geometry === "plane") mesh.rotation.x = -Math.PI / 2;
    if (asset.geometry === "sphere" || asset.geometry === "cylinder" || asset.geometry === "cone") {
      mesh.scale.set(asset.size.x, asset.size.y, asset.size.z);
    }
    group.add(mesh);
    group.position.set(entity.position.x, entity.position.y, entity.position.z);
    group.rotation.set(entity.rotation.x, entity.rotation.y, entity.rotation.z);
    group.scale.set(entity.scale.x, entity.scale.y, entity.scale.z);
    scene.add(group);
    objectNodes.set(entity.id, group);
  });
}

function resize() {
  const width = Math.max(viewport.clientWidth, 1);
  const height = Math.max(viewport.clientHeight, 240);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
window.addEventListener("resize", resize);
resize();
let lastRenderAt = 0;
const mobileFrameInterval = 1000 / 30;
renderer.setAnimationLoop((timestamp) => {
  // Do not spend battery rendering a hidden tab; cap compact devices at 30 FPS.
  if (document.visibilityState === "hidden") return;
  if (isCompactDevice && timestamp - lastRenderAt < mobileFrameInterval) return;
  lastRenderAt = timestamp;
  const delta = Math.min(animationClock.getDelta(), 0.05);
  characterMixer?.update(delta);
  characterMotionRetargeter?.apply(activeMotionPose);
  renderer.render(scene, camera);
});

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const scrubber = $("#frame-scrubber") as HTMLInputElement;

function getStaticColliders(): Aabb[] {
  return project.scene.entities.flatMap((entity) => {
    if (entity.kind !== "object" || !entity.assetId || entity.assetId === "room-floor") return [];
    const asset = getAssetDefinition(entity.assetId);
    if (!asset) return [];
    let size = { x: asset.size.x * entity.scale.x, y: asset.size.y * entity.scale.y, z: asset.size.z * entity.scale.z };
    if (Math.abs(Math.sin(entity.rotation.y)) > 0.7) size = { ...size, x: size.z, z: size.x };
    return [{
      min: { x: entity.position.x - size.x / 2, y: entity.position.y - size.y / 2, z: entity.position.z - size.z / 2 },
      max: { x: entity.position.x + size.x / 2, y: entity.position.y + size.y / 2, z: entity.position.z + size.z / 2 }
    }];
  });
}
const CHARACTER_HALF_EXTENTS = { x: 0.35, y: 1.0, z: 0.35 };
function applyFrame(nextFrame: number) {
  frame = Math.max(0, Math.min(project.timeline.durationFrames, nextFrame));
  const entity = project.scene.entities.find((item) => item.id === selectedEntityId) ?? project.scene.entities[0];
  if (entity) {
    const position = sampleVector3AtFrame(project.timeline, entity.id, "position", frame) ?? entity.position;
    const rotation = sampleVector3AtFrame(project.timeline, entity.id, "rotation", frame) ?? entity.rotation;
    const scale = sampleVector3AtFrame(project.timeline, entity.id, "scale", frame) ?? entity.scale;
    const target = entity.kind === "character" ? activeCharacterVisual : objectNodes.get(entity.id) ?? placeholder;
    // Character transforms are measured from the feet; collision uses the body center.
    const safeCenter = entity.kind === "character"
      ? resolveKinematicPosition(
          { ...entity.position, y: entity.position.y + CHARACTER_HALF_EXTENTS.y },
          { ...position, y: position.y + CHARACTER_HALF_EXTENTS.y },
          CHARACTER_HALF_EXTENTS,
          getStaticColliders(),
          CHARACTER_HALF_EXTENTS.y
        )
      : position;
    const safePosition = entity.kind === "character"
      ? { ...safeCenter, y: safeCenter.y - CHARACTER_HALF_EXTENTS.y }
      : position;
    target.position.set(safePosition.x, safePosition.y, safePosition.z);
    target.rotation.set(rotation.x, rotation.y, rotation.z);
    target.scale.set(scale.x, scale.y, scale.z);
    if (entity.kind === "character") {
      const travel = sampleTravelMotion(project.timeline, entity.id, frame);
      const profile = project.characterProfiles.find((item) => item.id === entity.characterId);
      const motion = sampleNaturalMotion(
        profile?.motionStyle ?? "neutral",
        travel.phase,
        travel.intensity
      );
      activeMotionPose = motion;
      if (target === placeholder) {
        humanoidRig.leftArm.rotation.z = motion.leftArm;
        humanoidRig.rightArm.rotation.z = motion.rightArm;
        humanoidRig.leftForearm.rotation.z = -motion.leftElbow;
        humanoidRig.rightForearm.rotation.z = -motion.rightElbow;
        humanoidRig.leftHand.rotation.z = motion.leftHand;
        humanoidRig.rightHand.rotation.z = motion.rightHand;
        humanoidRig.leftLeg.rotation.z = motion.leftLeg;
        humanoidRig.rightLeg.rotation.z = motion.rightLeg;
        humanoidRig.leftShin.rotation.z = -motion.leftKnee;
        humanoidRig.rightShin.rotation.z = -motion.rightKnee;
        humanoidRig.leftFoot.rotation.z = motion.leftFootLift + motion.leftFootRoll;
        humanoidRig.rightFoot.rotation.z = motion.rightFootLift + motion.rightFootRoll;
        humanoidRig.head.rotation.y = motion.headYaw;
        humanoidRig.head.rotation.x = motion.headPitch;
        humanoidRig.leftArm.rotation.x = motion.shoulderLift;
        humanoidRig.rightArm.rotation.x = -motion.shoulderLift;
        target.rotation.z += motion.torsoLean + motion.chestYaw;
      }
      target.position.y += motion.bodyBob;
      target.rotation.y += motion.hipSway + motion.hipYaw;
    }
  }
  scrubber.value = String(Math.round(frame));
  $("#frame-label").textContent = `Frame ${Math.floor(frame)} / ${project.timeline.durationFrames}`;
}

function refresh() {
  $("#project-id").textContent = project.id.slice(0, 8);
  $("#project-name").textContent = project.name;
  const activeEntity = project.scene.entities.find((entity) => entity.id === selectedEntityId);
  const profile = project.characterProfiles.find((item) => item.id === activeEntity?.characterId) ?? project.characterProfiles[0];
  $("#character-info").textContent = profile ? `${profile.displayName} · ${profile.age} tahun · ${profile.style} · profil ${profile.rig.status}` : "Belum ada profil karakter";
  $("#timeline-info").textContent = `${project.timeline.fps} FPS · ${project.timeline.durationFrames} frame · ${project.timeline.keyframes.length} keyframe`;
  $("#character-count").textContent = project.characterProfiles.length + " karakter";
  syncSceneObjects();
  const objectList = $("#scene-object-list");
  objectList.replaceChildren();
  const sceneObjects = project.scene.entities.filter((entity) => entity.kind === "object");
  $("#object-count").textContent = sceneObjects.length + " objek";
  sceneObjects.forEach((entity) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = entity.id === selectedEntityId ? "character-chip active" : "character-chip secondary";
    button.textContent = entity.name + (entity.assetCategory ? " · " + entity.assetCategory : "");
    button.addEventListener("click", () => {
      selectedEntityId = entity.id;
      stopPlayback();
      refresh();
    });
    objectList.appendChild(button);
  });
  const editor = $("#object-editor") as HTMLFormElement;
  const selectedObject = project.scene.entities.find((entity) => entity.id === selectedEntityId && entity.kind === "object");
  editor.querySelectorAll<HTMLInputElement>("input").forEach((input) => { input.disabled = !selectedObject; });
  if (selectedObject) {
    (editor.elements.namedItem("name") as HTMLInputElement).value = selectedObject.name;
    (editor.elements.namedItem("color") as HTMLInputElement).value = selectedObject.materialOverride?.color ?? getAssetDefinition(selectedObject.assetId ?? "")?.color ?? "#71869a";
    (editor.elements.namedItem("roughness") as HTMLInputElement).value = String(selectedObject.materialOverride?.roughness ?? 0.78);
    (editor.elements.namedItem("metalness") as HTMLInputElement).value = String(selectedObject.materialOverride?.metalness ?? 0.02);
    (editor.elements.namedItem("opacity") as HTMLInputElement).value = String(selectedObject.materialOverride?.opacity ?? 1);
    (editor.elements.namedItem("px") as HTMLInputElement).value = String(selectedObject.position.x);
    (editor.elements.namedItem("py") as HTMLInputElement).value = String(selectedObject.position.y);
    (editor.elements.namedItem("pz") as HTMLInputElement).value = String(selectedObject.position.z);
    (editor.elements.namedItem("sx") as HTMLInputElement).value = String(selectedObject.scale.x);
    (editor.elements.namedItem("sy") as HTMLInputElement).value = String(selectedObject.scale.y);
    (editor.elements.namedItem("sz") as HTMLInputElement).value = String(selectedObject.scale.z);
  }
  const library = $("#character-library");
  library.replaceChildren();
  project.characterProfiles.forEach((item) => {
    const entity = project.scene.entities.find((entry) => entry.characterId === item.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = entity?.id === selectedEntityId ? "character-chip active" : "character-chip secondary";
    button.textContent = item.displayName + " · " + item.style;
    button.disabled = !entity;
    button.addEventListener("click", () => {
      if (!entity) return;
      selectedEntityId = entity.id;
      stopPlayback();
      refresh();
    });
    library.appendChild(button);
  });
  scrubber.max = String(project.timeline.durationFrames);
  $("#keyframes").innerHTML = project.timeline.keyframes.length
    ? project.timeline.keyframes.map((item) => `<span class="keyframe">F${item.frame} · ${item.property}</span>`).join("")
    : '<span class="muted">Belum ada keyframe.</span>';
  applyFrame(frame);
}
const categorySelect = $("#asset-category") as HTMLSelectElement;
const assetSelect = $("#asset-choice") as HTMLSelectElement;
function populateAssetChoices(category: string) {
  assetSelect.replaceChildren();
  const choices = BUILTIN_ASSETS.filter((asset) => category === "all" || asset.category === category);
  choices.forEach((asset) => {
    const option = document.createElement("option");
    option.value = asset.id;
    option.textContent = asset.name + " — " + asset.description;
    assetSelect.appendChild(option);
  });
}
categorySelect.addEventListener("change", () => populateAssetChoices(categorySelect.value));
populateAssetChoices("all");
$("#object-editor").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const data = new FormData(form);
  const index = project.scene.entities.findIndex((entity) => entity.id === selectedEntityId && entity.kind === "object");
  if (index < 0) { $("#feedback").textContent = "Pilih objek dari daftar terlebih dahulu."; return; }
  const number = (key: string, fallback: number) => {
    const value = Number(data.get(key));
    return Number.isFinite(value) ? value : fallback;
  };
  const color = String(data.get("color") ?? "#71869a");
  const roughness = number("roughness", 0.78), metalness = number("metalness", 0.02), opacity = number("opacity", 1);
  if ([roughness, metalness, opacity].some((value) => value < 0 || value > 1)) { $("#feedback").textContent = "Nilai material harus berada di antara 0 dan 1."; return; }
  const entities = project.scene.entities.map((entity) => entity.id !== selectedEntityId ? entity : {
    ...entity, name: String(data.get("name") ?? entity.name).trim() || entity.name,
    position: { x: number("px", entity.position.x), y: number("py", entity.position.y), z: number("pz", entity.position.z) },
    scale: { x: Math.max(0.01, number("sx", entity.scale.x)), y: Math.max(0.01, number("sy", entity.scale.y)), z: Math.max(0.01, number("sz", entity.scale.z)) },
    materialOverride: { color, roughness, metalness, opacity }
  });
  project = { ...project, scene: { ...project.scene, updatedAt: new Date().toISOString(), entities } };
  refresh();
  $("#feedback").textContent = "Properti, material, dan transform objek berhasil diterapkan. Simpan atau ekspor proyek untuk mempertahankannya.";
});
$("#add-room-set").addEventListener("click", () => {
  try {
    project = { ...project, scene: createLivingRoomSet(project.scene) };
    const newestObject = [...project.scene.entities].reverse().find((entity) => entity.kind === "object");
    if (newestObject) selectedEntityId = newestObject.id;
    refresh();
    $("#feedback").textContent = "Set ruang keluarga dibuat: lantai, tiga dinding, pintu, jendela, sofa, meja, lampu, tanaman, dan karpet.";
  } catch (error) {
    $("#feedback").textContent = error instanceof Error ? error.message : "Set ruangan gagal dibuat.";
  }
});
$("#asset-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const asset = getAssetDefinition(assetSelect.value);
  if (!asset) return;
  try {
    const name = ($("#asset-name") as HTMLInputElement).value.trim() || asset.name;
    project = { ...project, scene: addAssetInstance(project.scene, asset, name) };
    selectedEntityId = project.scene.entities[project.scene.entities.length - 1]!.id;
    ($("#asset-name") as HTMLInputElement).value = "";
    refresh();
    $("#feedback").textContent = name + " ditambahkan ke scene. Pilih objeknya untuk mengatur transform melalui timeline.";
  } catch (error) {
    $("#feedback").textContent = error instanceof Error ? error.message : "Objek gagal ditambahkan.";
  }
});

refresh();

const characterModelForm = $("#character-model-form") as HTMLFormElement;
characterModelForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#character-model-file") as HTMLInputElement;
  const file = input.files?.[0];
  const status = $("#character-model-status");
  if (!file) {
    status.textContent = "Pilih file GLB atau GLTF terlebih dahulu.";
    return;
  }
  const selectedCharacter = project.scene.entities.find((entity) => entity.id === selectedEntityId && entity.kind === "character")
    ?? project.scene.entities.find((entity) => entity.kind === "character" && entity.characterId === "elsa")
    ?? project.scene.entities.find((entity) => entity.kind === "character");
  if (!selectedCharacter) {
    status.textContent = "Belum ada karakter di scene. Tambahkan karakter terlebih dahulu.";
    return;
  }
  const submit = characterModelForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  submit.disabled = true;
  status.textContent = "Memuat model, memeriksa mesh, skeleton, ukuran, dan material…";
  try {
    const imported = await loadCharacterModel(file);
    if (activeCharacterVisual !== placeholder) scene.remove(activeCharacterVisual);
    activeCharacterVisual = imported.root;
    characterMotionRetargeter = imported.hasSkinnedMesh ? new HumanoidMotionRetargeter(imported.root) : null;
    scene.add(activeCharacterVisual);
    characterMixer = imported.animations.length ? new THREE.AnimationMixer(imported.root) : null;
    characterAction = characterMixer && imported.animations[0]
      ? characterMixer.clipAction(imported.animations[0])
      : null;
    selectedEntityId = selectedCharacter.id;
    stopPlayback();
    applyFrame(frame);
    const rigText = imported.hasSkinnedMesh
      ? `skeleton/skin terdeteksi · ${characterMotionRetargeter?.mappedBoneCount ?? 0} tulang humanoid dikenali`
      : "mesh statis (belum ada skeleton)";
    const motionText = imported.animations.length ? imported.animations.length + " klip animasi" : "belum ada klip animasi";
    status.textContent = "Model terpasang: " + imported.meshCount + " mesh, tinggi dinormalisasi " + imported.height + " m, " + rigText + ", " + motionText + ".";
    $("#feedback").textContent = "Model 3D berhasil dipasang pada karakter terpilih. Gerakan bawaan model akan mengikuti tombol Putar jika tersedia.";
    input.value = "";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Model gagal dimuat. Coba file GLB mandiri.";
  } finally {
    submit.disabled = false;
  }
});

const characterForm = $("#character-form") as HTMLFormElement;
characterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(characterForm);
  try {
    const profile = createCharacterProfile({
      displayName: String(data.get("displayName") ?? ""),
      age: Number(data.get("age")),
      hair: String(data.get("hair") ?? ""),
      eyes: String(data.get("eyes") ?? ""),
      style: String(data.get("style") ?? ""),
      visualStyle: String(data.get("visualStyle") ?? ""),
      motionStyle: String(data.get("motionStyle") ?? "neutral") as "feminine" | "masculine" | "neutral"
    });
    project = addCharacterProfile(project, profile);
    project = { ...project, scene: addEntity(project.scene, { name: profile.displayName, kind: "character", characterId: profile.id }) };
    selectedEntityId = project.scene.entities[project.scene.entities.length - 1]!.id;
    characterForm.reset();
    (characterForm.elements.namedItem("age") as HTMLInputElement).value = "18";
    stopPlayback();
    refresh();
    $("#feedback").textContent = "Karakter baru berhasil dibuat dan ditambahkan ke scene. Simpan atau ekspor proyek untuk menyimpan perubahan.";
  } catch (error) {
    $("#feedback").textContent = error instanceof Error ? error.message : "Karakter gagal dibuat.";
  }
});

function stopPlayback(reset = false) {
  playing = false;
  characterAction?.stop();
  cancelAnimationFrame(animationRequest);
  if (reset) applyFrame(0);
}
function tick(timestamp: number) {
  if (!playing) return;
  if (!lastTick) lastTick = timestamp;
  const elapsed = timestamp - lastTick;
  lastTick = timestamp;
  const nextFrame = frame + elapsed * project.timeline.fps / 1000;
  if (nextFrame >= project.timeline.durationFrames) {
    applyFrame(project.timeline.durationFrames);
    stopPlayback();
    $("#feedback").textContent = "Playback selesai.";
    return;
  }
  applyFrame(nextFrame);
  animationRequest = requestAnimationFrame(tick);
}

$("#play").addEventListener("click", () => {
  if (playing) return;
  if (frame >= project.timeline.durationFrames) applyFrame(0);
  playing = true;
  characterAction?.reset().play();
  lastTick = 0;
  $("#feedback").textContent = "Timeline sedang diputar.";
  animationRequest = requestAnimationFrame(tick);
});
$("#pause").addEventListener("click", () => {
  stopPlayback();
  $("#feedback").textContent = "Playback dijeda.";
});
$("#stop").addEventListener("click", () => {
  stopPlayback(true);
  $("#feedback").textContent = "Playback dihentikan dan kembali ke frame awal.";
});

let videoRecording = false;
let videoFrameRequest = 0;
$("#prepare-video-test").addEventListener("click", () => {
  if (videoRecording) return;
  try {
    let scene = project.scene;
    if (!scene.entities.some((entity) => entity.assetId === "room-floor")) {
      scene = createLivingRoomSet(scene);
    }
    let physicsScene = scene;
    const elsa = physicsScene.entities.find((entity) => entity.kind === "character" && entity.characterId === "elsa")
      ?? physicsScene.entities.find((entity) => entity.kind === "character");
    if (!elsa) throw new Error("Karakter Elsa tidak ditemukan di scene.");
    // Begin outside the table and walk toward it; the collider must stop pass-through.
    physicsScene = { ...physicsScene, entities: physicsScene.entities.map((entity) => entity.id === elsa.id
      ? { ...entity, position: { x: -1.35, y: 0, z: 0 } } : entity) };
    const groundedElsa = physicsScene.entities.find((entity) => entity.id === elsa.id)!;
    const endFrame = project.timeline.durationFrames;
    let timeline = project.timeline;
    timeline = addKeyframe(timeline, { entityId: groundedElsa.id, frame: 0, property: "position", value: { ...groundedElsa.position } });
    timeline = addKeyframe(timeline, { entityId: groundedElsa.id, frame: endFrame, property: "position", value: { x: 1.35, y: 0, z: 0 } });
    project = { ...project, scene: physicsScene, timeline };
    selectedEntityId = elsa.id;
    stopPlayback();
    frame = 0;
    refresh();
    $("#video-status").textContent = "Scene uji siap: Elsa berjalan menuju meja. Tabrakan dan gravitasi lantai aktif. Tekan Rekam video WebM.";
    $("#feedback").textContent = "Scene uji disiapkan otomatis. Rig humanoid sementara aktif; model visual Elsa final belum dipasang.";
  } catch (error) {
    $("#video-status").textContent = error instanceof Error ? error.message : "Scene uji gagal disiapkan.";
  }
});
$("#export-video").addEventListener("click", () => {
  const canvas = renderer.domElement;
  const exportButton = $("#export-video") as HTMLButtonElement;
  const status = $("#video-status");
  if (videoRecording) return;
  if (!("captureStream" in canvas) || typeof MediaRecorder === "undefined") {
    status.textContent = "Browser ini belum mendukung perekaman canvas. Coba Chrome versi terbaru.";
    return;
  }

  const canvasWithCapture = canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream };
  const stream = canvasWithCapture.captureStream(Math.min(project.timeline.fps, 30));
  const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) {
    stream.getTracks().forEach((track) => track.stop());
    status.textContent = "Browser tidak menyediakan codec WebM yang didukung. Belum ada file yang dibuat.";
    return;
  }

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    status.textContent = error instanceof Error ? error.message : "Perekam video tidak dapat dimulai.";
    return;
  }

  const chunks: BlobPart[] = [];
  recorder.addEventListener("dataavailable", (event: BlobEvent) => {
    if (event.data.size > 0) chunks.push(event.data);
  });
  recorder.addEventListener("error", () => {
    videoRecording = false;
    stream.getTracks().forEach((track) => track.stop());
    cancelAnimationFrame(videoFrameRequest);
    exportButton.disabled = false;
    status.textContent = "Perekaman gagal. Coba durasi atau kualitas scene yang lebih ringan.";
  });
  recorder.addEventListener("stop", () => {
    videoRecording = false;
    stream.getTracks().forEach((track) => track.stop());
    cancelAnimationFrame(videoFrameRequest);
    exportButton.disabled = false;
    if (chunks.length === 0) {
      status.textContent = "Perekaman berhenti tanpa data video.";
      return;
    }
    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (project.name || "pudimax-test").replace(/[^a-z0-9-_]/gi, "-") + ".webm";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    status.textContent = "Video WebM selesai dibuat (" + (blob.size / 1024 / 1024).toFixed(2) + " MB). Periksa folder Download. Audio, model Elsa final, dan lip sync belum termasuk.";
    applyFrame(0);
  });

  stopPlayback();
  applyFrame(0);
  videoRecording = true;
  exportButton.disabled = true;
  status.textContent = "Merekam viewport 3D… Jangan pindah tab atau mengunci layar sampai selesai.";
  const startTime = performance.now();
  const durationMs = (project.timeline.durationFrames / project.timeline.fps) * 1000;
  recorder.start(500);
  const recordTick = (now: number) => {
    if (!videoRecording) return;
    const elapsed = Math.max(0, now - startTime);
    const nextFrame = Math.min(project.timeline.durationFrames, elapsed * project.timeline.fps / 1000);
    applyFrame(nextFrame);
    if (elapsed >= durationMs) {
      recorder.stop();
      return;
    }
    videoFrameRequest = requestAnimationFrame(recordTick);
  };
  videoFrameRequest = requestAnimationFrame(recordTick);
});
scrubber.addEventListener("input", () => {
  stopPlayback();
  applyFrame(Number(scrubber.value));
});
$("#new-keyframe").addEventListener("click", () => {
  const entity = project.scene.entities.find((item) => item.id === selectedEntityId) ?? project.scene.entities[0];
  if (!entity) return;
  stopPlayback();

  const positionKeys = project.timeline.keyframes
    .filter((item) => item.entityId === entity.id && item.property === "position")
    .sort((a, b) => a.frame - b.frame);

  let timeline = project.timeline;
  let nextFrame: number;

  // The first click creates a real two-point movement instead of a lone,
  // stationary keyframe that cannot visibly animate.
  if (positionKeys.length === 0) {
    timeline = addKeyframe(timeline, {
      entityId: entity.id,
      frame: 0,
      property: "position",
      value: { ...entity.position }
    });
    nextFrame = Math.min(24, timeline.durationFrames);
    timeline = addKeyframe(timeline, {
      entityId: entity.id,
      frame: nextFrame,
      property: "position",
      value: { x: entity.position.x + 0.5, y: entity.position.y, z: entity.position.z }
    });
  } else {
    const lastKey = positionKeys[positionKeys.length - 1]!;
    if (lastKey.frame >= timeline.durationFrames) {
      $("#feedback").textContent = "Timeline sudah mencapai frame terakhir.";
      return;
    }
    nextFrame = Math.min(
      Math.max(Math.round(frame) + 24, lastKey.frame + 1),
      timeline.durationFrames
    );
    const currentPosition: Vector3 = {
      x: placeholder.position.x + 0.5,
      y: placeholder.position.y,
      z: placeholder.position.z
    };
    timeline = addKeyframe(timeline, {
      entityId: entity.id,
      frame: nextFrame,
      property: "position",
      value: currentPosition
    });
  }

  project = { ...project, timeline };
  applyFrame(nextFrame);
  refresh();
  $("#feedback").textContent = `Gerakan posisi dibuat sampai frame ${nextFrame}. Tekan Putar untuk melihatnya.`;
});
$("#save").addEventListener("click", () => {
  try { saveProject(project); $("#feedback").textContent = "Proyek tersimpan di penyimpanan browser perangkat ini."; }
  catch { $("#feedback").textContent = "Penyimpanan gagal. Periksa ruang penyimpanan browser."; }
});
$("#export-project").addEventListener("click", () => {
  try {
    const blob = new Blob([serializeProject(project)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = project.id + ".pudimax.json";
    link.click();
    URL.revokeObjectURL(url);
    $("#feedback").textContent = "File proyek JSON berhasil disiapkan untuk diunduh.";
  } catch { $("#feedback").textContent = "Ekspor proyek gagal."; }
});
const projectFile = $("#project-file") as HTMLInputElement;
$("#import-project").addEventListener("click", () => projectFile.click());
projectFile.addEventListener("change", async () => {
  const file = projectFile.files?.[0];
  if (!file) return;
  try {
    const imported = parseProject(await file.text());
    stopPlayback();
    project = imported;
    selectedEntityId = project.scene.entities[0]?.id ?? "";
    frame = 0;
    refresh();
    $("#feedback").textContent = "Proyek " + project.name + " berhasil diimpor dan divalidasi.";
  } catch (error) {
    $("#feedback").textContent = error instanceof Error ? error.message : "File proyek tidak dapat diimpor.";
  } finally { projectFile.value = ""; }
});
$("#load").addEventListener("click", () => {
  try {
    stopPlayback();
    const restored = loadProject(project.id);
    if (!restored) { $("#feedback").textContent = "Belum ada simpanan untuk proyek ini."; return; }
    project = restored;
    selectedEntityId = project.scene.entities[0]?.id ?? "";
    frame = 0;
    refresh();
    $("#feedback").textContent = "Proyek berhasil dimuat kembali.";
  } catch { $("#feedback").textContent = "Data proyek tidak dapat dibaca."; }
});
