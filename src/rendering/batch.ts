import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function mergeStaticMeshes(group: THREE.Object3D): void {
  type MeshBucket = { material: THREE.Material; meshes: THREE.Mesh[] };
  const buckets = new Map<string, MeshBucket>();
  for (const object of [...group.children]) {
    if (
      !(object instanceof THREE.Mesh) ||
      object instanceof THREE.InstancedMesh ||
      object.userData.noMerge === true ||
      object.userData.baseY !== undefined ||
      Array.isArray(object.material)
    )
      continue;
    const signature = (
      Object.entries(object.geometry.attributes) as [
        string,
        THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
      ][]
    )
      .map(
        ([name, attribute]) =>
          `${name}:${attribute.itemSize}:${attribute.normalized}`,
      )
      .sort()
      .join('|');
    const key = `${object.material.id}:${signature}:${object.geometry.index ? 'indexed' : 'flat'}`;
    const bucket: MeshBucket = buckets.get(key) ?? {
      material: object.material,
      meshes: [],
    };
    bucket.meshes.push(object);
    buckets.set(key, bucket);
  }
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;
    const geometries = bucket.meshes.map((object) => {
      object.updateMatrix();
      return object.geometry.clone().applyMatrix4(object.matrix);
    });
    const merged = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    if (!merged) continue;
    const first = bucket.meshes[0]!;
    const result = new THREE.Mesh(merged, bucket.material);
    result.castShadow = first.castShadow;
    result.receiveShadow = first.receiveShadow;
    for (const object of bucket.meshes) {
      group.remove(object);
      if (!object.geometry.userData.sharedTrackGeometry)
        object.geometry.dispose();
    }
    group.add(result);
  }
}
