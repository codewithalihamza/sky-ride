import { Reflector } from 'three/addons/objects/Reflector.js';
import { environmentLighting } from '../rendering/lighting';
import { instanceCell } from '../rendering/instances';
import type { SurfaceMaps } from '../rendering/surfaces';
import { WATER_REFLECTION_LAYER } from './water';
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
import { mergeStaticMeshes } from '../rendering/batch';

export interface SkyEnvironment {
  group: THREE.Group;
  update: (time: number, distance: number) => void;
  setMotion: (enabled: boolean) => void;
  setQuality: (quality: GraphicsQuality) => void;
  setOptionalEffects: (level: number) => void;
  dispose: () => void;
}

function gradient(configId: number): THREE.Mesh {
  const config = environmentConfig(configId);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(250, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: {
        uShafts: { value: 0.65 },
        sunTint: { value: new THREE.Color(config.keyColor) },
        skyTint: { value: new THREE.Vector3(1, 1, 1) },
        skyTop: { value: new THREE.Vector3(...config.sky) },
        horizon: { value: new THREE.Vector3(...config.horizon) },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `
        uniform vec3 skyTint;
        uniform vec3 skyTop;
        uniform vec3 horizon;
        uniform vec3 sunTint;
        uniform float uShafts;
        varying vec3 vPos;
        void main(){
          vec3 ray=normalize(vPos);
          float h=ray.y;
          vec3 low=mix(horizon,skyTop*.65,smoothstep(-.30,.16,h));
          vec3 c=mix(low,skyTop,smoothstep(.015,.59,h));
          vec3 light=normalize(vec3(-.45,.52,-.8));
          float alignment=max(0.,dot(ray,light));
          float horizonScatter=exp(-abs(h+.025)*9.);
          c+=sunTint*(.13*horizonScatter*pow(alignment,3.)+.22*pow(alignment,18.));
          if (uShafts > 0.) {
            // Integrated scattering in the sun-facing haze, at sky resolution.
            vec3 tangent=normalize(cross(vec3(0.,1.,0.),light));
            vec3 up=cross(light,tangent);
            float angle=atan(dot(ray,up),dot(ray,tangent));
            float shafts=sin(angle*13.+.4)*.33+sin(angle*21.)*.28+.55;
            c+=sunTint*uShafts*max(0.,shafts)*pow(alignment,12.)*(1.-pow(alignment,60.))*.26;
          }
          c+=sunTint*.76*smoothstep(.9982,.99965,alignment);
          gl_FragColor=vec4(c*skyTint,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.layers.enable(WATER_REFLECTION_LAYER);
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

function neonCity(parent: THREE.Group, surfaces: SurfaceMaps): void {
  const dark = new THREE.MeshStandardMaterial({
    color: 0x242347,
    metalness: 0.7,
    roughness: 0.3,
  });
  surfaces.apply(dark, 'facade');
  const cyan = new THREE.MeshBasicMaterial({ color: 0x39f5ff });
  cyan.color.multiplyScalar(2.75);
  const violet = new THREE.MeshBasicMaterial({ color: 0xe347ff });
  violet.color.multiplyScalar(2.45);
  const cellCount = 3;
  const cells = Array.from({ length: cellCount }, () => {
    const group = new THREE.Group();
    parent.add(group);
    return group;
  });
  const cube = new THREE.BoxGeometry();
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1,
      z = -18 - ((i * 13) % 130),
      x = side * (9 + (i % 4) * 3.2),
      h = 8 + ((i * 17) % 19);
    const cell = cells[Math.min(cellCount - 1, Math.floor((-z - 18) / 45))];
    const tower = mesh(cube, dark, cell, x, -8 + h / 2, z);
    tower.scale.set(3.4 + (i % 3), h, 3.2 + (i % 2));
    tower.castShadow = false;
    tower.rotation.y = (i % 3) * 0.16;
    for (let y = -h * 0.34; y < h * 0.4; y += 1.7)
      mesh(
        cube,
        i % 2 ? cyan : violet,
        cell,
        x,
        -8 + h / 2 + y,
        z + 1.63,
      ).scale.set(3.52, 0.12, 0.08);
    if (i % 3 === 0)
      mesh(new THREE.TorusGeometry(2.3, 0.055, 6, 28), cyan, parent, x, -5, z);
  }
  for (const cell of cells) instanceCell(cell);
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
    }
    mesh(
      new THREE.TorusGeometry(1.9, 0.075, 6, 24),
      i % 2 ? violet : cyan,
      parent,
      0,
      1.2,
      z,
    ).scale.set(1, 0.5, 1);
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

export function createSky(
  scene: THREE.Scene,
  environment: number,
  surfaces: SurfaceMaps,
): SkyEnvironment {
  const config = environmentConfig(environment);
  scene.background = new THREE.Color(config.fog);
  scene.fog = new THREE.FogExp2(config.fog, config.fogDensity);
  const group = new THREE.Group();
  scene.add(group);
  const backdrop = gradient(environment);
  group.add(backdrop);
  const lighting = environmentLighting(config);
  scene.environmentIntensity = 0.44;
  const ambient = new THREE.AmbientLight(config.ambient, 0.28);
  ambient.layers.enable(WATER_REFLECTION_LAYER);
  scene.add(ambient);
  const hemisphere = new THREE.HemisphereLight(
    config.hemisphereSky,
    config.hemisphereGround,
    config.hemisphereIntensity,
  );
  hemisphere.layers.enable(WATER_REFLECTION_LAYER);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(config.keyColor, config.keyIntensity);
  sun.position.set(-12, 22, -21);
  sun.target.position.set(0, 0, -6);
  sun.layers.enable(WATER_REFLECTION_LAYER);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 56;
  sun.shadow.radius = 2;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(
    config.fillColor,
    config.fillIntensity,
  );
  fill.position.set(22, 10, -5);
  fill.layers.enable(WATER_REFLECTION_LAYER);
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
    neonCity(group, surfaces);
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
    followTerrain = createTerrain(
      group,
      config.decorations,
      surfaces,
      new THREE.Color(...config.horizon),
    );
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
    const windForest = createForest(group);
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
      windForest(time);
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
  let motionTime = 0;
  const waters: Reflector[] = [];
  group.traverse((object) => {
    if (object instanceof Reflector) waters.push(object);
  });
  return {
    group,
    setMotion: (enabled) => {
      motionEnabled = enabled;
    },
    setOptionalEffects: (level) => {
      (backdrop.material as THREE.ShaderMaterial).uniforms.uShafts.value =
        level >= 2 ? 0.74 : level === 1 ? 0.35 : 0;
      scene.environment = level > 0 ? lighting : null;
      for (const water of waters) water.userData.reflections = level >= 2;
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
      if (motionEnabled) motionTime = time;
      followTerrain(motionTime, distance);
      if (motionEnabled) update(time, distance);
    },
    dispose: () => {
      scene.remove(group, sun.target);
      scene.environment = null;
      lighting.dispose();
      const disposedMaterials = new Set<THREE.Material>();
      const disposedGeometry = new Set<THREE.BufferGeometry>();
      const disposedTextures = new Set<THREE.Texture>();
      group.traverse((object) => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh) {
          if (!disposedGeometry.has(object.geometry)) {
            disposedGeometry.add(object.geometry);
            object.geometry.dispose();
          }
          if (object instanceof Reflector) object.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          for (const material of materials) {
            if (disposedMaterials.has(material)) continue;
            disposedMaterials.add(material);
            surfaces.release(material);
            for (const value of Object.values(material))
              if (
                value instanceof THREE.Texture &&
                !value.userData.sharedSurface &&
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
