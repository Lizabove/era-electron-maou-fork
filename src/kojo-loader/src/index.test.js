import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadKojo = require('./index');

let dir;

function writeSdk(version) {
  const file = join(dir, `sdk-${version}.js`);
  writeFileSync(
    file,
    `const era={version:{sdk:'${version}'}};module.exports=era;`,
  );
  return file;
}

function makeLoader(sdkFile, { resolveError = false } = {}) {
  const results = [];
  const ctx = {
    query: { sdkPath: '#/era-electron' },
    context: '/game/ere',
    resourcePath: '/game/ere/a.kojo',
    rootContext: '/game',
    addDependency: vi.fn(),
    resolve: (_context, _request, cb) =>
      resolveError ? cb(new Error('nope')) : cb(null, sdkFile),
    async() {
      return (err, out) => results.push([err, out]);
    },
  };
  return { ctx, results };
}

describe('kojo-loader (index)', () => {
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'kojo-loader-'));
  });

  it('emits the required SDK module and compiled body', () => {
    const sdkFile = writeSdk('4.9.0');
    const { ctx, results } = makeLoader(sdkFile);
    loadKojo.call(ctx, 'demo:\n  - hi\n');
    expect(results).toHaveLength(1);
    expect(results[0][0]).toBeNull();
    expect(results[0][1]).toContain('require("#/era-electron")');
    expect(results[0][1]).toContain('era.proxyKojo(');
    expect(ctx.addDependency).toHaveBeenCalledWith(sdkFile);
  });

  it('rejects an SDK below the minimal version', () => {
    const sdkFile = writeSdk('4.0.0');
    const { ctx, results } = makeLoader(sdkFile);
    loadKojo.call(ctx, 'demo:\n  - hi\n');
    expect(results[0][0]).toBeInstanceOf(Error);
    expect(results[0][0].message).toContain('版本过低');
  });

  it('still emits output when the SDK cannot be resolved', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { ctx, results } = makeLoader(undefined, { resolveError: true });
    loadKojo.call(ctx, 'demo:\n  - hi\n');
    expect(results[0][0]).toBeNull();
    expect(results[0][1]).toContain('era.proxyKojo(');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('fails on invalid YAML', () => {
    const sdkFile = writeSdk('4.9.0');
    const { ctx, results } = makeLoader(sdkFile);
    loadKojo.call(ctx, 'a: [1, 2');
    expect(results[0][0]).toBeInstanceOf(Error);
  });
});
