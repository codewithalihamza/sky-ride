import * as THREE from 'three';
import type { EnvironmentConfig } from '../environments/config';

export function environmentLighting(
  config: EnvironmentConfig,
): THREE.DataTexture {
  const width = 64;
  const height = 32;
  const pixels = new Uint16Array(width * height * 4);
  const ground = new THREE.Color(config.hemisphereGround).multiplyScalar(0.17);
  const horizon = new THREE.Color(...config.horizon).multiplyScalar(0.71);
  const sky = new THREE.Color(...config.sky).multiplyScalar(0.78);
  const sunlight = new THREE.Color(config.keyColor).multiplyScalar(3.2);
  const sun = new THREE.Vector3(-0.45, 0.52, -0.8).normalize();
  const color = new THREE.Color();
  for (let y = 0; y < height; y++) {
    const elevation = (y / height - 0.5) * Math.PI;
    const up = Math.sin(elevation);
    const horizontal = Math.cos(elevation);
    for (let x = 0; x < width; x++) {
      const angle = (x / width - 0.5) * Math.PI * 2;
      const ray =
        Math.cos(angle) * horizontal * sun.x +
        up * sun.y +
        Math.sin(angle) * horizontal * sun.z;
      if (up < 0) color.copy(horizon).lerp(ground, Math.sqrt(-up));
      else color.copy(horizon).lerp(sky, Math.sqrt(up));
      const halo = Math.pow(Math.max(0, ray), 36);
      color.r += sunlight.r * halo;
      color.g += sunlight.g * halo;
      color.b += sunlight.b * halo;
      const index = (y * width + x) * 4;
      pixels[index] = THREE.DataUtils.toHalfFloat(color.r);
      pixels[index + 1] = THREE.DataUtils.toHalfFloat(color.g);
      pixels[index + 2] = THREE.DataUtils.toHalfFloat(color.b);
      pixels[index + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const map = new THREE.DataTexture(
    pixels,
    width,
    height,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function createContactShadow(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: { opacity: { value: 0.34 } },
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
      uniform float opacity;
      void main() {
        float r=length(vUv*2.-1.);
        float a=pow(max(0.,1.-r),2.)*opacity;
        gl_FragColor=vec4(.032,.052,.072,a);
        #include <colorspace_fragment>
      }`,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 3.8), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.visible = false;
  return shadow;
}
