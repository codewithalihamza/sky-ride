import * as THREE from 'three';

const screen = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const filter = `
  uniform sampler2D source;
  uniform vec2 pixel;
  varying vec2 vUv;
  vec3 bright(vec2 uv) {
    vec3 color = texture2D(source, uv).rgb;
    float intensity = max(max(color.r,color.g),color.b);
    return color * smoothstep(1.35,2.4,intensity);
  }
  void main() {
    gl_FragColor = vec4(.25 * (bright(vUv+pixel)+bright(vUv-pixel)
      +bright(vUv+vec2(pixel.x,-pixel.y))+bright(vUv+vec2(-pixel.x,pixel.y))),1.0);
  }`;

const blur = `
  uniform sampler2D source;
  uniform vec2 stepUv;
  varying vec2 vUv;
  void main() {
    vec3 result = texture2D(source,vUv).rgb*.227027;
    result += .316216 * (texture2D(source,vUv+stepUv*1.384615).rgb + texture2D(source,vUv-stepUv*1.384615).rgb);
    result += .070270 * (texture2D(source,vUv+stepUv*3.230769).rgb + texture2D(source,vUv-stepUv*3.230769).rgb);
    gl_FragColor=vec4(result,1.0);
  }`;

const compose = `
  uniform sampler2D source;
  uniform sampler2D glowTexture;
  uniform float saturation;
  uniform float contrast;
  varying vec2 vUv;
  void main() {
    vec3 color = texture2D(source,vUv).rgb + min(texture2D(glowTexture,vUv).rgb,vec3(1.35))*.22;
    float gray = dot(color, vec3(.2126,.7152,.0722));
    color = max(vec3(0.),mix(vec3(gray),color,saturation));
    color = pow(color,vec3(contrast));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// The main scene is drawn once. Only the low-resolution highlight buffers are blurred.
export class CinematicFinish {
  private readonly main = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
  });
  private readonly ping = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  private readonly pong = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
  });
  private readonly passScene = new THREE.Scene();
  private readonly passCamera = new THREE.Camera();
  private readonly geometry = new THREE.PlaneGeometry(2, 2);
  private readonly filter = this.pass(filter, {
    source: { value: this.main.texture },
    pixel: { value: new THREE.Vector2() },
  });
  private readonly blur = this.pass(blur, {
    source: { value: this.ping.texture },
    stepUv: { value: new THREE.Vector2() },
  });
  private readonly compose = this.pass(compose, {
    source: { value: this.main.texture },
    glowTexture: { value: this.ping.texture },
    saturation: { value: 1.04 },
    contrast: { value: 1.025 },
  });
  private readonly quad = new THREE.Mesh(this.geometry, this.filter);
  private readonly size = new THREE.Vector2();

  constructor(renderer: THREE.WebGLRenderer) {
    this.main.samples = Math.min(2, renderer.capabilities.maxSamples);
    this.quad.frustumCulled = false;
    this.passScene.add(this.quad);
  }

  private pass(
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform>,
  ): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      vertexShader: screen,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
  }

  grade(saturation: number, contrast: number): void {
    this.compose.uniforms.saturation.value = saturation;
    this.compose.uniforms.contrast.value = contrast;
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void {
    renderer.getDrawingBufferSize(this.size);
    const { x: width, y: height } = this.size;
    const bw = Math.max(1, Math.min(192, Math.round(width / 4)));
    const bh = Math.max(1, Math.min(384, Math.round(height / 4)));
    this.main.setSize(width, height);
    this.ping.setSize(bw, bh);
    this.pong.setSize(bw, bh);
    this.filter.uniforms.pixel.value.set(1.25 / width, 1.25 / height);
    const oldTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.main);
    renderer.render(scene, camera);
    const shadowUpdates = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    this.quad.material = this.filter;
    renderer.setRenderTarget(this.ping);
    renderer.render(this.passScene, this.passCamera);
    this.quad.material = this.blur;
    this.blur.uniforms.source.value = this.ping.texture;
    this.blur.uniforms.stepUv.value.set(1 / bw, 0);
    renderer.setRenderTarget(this.pong);
    renderer.render(this.passScene, this.passCamera);
    this.blur.uniforms.source.value = this.pong.texture;
    this.blur.uniforms.stepUv.value.set(0, 1 / bh);
    renderer.setRenderTarget(this.ping);
    renderer.render(this.passScene, this.passCamera);
    this.quad.material = this.compose;
    renderer.setRenderTarget(oldTarget);
    renderer.render(this.passScene, this.passCamera);
    renderer.shadowMap.autoUpdate = shadowUpdates;
  }

  dispose(): void {
    this.main.dispose();
    this.ping.dispose();
    this.pong.dispose();
    this.filter.dispose();
    this.blur.dispose();
    this.compose.dispose();
    this.geometry.dispose();
  }
}
