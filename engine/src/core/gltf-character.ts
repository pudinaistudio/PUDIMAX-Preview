import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export interface ImportedCharacterModel {
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  height: number;
  hasSkinnedMesh: boolean;
  meshCount: number;
}

/**
 * Loads a self-contained GLB/GLTF character, normalizes it to a 1.8m
 * standing height, and places its feet on the ground plane.
 * The original mesh, materials, skin weights, and skeleton are preserved.
 */
export async function loadCharacterModel(file: File): Promise<ImportedCharacterModel> {
  const loader = new GLTFLoader();
  const data = await file.arrayBuffer();

  const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((resolve, reject) => {
    loader.parse(data, "", (result) => resolve(result), (error) => reject(error));
  });

  const source = gltf.scene;
  source.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source);
  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y < 0.1 || size.x < 0.05 || size.z < 0.05) {
    throw new Error("Model tidak memiliki ukuran 3D yang valid. Pastikan file berisi karakter utuh.");
  }

  const height = size.y;
  const scale = 1.8 / height;
  const center = bounds.getCenter(new THREE.Vector3());
  const root = new THREE.Group();
  root.name = "PUDIMAX Imported Character";
  source.scale.multiplyScalar(scale);
  source.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  root.add(source);
  root.updateMatrixWorld(true);

  let hasSkinnedMesh = false;
  let meshCount = 0;
  source.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    meshCount += 1;
    if (node instanceof THREE.SkinnedMesh) hasSkinnedMesh = true;
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if ("roughness" in material && typeof material.roughness === "number") {
        material.roughness = Math.max(0.28, material.roughness);
      }
      material.needsUpdate = true;
    });
  });

  if (meshCount === 0) {
    throw new Error("File berhasil dibaca, tetapi tidak ditemukan mesh karakter.");
  }

  return {
    root,
    animations: gltf.animations,
    height: Number((height * scale).toFixed(2)),
    hasSkinnedMesh,
    meshCount
  };
}
