import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface LoadedCharacter {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

/** Returns null when the optional, locally generated model is not present. */
export async function loadCharacterModel(): Promise<LoadedCharacter | null> {
  try {
    const gltf = await new GLTFLoader().loadAsync(
      `${import.meta.env.BASE_URL}assets/sky-ride-rider.glb`,
    );
    return { scene: gltf.scene, animations: gltf.animations };
  } catch {
    return null;
  }
}
