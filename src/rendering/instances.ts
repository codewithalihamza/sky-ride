import * as THREE from 'three';

// Build one GPU batch per shared geometry/material in this spatial cell.
export function instanceCell(cell: THREE.Group): void {
  const batches = new Map<string, THREE.Mesh[]>();
  for (const child of cell.children) {
    if (
      !(child instanceof THREE.Mesh) ||
      child instanceof THREE.InstancedMesh ||
      Array.isArray(child.material) ||
      child.material.transparent ||
      child.userData.noInstance
    )
      continue;
    const key = `${child.geometry.id}:${child.material.id}:${child.castShadow}:${child.receiveShadow}`;
    const batch = batches.get(key);
    if (batch) batch.push(child);
    else batches.set(key, [child]);
  }
  for (const sources of batches.values()) {
    if (sources.length < 2) continue;
    const first = sources[0];
    const batch = new THREE.InstancedMesh(
      first.geometry,
      first.material,
      sources.length,
    );
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    for (const [index, part] of sources.entries()) {
      part.updateMatrix();
      batch.setMatrixAt(index, part.matrix);
      if (part.userData.instanceTint instanceof THREE.Color)
        batch.setColorAt(index, part.userData.instanceTint);
    }
    batch.computeBoundingSphere();
    batch.instanceMatrix.needsUpdate = true;
    cell.remove(...sources);
    cell.add(batch);
  }
}

export function vegetationWind(
  material: THREE.MeshStandardMaterial,
  time: THREE.IUniform<number>,
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = time;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 origin = instanceMatrix[3].xz;
        float gust = sin(windTime * 1.45 + dot(origin, vec2(.39,.23)));
        transformed.x += gust * .035 * smoothstep(-.3,.5,position.y);
        transformed.z += gust * .022 * smoothstep(-.3,.5,position.y);
      #endif`,
      );
  };
}
