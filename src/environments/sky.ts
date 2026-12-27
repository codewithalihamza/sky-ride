import * as THREE from 'three';
import { createClouds } from './clouds';
import { createIslands } from './islands';
import { createMountains, createSkyline } from './landmarks';
import { createTraffic } from './traffic';
import { mat, mesh } from '../rendering/materials';

export interface SkyEnvironment {
  group: THREE.Group;
  update: (time: number, distance: number) => void;
  setMotion: (enabled: boolean) => void;
}

function createGradient(scene: THREE.Scene): void {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(250, 24, 12),
    new THREE.ShaderMaterial({
      uniforms: { skyTint: { value: new THREE.Vector3(1, 1, 1) } },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform vec3 skyTint; varying vec3 vPos;
      void main(){float h=normalize(vPos).y;
      vec3 warm=vec3(.93,.85,.69),horizon=vec3(.42,.72,.82),top=vec3(.13,.40,.65);
      vec3 c=mix(warm,horizon,smoothstep(-.24,.07,h));
      c=mix(c,top,smoothstep(.015,.54,h));
      float sun=pow(max(0.,dot(normalize(vPos),normalize(vec3(-.45,.34,-.8)))),26.);
      c+=vec3(1.,.73,.4)*sun*.34;
      gl_FragColor=vec4(c*skyTint,1.);}`,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);
}

function createBridges(group: THREE.Group): void {
  const wood = mat(0xb8895e);
  const cable = mat(0xd7cfaf, 0.6, 0.2);
  for (const [side, z, length] of [
    [-1, -46, 7],
    [1, -69, 5],
    [-1, -103, 7],
  ]) {
    const direction = Number(side);
    for (let i = 0; i < Number(length) * 3; i++) {
      const x = direction * (4.6 + i * 0.34);
      const h = -1.5 - Math.sin((i / (Number(length) * 3)) * Math.PI) * 0.8;
      const plank = mesh(
        new THREE.BoxGeometry(0.31, 0.15, 1.15),
        wood,
        group,
        x,
        h,
        Number(z),
      );
      plank.rotation.z =
        direction * Math.sin((i / (Number(length) * 3)) * Math.PI) * 0.13;
    }
    for (const dz of [-0.54, 0.54]) {
      const rail = mesh(
        new THREE.CylinderGeometry(0.04, 0.04, Number(length), 6),
        cable,
        group,
        direction * (4.6 + Number(length) / 2),
        -0.55,
        Number(z) + dz,
      );
      rail.rotation.z = Math.PI / 2;
    }
  }
}

export function createSky(scene: THREE.Scene): SkyEnvironment {
  scene.background = new THREE.Color(0x8bc7dd);
  scene.fog = new THREE.FogExp2(0x90c5cd, 0.0052);
  createGradient(scene);
  scene.add(new THREE.AmbientLight(0xe5f2ec, 0.34));
  scene.add(new THREE.HemisphereLight(0xc6f1fa, 0x816b5e, 1.25));
  const sun = new THREE.DirectionalLight(0xffdfa8, 2.1);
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
  const fill = new THREE.DirectionalLight(0x8ee9f6, 0.55);
  fill.position.set(22, 10, -5);
  scene.add(fill);
  const group = new THREE.Group();
  scene.add(group);
  const updateClouds = createClouds(group);
  createMountains(group);
  createSkyline(group);
  const updateIslands = createIslands(group);
  const updateTraffic = createTraffic(group);
  createBridges(group);
  let motionEnabled = true;
  return {
    group,
    setMotion: (enabled) => {
      motionEnabled = enabled;
    },
    update: (time, distance) => {
      if (motionEnabled) {
        updateClouds(time);
        updateIslands(time, distance, motionEnabled);
        updateTraffic(time);
      }
    },
  };
}
