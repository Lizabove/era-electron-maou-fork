import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import generateDataBeans from '@/era/tools/generate-data-beans';

function generate(fieldNames) {
  const oldPath = mkdtempSync(join(tmpdir(), 'era-data-beans-'));
  mkdirSync(join(oldPath, 'ere'));
  generateDataBeans.call({
    config: {},
    connect() {},
    extendedTables: {},
    fieldNames,
    oldPath,
  });
  return (table) =>
    readFileSync(
      join(oldPath, 'ere', 'era-utils', 'chara', `era-${table}.js`),
      'utf-8',
    );
}

describe('generateDataBeans', () => {
  it('uses canonical data keys for juel table aliases', () => {
    const read = generate({
      juel: {
        0: { k: 'jewel0', n: '珠0', t: 'number' },
      },
    });

    expect(read('param')).toContain("data['palam']");
    expect(read('jewel')).toContain("data['juel']");
    expect(read('gotjewel')).toContain("data['gotjuel']");
    expect(read('delta')).toContain("data['delta']");

    expect(read('param')).not.toContain("data['param']");
    expect(read('jewel')).not.toContain("data['jewel']");
    expect(read('gotjewel')).not.toContain("data['gotjewel']");
  });
});
