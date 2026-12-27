import * as THREE from 'three';
export const mat = (
  color: number,
  roughness = 0.55,
  metalness = 0.05,
): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const glow = (color: number): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ color });
export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  parent: THREE.Object3D,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  parent.add(result);
  return result;
}
