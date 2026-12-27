import * as THREE from 'three';
import { mat, mesh } from '../rendering/materials';

export function createSky(scene: THREE.Scene): THREE.Group {
  scene.background = new THREE.Color(0x8fcbef);
  scene.fog = new THREE.FogExp2(0x9bc6ef, 0.008);
  scene.add(new THREE.HemisphereLight(0xc5f3ff, 0x7264a3, 2.3));
  const sun = new THREE.DirectionalLight(0xffe4bd, 2.5);
  sun.position.set(-7, 16, -15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -15;
  sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  scene.add(sun);
  const world = new THREE.Group();
  scene.add(world);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf5faff,
    roughness: 1,
    transparent: true,
    opacity: 0.83,
  });
  const islandMats = [mat(0x6d7cbb), mat(0x7772ae), mat(0x93a1cd)];
  for (let i = 0; i < 24; i++) {
    const z = -i * 14 - 16;
    const side = i % 2 ? -1 : 1;
    const x = side * (10 + ((i * 7) % 13));
    const cloud = new THREE.Group();
    cloud.position.set(x, -5 + (i % 4), z);
    world.add(cloud);
    for (let j = 0; j < 3; j++) {
      const puff = mesh(
        new THREE.SphereGeometry(1.8 + j * 0.28, 8, 6),
        cloudMat,
        cloud,
        (j - 1) * 1.8,
        0,
        j * 0.4,
      );
      puff.scale.y = 0.48;
    }
    if (i % 3 === 0) {
      const island = mesh(
        new THREE.ConeGeometry(2.7, 4.5, 6),
        islandMats[i % islandMats.length],
        world,
        x * 1.2,
        -9,
        z - 8,
      );
      island.rotation.z = Math.PI;
      mesh(
        new THREE.CylinderGeometry(2.9, 2.5, 0.45, 6),
        mat(0x7fc8aa),
        world,
        x * 1.2,
        -6.7,
        z - 8,
      );
      mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 4.7, 8),
        new THREE.MeshBasicMaterial({
          color: 0x68edee,
          transparent: true,
          opacity: 0.5,
        }),
        world,
        x * 1.2,
        -9.2,
        z - 8,
      );
      mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 1.3, 6),
        mat(0x735d4a),
        world,
        x * 1.2 + 0.9,
        -5.85,
        z - 8,
      );
      mesh(
        new THREE.IcosahedronGeometry(0.8, 0),
        mat(0x65b982),
        world,
        x * 1.2 + 0.9,
        -4.9,
        z - 8,
      );
    }
  }
  return world;
}
