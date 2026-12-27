import * as THREE from 'three';

export type TrailSystem = ((x: number, y: number, dt: number) => void) & {
  setQuality: (ratio: number) => void;
  dispose: () => void;
};

export interface BurstSystem {
  (x: number, y: number, z: number, color: number, dt: number): void;
  setQuality: (ratio: number) => void;
  dispose: () => void;
}

export function createTrail(scene: THREE.Scene): TrailSystem {
  const geometry = new THREE.SphereGeometry(0.12, 6, 5);
  const material = new THREE.MeshBasicMaterial({
    color: 0x75fff2,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  const pool = Array.from({ length: 28 }, () => {
    const object = new THREE.Mesh(geometry, material);
    object.visible = false;
    scene.add(object);
    return { object, life: 0 };
  });
  let cursor = 0;
  let timer = 0;
  let activeCount = pool.length;
  const effect = ((x: number, y: number, dt: number) => {
    timer += dt;
    if (timer > 0.045) {
      timer = 0;
      const p = pool[cursor++ % activeCount]!;
      p.object.position.set(x, y, 0.7);
      p.object.scale.setScalar(1);
      p.object.visible = true;
      p.life = 0.36;
    }
    for (let i = 0; i < activeCount; i++) {
      const p = pool[i]!;
      if (p.life <= 0) continue;
      p.life -= dt;
      p.object.position.z += dt * 8;
      p.object.scale.setScalar(Math.max(0.02, p.life * 2));
      if (p.life <= 0) p.object.visible = false;
    }
  }) as TrailSystem;
  effect.setQuality = (ratio) => {
    activeCount = Math.max(4, Math.floor(pool.length * ratio));
    cursor %= activeCount;
    for (let i = activeCount; i < pool.length; i++) {
      pool[i]!.life = 0;
      pool[i]!.object.visible = false;
    }
  };
  effect.dispose = () => {
    for (const particle of pool) scene.remove(particle.object);
    geometry.dispose();
    material.dispose();
  };
  return effect;
}

export function createBursts(scene: THREE.Scene): BurstSystem {
  const geometry = new THREE.SphereGeometry(0.065, 5, 4);
  const colors = [0xffd866, 0x72fff0, 0xff78ba, 0xa8ff86];
  const materials = colors.map(
    (color) => new THREE.MeshBasicMaterial({ color }),
  );
  const particles = Array.from({ length: 72 }, () => {
    const object = new THREE.Mesh(geometry, materials[0]!);
    object.visible = false;
    scene.add(object);
    return { object, life: 0, vx: 0, vy: 0, vz: 0 };
  });
  let cursor = 0;
  let activeCount = particles.length;
  const effect = ((
    x: number,
    y: number,
    z: number,
    color: number,
    dt: number,
  ) => {
    if (dt < 0) {
      const material = materials[color % materials.length]!;
      const burstCount = Math.max(4, Math.floor(activeCount / 8));
      for (let i = 0; i < burstCount; i++) {
        const particle = particles[cursor++ % activeCount]!;
        particle.object.material = material;
        particle.object.position.set(x, y, z);
        particle.object.visible = true;
        particle.life = 0.48;
        const angle = (i / burstCount) * Math.PI * 2;
        particle.vx = Math.cos(angle) * (1 + (i % 3) * 0.35);
        particle.vy = 1.4 + (i % 4) * 0.25;
        particle.vz = Math.sin(angle) * 1.5;
      }
      return;
    }
    for (let i = 0; i < activeCount; i++) {
      const particle = particles[i]!;
      if (particle.life <= 0) continue;
      particle.life -= dt;
      particle.vy -= dt * 2.4;
      particle.object.position.x += particle.vx * dt;
      particle.object.position.y += particle.vy * dt;
      particle.object.position.z += particle.vz * dt;
      particle.object.scale.setScalar(Math.max(0.01, particle.life * 1.8));
      if (particle.life <= 0) particle.object.visible = false;
    }
  }) as BurstSystem;
  effect.setQuality = (ratio) => {
    activeCount = Math.max(16, Math.floor(particles.length * ratio));
    cursor %= activeCount;
    for (let i = activeCount; i < particles.length; i++) {
      particles[i]!.life = 0;
      particles[i]!.object.visible = false;
    }
  };
  effect.dispose = () => {
    for (const particle of particles) scene.remove(particle.object);
    geometry.dispose();
    materials.forEach((material) => material.dispose());
  };
  return effect;
}
