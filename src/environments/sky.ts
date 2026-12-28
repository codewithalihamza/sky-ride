import { createTerrain } from './terrain';
import { createForest } from './forest';
import * as THREE from 'three';
import { createClouds } from './clouds';
import { createIslands } from './islands';
import { createMountains, createSkyline } from './landmarks';
import { createTraffic } from './traffic';
import { environmentConfig } from './config';
import type { GraphicsQuality } from '../config/graphics';
import { GRAPHICS_PRESETS } from '../config/graphics';
import { mat, mesh } from '../rendering/materials';
import { mergeStaticMeshes } from '../procedural/track';

export interface SkyEnvironment {
  group: THREE.Group;
  update: (time: number, distance: number) => void;
  setMotion: (enabled: boolean) => void;
  setQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

function gradient(configId: number): THREE.Mesh {
  const config = environmentConfig(configId);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(250, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: {
        skyTint: { value: new THREE.Vector3(1, 1, 1) },
        skyTop: { value: new THREE.Vector3(...config.sky) },
        horizon: { value: new THREE.Vector3(...config.horizon) },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform vec3 skyTint;uniform vec3 skyTop;uniform vec3 horizon;varying vec3 vPos;void main(){float h=normalize(vPos).y;vec3 low=mix(horizon,skyTop*.65,smoothstep(-.3,.15,h));vec3 c=mix(low,skyTop,smoothstep(.02,.58,h));float sun=pow(max(0.,dot(normalize(vPos),normalize(vec3(-.45,.34,-.8)))),30.);c+=vec3(1.,.68,.35)*sun*.45;gl_FragColor=vec4(c*skyTint,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>}`,
    }),
  );
  sky.frustumCulled = false;
  return sky;
}

function floatingRock(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  color: number,
  seed: number,
  crystal = false,
): void {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  const rock = mesh(
    new THREE.DodecahedronGeometry(radius, 1),
    mat(color, 0.88),
    group,
  );
  rock.scale.set(1.25, 0.52, 0.95);
  rock.rotation.y = seed;
  if (crystal) {
    const ice = new THREE.MeshPhysicalMaterial({
      color: 0x7feaff,
      emissive: 0x178cce,
      emissiveIntensity: 0.52,
      metalness: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88,
    });
    for (let i = 0; i < 3; i++) {
      const shard = mesh(
        new THREE.OctahedronGeometry(radius * (0.34 + i * 0.08), 0),
        ice,
        group,
        (i - 1) * radius * 0.42,
        radius * (0.55 + (i % 2) * 0.3),
        0,
      );
      shard.scale.y = 2.5;
      shard.rotation.z = (i - 1) * 0.18;
    }
  } else {
    const tuft = new THREE.MeshStandardMaterial({
      color: color === 0x715069 ? 0xe98c5b : 0xe6b768,
      roughness: 1,
    });
    for (let i = 0; i < 5; i++) {
      const shrub = mesh(
        new THREE.ConeGeometry(0.28, 0.8 + (i % 3) * 0.15, 5),
        tuft,
        group,
        Math.sin(i * 4 + seed) * radius * 0.55,
        radius * 0.28,
        Math.cos(i * 4 + seed) * radius * 0.55,
      );
      shrub.rotation.z = Math.sin(i + seed) * 0.16;
    }
  }
  const fall = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 0.48, radius * 3.8),
    new THREE.MeshBasicMaterial({
      color: crystal ? 0xbaf4ff : color === 0x715069 ? 0xffaa70 : 0x64d9f1,
      transparent: true,
      opacity: crystal ? 0.68 : 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  fall.position.set(radius * 0.48, -radius * 1.65, radius * 0.2);
  group.add(fall);
  mergeStaticMeshes(group);
}

function neonCity(parent: THREE.Group): void {
  const dark = new THREE.MeshStandardMaterial({
    color: 0x242347,
    metalness: 0.7,
    roughness: 0.3,
  });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x39f5ff });
  const violet = new THREE.MeshBasicMaterial({ color: 0xe347ff });
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1,
      z = -18 - ((i * 13) % 130),
      x = side * (9 + (i % 4) * 3.2),
      h = 8 + ((i * 17) % 19);
    const tower = mesh(
      new THREE.BoxGeometry(3.4 + (i % 3), h, 3.2 + (i % 2)),
      dark,
      parent,
      x,
      -8 + h / 2,
      z,
    );
    tower.rotation.y = (i % 3) * 0.16;
    for (let y = -h * 0.34; y < h * 0.4; y += 1.7)
      mesh(
        new THREE.BoxGeometry(3.52, 0.12, 0.08),
        i % 2 ? cyan : violet,
        parent,
        x,
        -8 + h / 2 + y,
        z + 1.63,
      );
    if (i % 3 === 0)
      mesh(new THREE.TorusGeometry(2.3, 0.055, 6, 28), cyan, parent, x, -5, z);
  }
  for (let i = 0; i < 5; i++) {
    const z = -22 - i * 23;
    for (const x of [-6.1, 6.1]) {
      const pylon = mesh(
        new THREE.CylinderGeometry(0.12, 0.4, 4.6, 6),
        dark,
        parent,
        x,
        -1.4,
        z,
      );
      pylon.rotation.z = x * 0.035;
      mesh(
        new THREE.TorusGeometry(1.9, 0.075, 6, 24),
        i % 2 ? violet : cyan,
        parent,
        0,
        1.2,
        z,
      ).scale.set(1, 0.5, 1);
    }
  }
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x6cfaff,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < 4; i++) {
    const holo = mesh(
      new THREE.OctahedronGeometry(1.1 + i * 0.2, 0),
      holoMat,
      parent,
      (i % 2 ? 1 : -1) * 11,
      5 + i * 1.7,
      -28 - i * 29,
    );
    holo.scale.y = 2.2;
  }
}

function frozenHeights(parent: THREE.Group, particleCount: number): () => void {
  for (let i = 0; i < 15; i++)
    floatingRock(
      parent,
      (i % 2 ? 1 : -1) * (8 + (i % 4) * 3.5),
      -5 + (i % 3) * 4,
      -12 - i * 8.8,
      2 + (i % 3) * 0.6,
      0x789bb8,
      i * 1.23,
      true,
    );
  const bridgeMat = new THREE.MeshPhysicalMaterial({
    color: 0x82dcf4,
    emissive: 0x247cb0,
    emissiveIntensity: 0.35,
    metalness: 0.16,
    roughness: 0.22,
    transparent: true,
    opacity: 0.8,
  });
  for (let i = 0; i < 8; i++) {
    const bridge = mesh(
      new THREE.BoxGeometry(11, 0.22, 1.35),
      bridgeMat,
      parent,
      0,
      -2 + Math.sin(i * 1.2) * 1.5,
      -20 - i * 15,
    );
    bridge.rotation.z = Math.sin(i * 1.4) * 0.14;
  }
  const snowMat = new THREE.MeshBasicMaterial({
    color: 0xe5faff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const snow = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 5, 4),
    snowMat,
    particleCount,
  );
  snow.userData.qualityMaxInstances = particleCount;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < particleCount; i++) {
    dummy.position.set(
      (((i * 37) % 43) - 21) * 0.72,
      ((i * 23) % 25) * 0.65 - 3,
      -((i * 17) % 115),
    );
    dummy.scale.setScalar(0.7 + (i % 4) * 0.35);
    dummy.updateMatrix();
    snow.setMatrixAt(i, dummy.matrix);
  }
  parent.add(snow);
  const d = new THREE.Object3D();
  return () => {
    for (let i = 0; i < particleCount; i++) {
      snow.getMatrixAt(i, d.matrix);
      d.matrix.decompose(d.position, d.quaternion, d.scale);
      d.position.y -= 0.035;
      if (d.position.y < -5) d.position.y = 12;
      d.updateMatrix();
      snow.setMatrixAt(i, d.matrix);
    }
    snow.instanceMatrix.needsUpdate = true;
  };
}

function ambientParticles(
  parent: THREE.Group,
  color: number,
  count: number,
  motion: 'drift' | 'sand' | 'rain' = 'drift',
): (time: number) => void {
  if (count === 0) return () => undefined;
  const points = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.035, 5, 4),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    count,
  );
  points.userData.qualityMaxInstances = count;
  const dummy = new THREE.Object3D();
  const animate = (time: number): void => {
    for (let i = 0; i < points.count; i++) {
      const x = (((i * 19) % 47) - 23) * 0.7;
      const y = ((i * 13) % 24) * 0.62;
      if (motion === 'rain') {
        dummy.position.set(
          x + Math.sin(i) * 1.8,
          ((((y - time * 14) % 18) + 18) % 18) - 4,
          -((i * 29) % 95),
        );
        dummy.scale.set(0.42, 5.7, 0.42);
        dummy.rotation.z = -0.19;
      } else if (motion === 'sand') {
        dummy.position.set(
          ((x + 18 + time * 4.5) % 36) - 18,
          y * 0.49 - 3,
          -((i * 29) % 115),
        );
        dummy.scale.set(2.1, 0.72, 0.76);
      } else {
        dummy.position.set(
          x + Math.cos(time * 0.7 + i) * 0.64,
          y - 3 + Math.sin(time + i) * 0.42,
          -((i * 29) % 120),
        );
        dummy.scale.setScalar(0.7 + (i % 4) * 0.35);
      }
      dummy.updateMatrix();
      points.setMatrixAt(i, dummy.matrix);
    }
    points.instanceMatrix.needsUpdate = true;
  };
  animate(0);
  parent.add(points);
  return animate;
}

export function createSky(scene: THREE.Scene, environment = 0): SkyEnvironment {
  const config = environmentConfig(environment);
  scene.background = new THREE.Color(config.fog);
  scene.fog = new THREE.FogExp2(config.fog, config.fogDensity);
  const group = new THREE.Group();
  scene.add(group);
  group.add(gradient(environment));
  scene.add(new THREE.AmbientLight(config.ambient, 0.34));
  scene.add(
    new THREE.HemisphereLight(
      config.hemisphereSky,
      config.hemisphereGround,
      config.hemisphereIntensity,
    ),
  );
  const sun = new THREE.DirectionalLight(config.keyColor, config.keyIntensity);
  sun.position.set(-22, 36, -36);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(
    config.fillColor,
    config.fillIntensity,
  );
  fill.position.set(22, 10, -5);
  scene.add(fill);
  let followTerrain: (time: number, distance: number) => void = () => undefined;
  let update: (time: number, distance: number) => void = () => undefined;
  if (config.decorations === 'cloud-kingdom') {
    const updateClouds = createClouds(group);
    createMountains(group);
    createSkyline(group);
    const updateIslands = createIslands(group);
    const updateTraffic = createTraffic(group);
    update = (time, distance) => {
      updateClouds(time);
      updateIslands(time, distance);
      updateTraffic(time);
    };
  } else if (config.decorations === 'neon-city') {
    neonCity(group);
    const updateGlints = ambientParticles(
      group,
      config.particles.color,
      config.particles.count,
    );
    const updateTraffic = createTraffic(group);
    update = (time) => {
      updateGlints(time);
      updateTraffic(time);
    };
  } else if (
    config.decorations === 'river-valley' ||
    config.decorations === 'modern-city' ||
    config.decorations === 'desert-safari' ||
    config.decorations === 'jungle-adventure'
  ) {
    followTerrain = createTerrain(group, config.decorations);
    followTerrain(0, 0);
    update = ambientParticles(
      group,
      config.particles.color,
      config.particles.count,
      config.decorations === 'jungle-adventure'
        ? 'rain'
        : config.decorations === 'desert-safari'
          ? 'sand'
          : 'drift',
    );
  } else if (config.decorations === 'sky-forest') {
    createForest(group);
    createMountains(group);
    const updateIslands = createIslands(group);
    const updateMotes = ambientParticles(
      group,
      config.particles.color,
      config.particles.count,
    );
    const updateTraffic = createTraffic(group);
    update = (time, distance) => {
      updateIslands(time, distance);
      updateMotes(time);
      updateTraffic(time);
    };
  } else {
    const updateSnow = frozenHeights(group, config.particles.count);
    const updateTraffic = createTraffic(group);
    update = (time) => {
      updateSnow();
      updateTraffic(time);
    };
  }
  mergeStaticMeshes(group);
  let motionEnabled = true;
  return {
    group,
    setMotion: (enabled) => {
      motionEnabled = enabled;
    },
    setQuality: (quality) => {
      const ratio = GRAPHICS_PRESETS[quality].instanceRatio;
      group.traverse((object) => {
        if (typeof object.userData.qualityMinRatio === 'number')
          object.visible = ratio >= object.userData.qualityMinRatio;
        if (
          object instanceof THREE.InstancedMesh &&
          typeof object.userData.qualityMaxInstances === 'number'
        )
          object.count = Math.max(
            1,
            Math.floor(object.userData.qualityMaxInstances * ratio),
          );
        if (
          object instanceof THREE.Mesh &&
          object.material instanceof THREE.ShaderMaterial &&
          object.material.uniforms.uQuality
        )
          object.material.uniforms.uQuality.value = ratio;
      });
    },
    update: (time, distance) => {
      followTerrain(time, distance);
      if (motionEnabled) update(time, distance);
    },
    dispose: () => {
      scene.remove(group);
      const disposedMaterials = new Set<THREE.Material>();
      const disposedTextures = new Set<THREE.Texture>();
      group.traverse((object) => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          for (const material of materials) {
            if (disposedMaterials.has(material)) continue;
            disposedMaterials.add(material);
            for (const value of Object.values(material))
              if (
                value instanceof THREE.Texture &&
                !disposedTextures.has(value)
              ) {
                disposedTextures.add(value);
                value.dispose();
              }
            material.dispose();
          }
        }
      });
      for (const light of [...scene.children])
        if (light instanceof THREE.Light) {
          scene.remove(light);
          light.dispose();
        }
    },
  };
}
