import * as THREE from 'three';
import { updateCamera } from '../src/camera/follow';
import { collidesWithObstacle } from '../src/gameplay/rules';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTROLS,
  normalizeControls,
  resolveFrameRate,
} from '../src/config/controls';
import { createRider } from '../src/entities/rider';
import { animateRider } from '../src/animations/motion';

describe('mobile control preferences and rider stability', () => {
  it('normalizes old and malformed preferences to safe offline defaults', () => {
    expect(normalizeControls({})).toEqual(DEFAULT_CONTROLS);
    expect(
      normalizeControls({
        controlMode: 'bad',
        buttonSize: Infinity,
        buttonOpacity: NaN,
        frameRate: 120,
      }),
    ).toEqual(DEFAULT_CONTROLS);
    expect(
      normalizeControls({
        controlMode: 'buttons',
        buttonSize: 500,
        buttonOpacity: -1,
        frameRate: '30',
        swipeSensitivity: 'high',
      }),
    ).toEqual({
      controlMode: 'buttons',
      buttonSize: 72,
      buttonOpacity: 0.3,
      frameRate: '30',
      swipeSensitivity: 'high',
    });
  });
  it('checks the interpolated lane instead of teleporting collision to the destination', () => {
    expect(collidesWithObstacle(0, 0, 0.2, false, false)).toBe(true);
    expect(collidesWithObstacle(0, 1, 0.2, false, false)).toBe(false);
    expect(collidesWithObstacle(0, 1, 0.8, false, false)).toBe(true);
  });
  it('selects a conservative automatic frame cap on smaller devices', () => {
    expect(resolveFrameRate('auto', 4, 4)).toBe(30);
    expect(resolveFrameRate('auto', 8, 2)).toBe(30);
    expect(resolveFrameRate('auto', 8, 8)).toBe(60);
    expect(resolveFrameRate('60', 4, 2)).toBe(60);
    expect(resolveFrameRate('30', 8, 8)).toBe(30);
  });
  it('keeps the rider facing forward and the camera below the underside', () => {
    const rig = createRider(0);
    const camera = new THREE.PerspectiveCamera(58);
    for (let i = 0; i < 180; i++) {
      animateRider(rig, 0, -1.58, -1, i / 60, 1 / 60, 0, 'hoverboarding');
      updateCamera(camera, 0, -1.58, 1 / 60, 13, -1);
    }
    expect(
      new THREE.Vector3(0, 0, 1).applyEuler(rig.group.rotation).z,
    ).toBeLessThan(-0.99);
    expect(camera.position.y).toBeLessThan(-5);
  });
  it('rests both boot soles on the deck instead of floating above it', () => {
    const rig = createRider(0);
    const expected = new THREE.Vector3();
    const actual = new THREE.Vector3();
    for (const action of [
      'hoverboarding',
      'jumping',
      'landing',
      'ducking',
      'lean-left',
      'gravity-switch',
      'victory',
    ] as const) {
      for (let frame = 0; frame < 30; frame++) {
        animateRider(
          rig,
          0,
          0,
          action === 'gravity-switch' ? -1 : 1,
          frame / 60,
          1 / 60,
          1.4,
          action,
        );
        rig.group.updateMatrixWorld(true);
        for (const leg of rig.legs) {
          leg.ankle.getWorldPosition(actual);
          rig.boardRoot.worldToLocal(actual);
          expected.set(leg.deckX, 0.36, leg.deckZ);
          expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
          expect(
            leg.hip.rotation.x + leg.knee.rotation.x + leg.ankle.rotation.x,
          ).toBeCloseTo(0);
        }
      }
    }
  });
  it('keeps duck height bounded and the jumping board attached', () => {
    const rig = createRider(0);
    for (let i = 0; i < 120; i++)
      animateRider(rig, 0, 0, 1, i / 60, 1 / 60, 0, 'ducking');
    expect(Math.abs(rig.group.position.y)).toBeLessThan(0.04);
    expect(rig.torso.position.y).toBeLessThan(1.4);
    expect(rig.head.position.y).toBeLessThan(1.85);
    for (let i = 0; i < 60; i++)
      animateRider(rig, 0, 1.5, 1, i / 60, 1 / 60, 0, 'jumping');
    expect(Math.abs(rig.boardRoot.position.y)).toBeLessThan(0.1);
    rig.board.geometry.computeBoundingBox();
    const bounds = rig.board.geometry.boundingBox!;
    expect(bounds.max.z - bounds.min.z).toBeGreaterThan(2);
    expect(bounds.max.y - bounds.min.y).toBeLessThan(0.3);
  });
});
