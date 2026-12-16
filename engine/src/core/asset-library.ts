import type { SceneDocument, SceneEntity, Vector3 } from "./types";

export type AssetCategory =
  | "architecture" | "furniture" | "household" | "decoration"
  | "nature" | "vehicle" | "lighting" | "environment";

export type ProceduralGeometry = "box" | "sphere" | "cylinder" | "cone" | "plane";

export interface AssetDefinition {
  id: string;
  name: string;
  category: AssetCategory;
  description: string;
  geometry: ProceduralGeometry;
  size: Vector3;
  color: string;
  material: "matte" | "wood" | "metal" | "glass" | "fabric" | "organic";
  source: "pudimax-procedural";
  license: "procedural";
}

export const BUILTIN_ASSETS: readonly AssetDefinition[] = [
  { id: "room-floor", name: "Lantai ruangan", category: "architecture", description: "Lantai dasar untuk set ruangan.", geometry: "plane", size: { x: 5, y: 0.08, z: 5 }, color: "#b89a78", material: "wood", source: "pudimax-procedural", license: "procedural" },
  { id: "room-wall", name: "Dinding", category: "architecture", description: "Panel dinding ruangan.", geometry: "box", size: { x: 5, y: 2.8, z: 0.12 }, color: "#d9d2c5", material: "matte", source: "pudimax-procedural", license: "procedural" },
  { id: "room-door", name: "Pintu", category: "architecture", description: "Pintu ruangan sederhana.", geometry: "box", size: { x: 0.95, y: 2.1, z: 0.1 }, color: "#80583b", material: "wood", source: "pudimax-procedural", license: "procedural" },
  { id: "room-window", name: "Jendela", category: "architecture", description: "Panel jendela kaca.", geometry: "box", size: { x: 1.4, y: 1.1, z: 0.08 }, color: "#9bc9df", material: "glass", source: "pudimax-procedural", license: "procedural" },
  { id: "sofa", name: "Sofa", category: "furniture", description: "Sofa ruang keluarga.", geometry: "box", size: { x: 2, y: 0.8, z: 0.85 }, color: "#71869a", material: "fabric", source: "pudimax-procedural", license: "procedural" },
  { id: "table", name: "Meja", category: "furniture", description: "Meja dengan bentuk dasar kotak.", geometry: "box", size: { x: 1.2, y: 0.12, z: 0.75 }, color: "#956b48", material: "wood", source: "pudimax-procedural", license: "procedural" },
  { id: "chair", name: "Kursi", category: "furniture", description: "Kursi sederhana.", geometry: "box", size: { x: 0.5, y: 0.9, z: 0.5 }, color: "#a77b55", material: "wood", source: "pudimax-procedural", license: "procedural" },
  { id: "bed", name: "Tempat tidur", category: "furniture", description: "Tempat tidur untuk kamar.", geometry: "box", size: { x: 2, y: 0.45, z: 1.5 }, color: "#d8d1c7", material: "fabric", source: "pudimax-procedural", license: "procedural" },
  { id: "bookshelf", name: "Rak buku", category: "furniture", description: "Rak penyimpanan buku.", geometry: "box", size: { x: 1.1, y: 1.8, z: 0.35 }, color: "#80583b", material: "wood", source: "pudimax-procedural", license: "procedural" },
  { id: "television", name: "Televisi", category: "household", description: "Layar televisi.", geometry: "box", size: { x: 1.1, y: 0.65, z: 0.08 }, color: "#202733", material: "metal", source: "pudimax-procedural", license: "procedural" },
  { id: "refrigerator", name: "Kulkas", category: "household", description: "Kulkas dapur.", geometry: "box", size: { x: 0.75, y: 1.8, z: 0.7 }, color: "#cbd5df", material: "metal", source: "pudimax-procedural", license: "procedural" },
  { id: "lamp", name: "Lampu berdiri", category: "lighting", description: "Lampu dekoratif berdiri.", geometry: "cylinder", size: { x: 0.28, y: 1.65, z: 0.28 }, color: "#e8d49a", material: "metal", source: "pudimax-procedural", license: "procedural" },
  { id: "rug", name: "Karpet", category: "decoration", description: "Karpet lantai.", geometry: "box", size: { x: 2.2, y: 0.035, z: 1.6 }, color: "#a45f62", material: "fabric", source: "pudimax-procedural", license: "procedural" },
  { id: "plant", name: "Tanaman pot", category: "nature", description: "Tanaman hias dalam pot.", geometry: "cone", size: { x: 0.65, y: 1.1, z: 0.65 }, color: "#4e8b61", material: "organic", source: "pudimax-procedural", license: "procedural" },
  { id: "tree", name: "Pohon", category: "nature", description: "Pohon untuk lingkungan luar.", geometry: "cone", size: { x: 1.8, y: 3.2, z: 1.8 }, color: "#477c50", material: "organic", source: "pudimax-procedural", license: "procedural" },
  { id: "car", name: "Mobil", category: "vehicle", description: "Bentuk dasar kendaraan untuk blocking adegan.", geometry: "box", size: { x: 3.8, y: 1.35, z: 1.8 }, color: "#647fbd", material: "metal", source: "pudimax-procedural", license: "procedural" },
  { id: "rock", name: "Batu", category: "environment", description: "Batu untuk lingkungan luar.", geometry: "sphere", size: { x: 0.8, y: 0.55, z: 0.7 }, color: "#858585", material: "organic", source: "pudimax-procedural", license: "procedural" }
] as const;

