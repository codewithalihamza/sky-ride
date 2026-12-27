import * as THREE from 'three';
import { cloudTexture } from './textures';

export function createClouds(parent: THREE.Group): (time: number) => void {
  const cloudGeometry = new THREE.SphereGeometry(1, 12, 8);
  const material = new THREE.MeshLambertMaterial({ color: 0xf6faf6 });
  const count = 480;
  const clouds = new THREE.InstancedMesh(cloudGeometry, material, count);
  clouds.userData.qualityMaxInstances = count;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const band = Math.floor(i / 8);
    const p = (i % 8) / 8;
    const z = -7 - (band % 30) * 6.4 - p * 3;
    const x = (((band * 37) % 19) - 9) * 4.2 + (p - 0.5) * 8;
    const y = -8.6 + Math.sin(band * 3.1) * 0.8 + p * 0.25;
    dummy.position.set(x, y, z);
    dummy.scale.set(3.4 + p * 1.8, 1.1 + (i % 3) * 0.25, 2.8 + (i % 4) * 0.55);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  }
  clouds.instanceMatrix.needsUpdate = true;
  clouds.frustumCulled = false;
  parent.add(clouds);
  const wisps = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: cloudTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      side: THREE.DoubleSide,
      fog: true,
    }),
    160,
  );
  wisps.userData.qualityMaxInstances = 160;
  for (let i = 0; i < 160; i++) {
    const x = (((i * 73) % 37) - 18) * 2.5;
    const z = -12 - ((i * 31) % 65) * 2.8;
    dummy.position.set(x, -6.8 + Math.sin(i * 1.7) * 1.2, z);
    dummy.scale.set(7 + (i % 6), 2.5 + (i % 4), 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    wisps.setMatrixAt(i, dummy.matrix);
  }
  wisps.instanceMatrix.needsUpdate = true;
  wisps.frustumCulled = false;
  parent.add(wisps);
  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(310, 230),
    new THREE.ShaderMaterial({
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uQuality: { value: 0.72 } },
      vertexShader:
        'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec2 vUv; uniform float uTime;uniform float uQuality;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){vec2 p=vUv*vec2(22.,16.)+vec2(uTime*.008,0.);float n=noise(p);if(uQuality>.6)n=n*.55+noise(p*2.)*.3+noise(p*4.)*.15;vec3 c=mix(vec3(.69,.81,.86),vec3(.96,.98,.95),smoothstep(.22,.73,n));gl_FragColor=vec4(c,1.);}`,
    }),
  );
  haze.rotation.x = -Math.PI / 2;
  haze.position.set(0, -11.8, -95);
  parent.add(haze);
  return (time) => {
    (haze.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
  };
}
