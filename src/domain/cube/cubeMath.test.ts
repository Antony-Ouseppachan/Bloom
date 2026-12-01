import { describe, it, expect } from 'vitest';
import { clampPitch, nearestFace, shortestAngleDelta } from './cubeMath';

describe('cubeMath', () => {
  it('clamps pitch to [-90, 90]', () => {
    expect(clampPitch(120)).toBe(90);
    expect(clampPitch(-110)).toBe(-90);
    expect(clampPitch(25)).toBe(25);
  });

  it('finds the nearest face for each cardinal orientation', () => {
    expect(nearestFace(0, 0)).toBe('man-matters');
    expect(nearestFace(-90, 0)).toBe('be-bodywise');
    expect(nearestFace(180, 0)).toBe('little-joys');
    expect(nearestFace(90, 0)).toBe('root-labs');
    expect(nearestFace(0, -90)).toBe('bloom');
    expect(nearestFace(0, 90)).toBe('how');
  });

  it('snaps cleanly across 360-degree boundaries', () => {
    expect(nearestFace(270, 0)).toBe('be-bodywise');
    expect(nearestFace(-270, 0)).toBe('root-labs');
    expect(nearestFace(20, -12)).toBe('man-matters');
  });

  it('computes shortest angle delta', () => {
    expect(shortestAngleDelta(350, 10)).toBe(20);
    expect(shortestAngleDelta(10, 350)).toBe(-20);
  });
});
