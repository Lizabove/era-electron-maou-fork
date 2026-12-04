import { describe, expect, it } from 'vitest';

import parseDataFile from '@/era/static-file-utils';

describe('parseDataFile (csv)', () => {
  it('parses numbers and trims whitespace', () => {
    expect(parseDataFile('1, foo\n2,bar', 'csv', 'gamebase')).toEqual([
      [1, 'foo'],
      [2, 'bar'],
    ]);
  });

  it('strips trailing comments', () => {
    expect(parseDataFile('1,foo;ignore me', 'csv', 'gamebase')).toEqual([
      [1, 'foo'],
    ]);
  });

  it('keeps all columns for chara tables', () => {
    expect(parseDataFile('1,foo,extra,more', 'csv', 'chara')).toEqual([
      [1, 'foo', 'extra', 'more'],
    ]);
  });

  it('splices to two columns for normal tables', () => {
    expect(parseDataFile('1,foo,extra,more', 'csv', 'gamebase')).toEqual([
      [1, 'foo'],
    ]);
  });
});

describe('parseDataFile (json)', () => {
  it('maps chara objects to rows', () => {
    expect(
      parseDataFile('{"0":{"name":"Era","age":18}}', 'json', 'chara'),
    ).toEqual([
      [0, 'name', 'Era'],
      [0, 'age', 18],
    ]);
  });

  it('returns empty result for invalid json', () => {
    expect(parseDataFile('not json', 'json', 'gamebase')).toEqual([]);
  });
});

describe('parseDataFile (yml)', () => {
  it('parses yaml content', () => {
    expect(
      parseDataFile('0:\n  id: 1\n  name: foo', 'yml', 'gamebase'),
    ).toEqual([[0, { id: 1, name: 'foo' }]]);
  });
});
