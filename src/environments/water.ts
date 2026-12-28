import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const WATER_REFLECTION_LAYER = 2;

export function riverSurface(
  width: number,
  color: number,
  horizon: THREE.Color,
): Reflector & { material: THREE.ShaderMaterial } {
  const water = new Reflector(new THREE.PlaneGeometry(width, 190), {
    textureWidth: 256,
    textureHeight: 192,
    multisample: 0,
    clipBias: 0.002,
    color,
    shader: {
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          tDiffuse: { value: null },
          color: { value: new THREE.Color() },
          textureMatrix: { value: new THREE.Matrix4() },
          clock: { value: 0 },
          useReflection: { value: 0 },
          horizon: { value: horizon },
        },
      ]),
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 reflected;
        varying vec3 waterPosition;
        #include <fog_pars_vertex>
        void main(){
          reflected=textureMatrix*vec4(position,1.);
          waterPosition=(modelMatrix*vec4(position,1.)).xyz;
          vec4 mvPosition=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec3 color;
        uniform vec3 horizon;
        uniform float clock;
        uniform float useReflection;
        varying vec4 reflected;
        varying vec3 waterPosition;
        #include <fog_pars_fragment>
        void main(){
          vec2 p=waterPosition.xz;
          float a=sin(p.x*1.77+p.y*.43+clock*1.55);
          float b=sin(p.y*1.64-p.x*.81+clock*2.47);
          vec3 normal=normalize(vec3(a*.093+b*.035,1.,b*.105+a*.038));
          vec3 view=normalize(cameraPosition-waterPosition);
          float fresnel=.10+.67*pow(1.-clamp(dot(view,normal),0.,1.),3.4);
          vec3 light=normalize(vec3(-.36,.68,-.63));
          float glint=pow(max(dot(normal,normalize(light+view)),0.),45.);
          vec3 reflectedColor=horizon*.58;
          if(useReflection>.5 && reflected.w>0.){
            vec2 uv=reflected.xy/reflected.w+normal.xz*.028;
            vec2 edge=smoothstep(vec2(0.),vec2(.07),uv)*smoothstep(vec2(0.),vec2(.07),1.-uv);
            reflectedColor=mix(reflectedColor,texture2D(tDiffuse,clamp(uv,0.,1.)).rgb,edge.x*edge.y*.85);
          }
          float riffle=pow(max(0.,a*b),6.)*.074;
          vec3 result=mix(color*(1.04+a*.12),reflectedColor,fresnel)+vec3(1.,.88,.65)*(glint*.38+riffle);
          gl_FragColor=vec4(result,1.);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  }) as Reflector & { material: THREE.ShaderMaterial };
  water.material.fog = true;
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -9.77, -66);
  water.userData.water = true;
  const drawReflection = water.onBeforeRender;
  const getCamera = water.getReflectionCamera.bind(water);
  water.getReflectionCamera = (camera) => {
    const mirrored = getCamera(camera);
    mirrored.layers.set(WATER_REFLECTION_LAYER);
    return mirrored;
  };
  let frames = 0;
  water.onBeforeRender = (
    renderer,
    scene,
    camera,
    geometry,
    material,
    group,
  ) => {
    if (
      !water.userData.reflections ||
      camera.position.y <= water.position.y ||
      !renderer.extensions.has('EXT_color_buffer_float')
    ) {
      water.material.uniforms.useReflection.value = 0;
      frames = 0;
      return;
    }
    if (frames++ % 4 === 0)
      drawReflection.call(
        water,
        renderer,
        scene,
        camera,
        geometry,
        material,
        group,
      );
    water.material.uniforms.useReflection.value = 1;
  };
  return water;
}

export function waterfallSurface(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        clock: { value: 0 },
        color: { value: new THREE.Color(color) },
      },
    ]),
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){
        vUv=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float clock; uniform vec3 color; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        float streak=sin(vUv.x*54.+sin(vUv.y*11.+clock*2.4)*.64);
        float ripple=sin(vUv.y*37.+clock*12.+vUv.x*2.5);
        float edge=smoothstep(0.,.12,vUv.x)*smoothstep(0.,.12,1.-vUv.x);
        vec3 lit=color*(.55+.35*streak+.16*ripple);
        lit+=vec3(.51,.88,.93)*smoothstep(.45,1.,streak)*.42;
        lit+=vec3(.68,.87,1.)*(1.-smoothstep(.02,.22,vUv.y+.036*ripple))*(.65+.27*streak);
 gl_FragColor=vec4(lit,edge*(.71+.15*streak));
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
