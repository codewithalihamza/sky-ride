import * as THREE from 'three';
export function createTrail(
  scene: THREE.Scene,
): (x: number, y: number, dt: number) => void {
  const geometry = new THREE.SphereGeometry(0.12, 6, 5),
    material = new THREE.MeshBasicMaterial({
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
  let cursor = 0,
    timer = 0;
  return (x, y, dt) => {
    timer += dt;
    if (timer > 0.045) {
      timer = 0;
      const p = pool[cursor++ % pool.length];
      p.object.position.set(x, y, 0.7);
      p.object.scale.setScalar(1);
      p.object.visible = true;
      p.life = 0.36;
    }
    for (const p of pool)
      if (p.life > 0) {
        p.life -= dt;
        p.object.position.z += dt * 8;
        p.object.scale.setScalar(Math.max(0.02, p.life * 2));
        if (p.life <= 0) p.object.visible = false;
      }
  };
}

export function createBursts(
  scene: THREE.Scene,
): (x: number, y: number, z: number, color: number, dt: number) => void {
  const geometry = new THREE.SphereGeometry(0.065, 5, 4);
  const colors = [0xffd866, 0x72fff0, 0xff78ba, 0xa8ff86];
  const materials = colors.map(
    (color) => new THREE.MeshBasicMaterial({ color }),
  );
  const particles = Array.from({ length: 72 }, () => {
    const object = new THREE.Mesh(geometry, materials[0]);
    object.visible = false;
    scene.add(object);
    return { object, life: 0, vx: 0, vy: 0, vz: 0 };
  });
  let cursor = 0;
  return (x, y, z, color, dt) => {
    if (dt < 0) {
      const material = materials[color % materials.length];
      for (let i = 0; i < 9; i++) {
        const particle = particles[cursor++ % particles.length];
        particle.object.material = material;
        particle.object.position.set(x, y, z);
        particle.object.visible = true;
        particle.life = 0.48;
        const angle = (i / 9) * Math.PI * 2;
        particle.vx = Math.cos(angle) * (1 + (i % 3) * 0.35);
        particle.vy = 1.4 + (i % 4) * 0.25;
        particle.vz = Math.sin(angle) * 1.5;
      }
      return;
    }
    for (const particle of particles)
      if (particle.life > 0) {
        particle.life -= dt;
        particle.vy -= dt * 2.4;
        particle.object.position.x += particle.vx * dt;
        particle.object.position.y += particle.vy * dt;
        particle.object.position.z += particle.vz * dt;
        particle.object.scale.setScalar(Math.max(0.01, particle.life * 1.8));
        if (particle.life <= 0) particle.object.visible = false;
      }
  };
}
