import * as THREE from 'three';
import { mergeStaticMeshes } from '../rendering/batch';
import { instanceCell, vegetationWind } from '../rendering/instances';
import type { SurfaceMaps } from '../rendering/surfaces';
import {
  riverSurface,
  waterfallSurface,
  WATER_REFLECTION_LAYER,
} from './water';
import { glow, mat, mesh } from '../rendering/materials';

export type Terrain =
  'river-valley' | 'modern-city' | 'desert-safari' | 'jungle-adventure';

export function createTerrain(
  parent: THREE.Group,
  terrain: Terrain,
  surfaces: SurfaceMaps,
  horizon: THREE.Color,
): (time: number, distance: number) => void {
  const city = terrain === 'modern-city';
  const desert = terrain === 'desert-safari';
  const jungle = terrain === 'jungle-adventure';
  const ground = mat(
    city ? 0x93a7a8 : desert ? 0xd79652 : jungle ? 0x3f7551 : 0x8eaa62,
  );
  const stone = mat(
    city ? 0xe1ddd2 : desert ? 0xb2633f : jungle ? 0x626653 : 0x897460,
  );
  const ledges = mat(
    city ? 0x497b87 : desert ? 0xf0a664 : jungle ? 0x85876b : 0x71934c,
    0.75,
  );
  const water =
    !city && !desert
      ? riverSurface(jungle ? 18 : 30, jungle ? 0x346b61 : 0x2b9690, horizon)
      : undefined;
  if (water) parent.add(water);
  const fallMaterial =
    terrain === 'river-valley' ? waterfallSurface(0x4ecbd2) : undefined;
  surfaces.apply(ground, 'ground');
  surfaces.apply(stone, city ? 'facade' : 'ground');
  const leaf = mat(desert ? 0x89ac54 : 0x308455);
  const leafLight = mat(desert ? 0xabc26a : 0x60ad51);
  const bark = mat(0x70533e);
  const glass = mat(0x286682, 0.19, 0.46);
  const window = glow(0x9ac3c7);
  if (city) surfaces.apply(glass, 'facade');
  const time = { value: 0 };
  vegetationWind(leaf, time);
  vegetationWind(leafLight, time);
  const unitBox = new THREE.BoxGeometry();
  const trunkGeometry = new THREE.CylinderGeometry(0.18, 0.33, 3.6, 7);
  const frondGeometry = new THREE.SphereGeometry(1, 8, 5);
  function box(
    width: number,
    height: number,
    depth: number,
    material: THREE.Material,
    group: THREE.Group,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh {
    const object = mesh(unitBox, material, group, x, y, z);
    object.scale.set(width, height, depth);
    object.castShadow = false;
    return object;
  }
  const spacing = 43;
  const districts: THREE.Group[] = [];

  function palm(
    group: THREE.Group,
    x: number,
    y: number,
    z: number,
    scale: number,
  ): void {
    const trunk = mesh(trunkGeometry, bark, group, x, y + 1.8 * scale, z);
    trunk.scale.setScalar(scale);
    trunk.castShadow = false;
    trunk.rotation.z = 0.12;
    for (let f = 0; f < 7; f++) {
      const angle = (f * Math.PI * 2) / 7;
      const frond = mesh(
        frondGeometry,
        f % 2 ? leaf : leafLight,
        group,
        x + Math.cos(angle) * 1.18 * scale,
        y + 3.5 * scale,
        z + Math.sin(angle) * 1.18 * scale,
      );
      frond.scale.set(1.48 * scale, 0.19 * scale, 0.48 * scale);
      frond.castShadow = false;
      frond.rotation.order = 'YXZ';
      frond.rotation.y = -angle;
      frond.rotation.z = -0.23;
    }
  }

  for (let i = 0; i < 5; i++) {
    const district = new THREE.Group();
    parent.add(district);
    districts.push(district);
    box(144, 1.2, spacing, ground, district, 0, -10.7, 0);
    for (const side of [-1, 1]) {
      const x = side * (12 + (i % 3) * 2);
      const z = 3 - (i % 3) * 3;
      if (city) {
        for (let b = 0; b < 3; b++) {
          const bx = x + side * b * 7.1;
          const bz = z + b * 7 - 7;
          const height = 11 + ((i * 11 + b * 7) % 18);
          box(
            5.9,
            height,
            6.7,
            b % 2 ? stone : glass,
            district,
            bx,
            -10 + height / 2,
            bz,
          );
          box(6.3, 0.38, 7.1, ledges, district, bx, -10 + height, bz);
          box(3.8, 1.32, 4.7, glass, district, bx, height - 9.3, bz);
          for (const offset of [-1.55, 1.55])
            box(
              0.17,
              height,
              6.86,
              ledges,
              district,
              bx + offset,
              height / 2 - 10,
              bz,
            );
          for (let row = 1; row < height / 1.65; row++) {
            const y = -10 + row * 1.65;
            box(5.95, 0.44, 6.75, window, district, bx, y, bz);
          }
          box(6.6, 0.55, 7.5, stone, district, bx, -7.1, bz);
        }
        palm(district, side * 6.8, -10, z - 13, 0.85);
      } else if (desert) {
        for (let m = 0; m < 3; m++) {
          const mx = x + side * (4 + m * 12);
          const height = 5 + ((i * 7 + m * 5) % 14);
          const sz = 6 + (m % 2) * 2;
          for (let strata = 0; strata < 4; strata++) {
            const radius = sz - strata * 0.85;
            const tier = mesh(
              new THREE.CylinderGeometry(
                radius - 0.42,
                radius,
                height / 4 + 0.09,
                7,
              ),
              strata % 2 ? ledges : stone,
              district,
              mx,
              -10 + ((strata + 0.5) * height) / 4,
              z - 9 + m * 8,
            );
            tier.rotation.y = i * 0.27;
          }
        }
        palm(district, side * 7, -10, z + 11, 0.78);
      } else {
        for (let bluff = 0; bluff < 3; bluff++) {
          const bx = x + side * (jungle ? bluff * 4.3 : bluff * 7.5);
          const bz = z - 12 + bluff * 10.5;
          const height = 4 + ((i * 5 + bluff * 3) % 11);
          const radius = 4.6 + (bluff % 2) * 2;
          mesh(
            new THREE.CylinderGeometry(radius, radius + 1.3, height, 7),
            stone,
            district,
            bx,
            -10 + height / 2,
            bz,
          );
          mesh(
            new THREE.CylinderGeometry(radius + 0.24, radius, 0.55, 7),
            ledges,
            district,
            bx,
            -10 + height,
            bz,
          );
          if (jungle) {
            palm(district, bx, -9.67 + height, bz, 1.15);
            palm(district, bx + side * 2.8, -9.67 + height, bz - 1.5, 0.71);
          }
        }
        if (jungle) {
          const templeX = side * 15;
          for (let tier = 0; tier < 4; tier++)
            box(
              8 - tier * 1.4,
              1.1,
              7 - tier * 1.25,
              tier % 2 ? ledges : stone,
              district,
              templeX,
              -3.5 + tier * 1.1,
              z + 15,
            );
          box(0.94, 0.75, 0.07, bark, district, templeX, -0.2, z + 16.67);
        } else {
          if (fallMaterial) {
            const waterfall = new THREE.Mesh(
              new THREE.PlaneGeometry(2.1, 6),
              fallMaterial,
            );
            waterfall.position.set(x, -7, z - 6.76);
            waterfall.rotation.x = -0.17;
            district.add(waterfall);
          }
          palm(district, side * 8.5, -10, z + 12, 0.9);
        }
      }
    }
    instanceCell(district);
    mergeStaticMeshes(district);
    if (water)
      district.traverse((object) => {
        if (
          object instanceof THREE.Mesh &&
          object.material !== ground &&
          object.material !== fallMaterial
        )
          object.layers.enable(WATER_REFLECTION_LAYER);
      });
  }
  return (elapsed, distance) => {
    time.value = elapsed;
    if (water) water.material.uniforms.clock.value = elapsed;
    if (fallMaterial) fallMaterial.uniforms.clock.value = elapsed;
    for (const [index, district] of districts.entries()) {
      const cycle = spacing * districts.length;
      district.position.z =
        ((((distance - index * spacing) % cycle) + cycle) % cycle) -
        cycle +
        spacing;
    }
  };
}
