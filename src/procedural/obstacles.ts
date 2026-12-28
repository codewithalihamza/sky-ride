import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ObstacleKind } from '../types/game';

// Bake paint into the shared model so every assembly needs one draw.
export function roadObstacle(kind: ObstacleKind) {
  const parts: T.BufferGeometry[] = [];
  const paint = (geometry: T.BufferGeometry, color: number) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    const c = new T.Color(color);
    const colors = new T.BufferAttribute(
      new Float32Array(g.attributes.position.count * 3),
      3,
    );
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b);
    parts.push(g.setAttribute('color', colors));
  };
  const box = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) => paint(new T.BoxGeometry(w, h, d).rotateZ(angle).translate(x, y, z), c);
  const axle = (
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
  ) =>
    paint(
      new T.CylinderGeometry(r, r, w, 12)
        .rotateZ(Math.PI / 2)
        .translate(x, y, z),
      c,
    );
  const black = 0x20283c,
    amber = 0xffae19,
    white = 0xfff6db,
    red = 0xf23932;
  const stripe = (y: number, z: number) => {
    box(white, 0, y, z, 1.82, 0.34, 0.16);
    for (let i = -2; i <= 2; i++)
      box(red, i * 0.34, y, z + 0.084, 0.18, 0.35, 0.015, -0.42);
  };
  if (kind === 'bridge-gap') {
    for (const z of [-1.5, 1.5]) {
      box(black, 0, 0.08, z, 1.94, 0.15, 0.24);
      for (let i = -3; i <= 3; i++)
        box(amber, i * 0.28, 0.16, z, 0.16, 0.03, 0.24);
    }
  } else if (kind === 'low-barrier' || kind === 'high-barrier') {
    const h = kind === 'low-barrier' ? 1.19 : 3.48;
    for (const x of [-0.84, 0.84]) {
      box(black, x, 0.09, 0, 0.28, 0.18, 0.64);
      box(amber, x, h / 2, 0, 0.11, h, 0.14);
      box(red, x, h + 0.23, 0, 0.13, 0.13, 0.14);
    }
    stripe(h, 0.08);
  } else if (kind === 'log') {
    axle(0x76422c, 0, 0.69, 0, 0.69, 1.94);
    for (const x of [-0.98, 0.98]) axle(0xffbd74, x, 0.69, 0, 0.54, 0.03);
    for (const x of [-0.51, 0.31])
      box(0x945233, x, 1.28, 0.08, 0.16, 0.46, 0.17, x);
  } else if (kind === 'boulder') {
    paint(
      new T.DodecahedronGeometry(0.88)
        .scale(0.92, 1.21, 0.83)
        .translate(-0.1, 0.86, 0),
      0x665674,
    );
    paint(
      new T.IcosahedronGeometry(0.43).translate(0.54, 0.34, 0.34),
      0xb49581,
    );
  } else {
    const loader = kind === 'loader',
      body = loader ? amber : 0xff513b;
    box(body, 0, 0.72, 0, 1.55, 0.84, 2);
    box(body, 0, 1.46, -0.18, 1.45, 0.86, 1.58);
    box(0x214869, 0, 1.49, 0.62, 1.28, 0.56, 0.05);
    box(white, 0, 1.93, -0.18, 1.52, 0.09, 1.65);
    box(black, 0, 0.46, 1, 0.98, 0.25, 0.09);
    for (const side of [-1, 1]) {
      box(0x255074, side * 0.73, 1.5, -0.18, 0.04, 0.52, 1.36);
      box(white, side * 0.56, 0.87, 1, 0.32, 0.17, 0.09);
      for (const z of [-0.63, 0.63]) {
        axle(black, side * 0.76, 0.35, z, 0.35, 0.26);
        axle(body, side * 0.9, 0.35, z, 0.18, 0.04);
      }
      if (loader) box(amber, side * 0.77, 0.8, 0.87, 0.14, 1.12, 0.19);
    }
    if (loader) {
      box(amber, 0, 2.08, 0, 0.24, 0.22, 0.25);
      box(black, 0, 0.36, 1.14, 1.94, 0.64, 0.22);
      stripe(0.43, 1.27);
    }
  }
  const result = mergeGeometries(parts)!;
  for (const part of parts) part.dispose();
  if (kind === 'van' || kind === 'loader' || kind === 'boulder')
    result.scale(1, 1.34, 1);
  return result;
}
