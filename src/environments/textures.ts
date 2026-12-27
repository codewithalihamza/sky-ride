import * as THREE from 'three';

function random(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function grassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#78b84a';
  context.fillRect(0, 0, 256, 256);
  const next = random(71243);
  const colors = ['#a4cf62', '#4d9a42', '#c1da7d', '#6cae4a', '#84c458'];
  for (let i = 0; i < 8500; i++) {
    const x = next() * 256;
    const y = next() * 256;
    context.strokeStyle = colors[Math.floor(next() * colors.length)];
    context.lineWidth = 0.6 + next() * 1.4;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (next() - 0.5) * 3, y - 1 - next() * 4);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function cloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.83)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.67)');
  gradient.addColorStop(0.72, 'rgba(255,255,255,0.25)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
