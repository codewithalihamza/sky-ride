import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface LoadedCharacter {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const localModels = import.meta.glob('../assets/sky-ride-rider.glb', {
  eager: true,
  import: 'default',
  query: '?url',
}) as Record<string, string>;
const characterModelUrl = localModels['../assets/sky-ride-rider.glb'];

export function hasLocalCharacterModel(): boolean {
  return characterModelUrl !== undefined;
}

/** Returns null when the optional, locally generated model is not present. */
export async function loadCharacterModel(): Promise<LoadedCharacter | null> {
  if (!characterModelUrl) return null;
  try {
    const gltf = await new GLTFLoader().loadAsync(characterModelUrl);
    return { scene: gltf.scene, animations: gltf.animations };
  } catch {
    return null;
  }
}
