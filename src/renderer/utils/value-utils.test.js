import { describe, expect, it } from 'vitest';

import {
  fuckOffUtf8Bom,
  getGameVersion,
  getNumber,
  getValidValue,
  replaceStack,
  safeUndefinedCheck,
  safelyGetObjectEntry,
  toLowerCase,
} from '@/renderer/utils/value-utils';

describe('getNumber', () => {
  it('parses numeric strings', () => {
    expect(getNumber('42')).toBe(42);
  });

  it('keeps non-numeric values untouched', () => {
    expect(getNumber('abc')).toBe('abc');
  });
});

describe('getValidValue', () => {
  it('returns the number within range', () => {
    expect(getValidValue('5', 0, 10, 1)).toBe(5);
  });

  it('falls back to default when out of range', () => {
    expect(getValidValue(11, 0, 10, 1)).toBe(1);
  });
});

describe('getGameVersion', () => {
  it('formats integer versions with one decimal', () => {
    expect(getGameVersion(1000)).toBe('1.0');
  });

  it('defaults to 0.001 when empty', () => {
    expect(getGameVersion(undefined)).toBe('0.001');
  });
});

describe('replaceStack', () => {
  it('replaces the path with the split marker', () => {
    expect(replaceStack('/a/b/c.js', '/a/b', '#')).toBe('#/c.js');
  });

  it('returns the stack untouched without a path', () => {
    expect(replaceStack('foo', '')).toBe('foo');
  });
});

describe('safelyGetObjectEntry', () => {
  it('resolves nested entries', () => {
    expect(safelyGetObjectEntry({ a: { b: 1 } }, 'a.b')).toBe(1);
  });

  it('returns undefined for missing paths', () => {
    expect(safelyGetObjectEntry({ a: 1 }, 'a.b.c')).toBeUndefined();
  });
});

describe('misc helpers', () => {
  it('strips a utf8 bom', () => {
    expect(fuckOffUtf8Bom('\uFEFFhi')).toBe('hi');
  });

  it('lowercases strings only', () => {
    expect(toLowerCase('AbC')).toBe('abc');
    expect(toLowerCase(7)).toBe(7);
  });

  it('only replaces undefined', () => {
    expect(safeUndefinedCheck(undefined, 'd')).toBe('d');
    expect(safeUndefinedCheck(null, 'd')).toBeNull();
  });
});
