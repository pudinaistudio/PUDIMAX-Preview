import type { CharacterProfile } from "./types";

// Elsa and Yola are separate identities. This is a data profile, not a generated 3D model or rig.
export const ELSA_PROFILE: CharacterProfile = {
  id: "elsa",
  displayName: "Elsa",
  version: 1,
  style: "polished-3d-anime-cgi",
  age: 18,
  appearance: {
    hair: "brown",
    eyes: "brown",
    visualStyle: "mature polished 3D anime / CGI"
  },
  rig: { type: "humanoid", status: "profile-only" }
};

export const YOLA_PROFILE: CharacterProfile = {
  id: "yola",
  displayName: "Yola",
  version: 1,
  style: "3d-anime",
  age: 3,
  appearance: {
    hair: "dark wavy hair with slightly lighter tips",
    eyes: "violet",
    visualStyle: "cute stylized 3D anime"
  },
  rig: { type: "humanoid", status: "profile-only" }
};

export function getCharacterProfile(id: string): CharacterProfile | undefined {
  return [ELSA_PROFILE, YOLA_PROFILE].find((profile) => profile.id === id);
}
