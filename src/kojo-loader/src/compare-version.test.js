import { describe, expect, it } from 'vitest';

const compareVersion = require('./compare-version');

describe('compare-version', () => {
  it('compares segment by segment', () => {
    expect(compareVersion('1.2.3', '1.2.4')).toBeLessThan(0);
    expect(compareVersion('1.2.4', '1.2.3')).toBeGreaterThan(0);
    expect(compareVersion('1.2.3', '1.2.3')).toBe(0);
  });

  it('pads missing segments with zero', () => {
    expect(compareVersion('1.2', '1.2.0')).toBe(0);
    expect(compareVersion('1.2.1', '1.2')).toBeGreaterThan(0);
  });

  it('compares numerically, not lexically', () => {
    expect(compareVersion('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareVersion('2', '1.9.9')).toBeGreaterThan(0);
  });

  it('accepts non-string input', () => {
    expect(compareVersion(1.5, '1.5')).toBe(0);
    expect(compareVersion(2, '1.9.9')).toBeGreaterThan(0);
  });
});
