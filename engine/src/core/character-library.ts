import type { AnimationProject, CharacterProfile, MotionStyle } from "./types";

export type CharacterDraft = {
  displayName: string;
  age: number;
  style: string;
  hair: string;
  eyes: string;
  visualStyle: string;
  motionStyle?: MotionStyle;
};

function cleanText(value: string, field: string): string {
  const result = value.trim();
  if (!result) throw new Error(`${field} wajib diisi.`);
  return result;
}

export function createCharacterProfile(
  draft: CharacterDraft,
  id: string = crypto.randomUUID()
): CharacterProfile {
  if (!Number.isFinite(draft.age) || draft.age < 0 || draft.age > 150) {
    throw new Error("Usia karakter harus berupa angka 0–150.");
  }
  return {
    id: cleanText(id, "ID karakter"),
    displayName: cleanText(draft.displayName, "Nama karakter"),
    version: 1,
    style: cleanText(draft.style, "Gaya karakter"),
    age: draft.age,
    motionStyle: draft.motionStyle ?? "neutral",
    appearance: {
      hair: cleanText(draft.hair, "Rambut"),
      eyes: cleanText(draft.eyes, "Mata"),
      visualStyle: cleanText(draft.visualStyle, "Gaya visual")
    },
    rig: { type: "humanoid", status: "profile-only" }
  };
}

export function addCharacterProfile(
  project: AnimationProject,
  profile: CharacterProfile
): AnimationProject {
  if (project.characterProfiles.some((item) => item.id === profile.id)) {
    throw new Error("ID karakter sudah digunakan.");
  }
  return { ...project, characterProfiles: [...project.characterProfiles, profile] };
}

export function updateCharacterProfile(
  project: AnimationProject,
  profileId: string,
  draft: CharacterDraft
): AnimationProject {
  const existing = project.characterProfiles.find((item) => item.id === profileId);
  if (!existing) throw new Error("Karakter tidak ditemukan.");
  const updated = createCharacterProfile(draft, existing.id);
  updated.version = existing.version + 1;
  updated.rig = existing.rig;
  updated.motionStyle = draft.motionStyle ?? existing.motionStyle ?? "neutral";
  return {
    ...project,
    characterProfiles: project.characterProfiles.map((item) =>
      item.id === profileId ? updated : item
    )
  };
}

export function duplicateCharacterProfile(
  project: AnimationProject,
  profileId: string,
  newId: string = crypto.randomUUID()
): AnimationProject {
  const source = project.characterProfiles.find((item) => item.id === profileId);
  if (!source) throw new Error("Karakter sumber tidak ditemukan.");
  if (project.characterProfiles.some((item) => item.id === newId)) {
    throw new Error("ID karakter baru sudah digunakan.");
  }
  const copy: CharacterProfile = {
    ...source,
    id: cleanText(newId, "ID karakter"),
    displayName: `${source.displayName} Copy`,
    version: 1,
    appearance: { ...source.appearance },
    rig: { ...source.rig }
  };
  return { ...project, characterProfiles: [...project.characterProfiles, copy] };
}

export function removeCharacterProfile(
  project: AnimationProject,
  profileId: string
): AnimationProject {
  if (!project.characterProfiles.some((item) => item.id === profileId)) {
    throw new Error("Karakter tidak ditemukan.");
  }
  if (project.scene.entities.some((entity) => entity.characterId === profileId)) {
    throw new Error("Karakter sedang digunakan di scene. Lepaskan dari scene sebelum menghapusnya.");
  }
  return {
    ...project,
    characterProfiles: project.characterProfiles.filter((item) => item.id !== profileId)
  };
}