export function getAssetDefinition(assetId: string): AssetDefinition | undefined {
  return BUILTIN_ASSETS.find((asset) => asset.id === assetId);
}

export function addAssetInstance(
  scene: SceneDocument,
  asset: AssetDefinition,
  name = asset.name,
  id: string = crypto.randomUUID()
): SceneDocument {
  if (scene.entities.some((entity) => entity.id === id)) {
    throw new Error("ID objek sudah digunakan dalam scene.");
  }
  const entity: SceneEntity = {
    id,
    name: name.trim() || asset.name,
    kind: "object",
    assetId: asset.id,
    assetCategory: asset.category,
    assetSource: asset.source,
    assetLicense: asset.license,
    position: { x: 0, y: asset.size.y / 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 }
  };
  return {
    ...scene,
    updatedAt: new Date().toISOString(),
    entities: [...scene.entities, entity]
  };
}


export function createLivingRoomSet(scene: SceneDocument): SceneDocument {
  const placements: Array<{
    assetId: string;
    name: string;
    position: Vector3;
    rotation?: Vector3;
  }> = [
    { assetId: "room-floor", name: "Lantai ruang keluarga", position: { x: 0, y: 0, z: 0 } },
    { assetId: "room-wall", name: "Dinding belakang", position: { x: 0, y: 1.4, z: -2.5 } },
    { assetId: "room-wall", name: "Dinding kiri", position: { x: -2.5, y: 1.4, z: 0 }, rotation: { x: 0, y: Math.PI / 2, z: 0 } },
    { assetId: "room-wall", name: "Dinding kanan", position: { x: 2.5, y: 1.4, z: 0 }, rotation: { x: 0, y: Math.PI / 2, z: 0 } },
    { assetId: "room-door", name: "Pintu ruang keluarga", position: { x: 1.35, y: 1.05, z: -2.42 } },
    { assetId: "room-window", name: "Jendela ruang keluarga", position: { x: -1, y: 1.8, z: -2.42 } },
    { assetId: "sofa", name: "Sofa ruang keluarga", position: { x: 0, y: 0.4, z: 1.1 } },
    { assetId: "table", name: "Meja ruang keluarga", position: { x: 0, y: 0.8, z: 0 } },
    { assetId: "lamp", name: "Lampu sudut", position: { x: -1.8, y: 0.82, z: 1.5 } },
    { assetId: "plant", name: "Tanaman sudut", position: { x: 1.8, y: 0.55, z: 1.5 } },
    { assetId: "rug", name: "Karpet ruang keluarga", position: { x: 0, y: 0.02, z: 0.8 } }
  ];

  let nextScene = scene;
  for (const placement of placements) {
    const asset = getAssetDefinition(placement.assetId);
    if (!asset) throw new Error(`Aset template tidak ditemukan: ${placement.assetId}`);
    nextScene = addAssetInstance(nextScene, asset, placement.name);
    const lastIndex = nextScene.entities.length - 1;
    const entities = nextScene.entities.map((entity, index) =>
      index === lastIndex
        ? {
            ...entity,
            position: { ...placement.position },
            rotation: { ...(placement.rotation ?? { x: 0, y: 0, z: 0 }) }
          }
        : entity
    );
    nextScene = { ...nextScene, entities };
  }
  return nextScene;
}
