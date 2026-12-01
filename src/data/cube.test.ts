import { describe, it, expect } from 'vitest';
import { CUBE_FACES, validateCubeConfig } from './cube';

describe('cube config validation', () => {
  it('validates all 6 cube faces with Root Labs marked coming-soon', () => {
    expect(CUBE_FACES).toHaveLength(6);
    const rootLabs = CUBE_FACES.find((f) => f.id === 'root-labs');
    expect(rootLabs?.status).toBe('coming-soon');
  });

  it('throws a clear error when cube config is invalid', () => {
    expect(() => validateCubeConfig([])).toThrow(/Invalid cube config/);
  });
});
