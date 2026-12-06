// Added by Lizabove (2026-12-04) — GPL-2.0-only unit tests for src/era/hot-updater.js
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} = require('fs');
const os = require('os');
const { join } = require('path');

const {
  buildWindowsSwapScript,
  computeUpdatePlan,
  createHotUpdater,
  isSafeRelativePath,
  sha256Buffer,
  sha256File,
  withNoAsar,
} = require('@/era/hot-updater');

function writeGameFile(root, rel, content) {
  const full = join(root, rel);
  mkdirSync(join(full, '..'), { recursive: true });
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  writeFileSync(full, buf);
  return { sha256: sha256Buffer(buf), size: buf.length };
}

describe('hot-updater', () => {
  let tmpRoot;
  let gameDir;
  let resDir;

  beforeEach(() => {
    tmpRoot = mkdtempSync(join(os.tmpdir(), 'era-hotupdate-test-'));
    gameDir = join(tmpRoot, 'game');
    resDir = join(tmpRoot, 'resources');
    mkdirSync(gameDir, { recursive: true });
    mkdirSync(resDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpRoot, { force: true, recursive: true });
  });

  it('protects sav/ and ere.config.json in path safety checks', () => {
    expect(isSafeRelativePath('ere/main.js')).toBe(true);
    expect(isSafeRelativePath('yml/GameBase.yml')).toBe(true);
    expect(isSafeRelativePath('res/sound/bgm.mp3')).toBe(true);
    expect(isSafeRelativePath('hot-update.json')).toBe(true);

    expect(isSafeRelativePath('sav/save00.sav')).toBe(false);
    expect(isSafeRelativePath('ere.config.json')).toBe(false);
    expect(isSafeRelativePath('../outside.txt')).toBe(false);
    expect(isSafeRelativePath('ere/../../evil.js')).toBe(false);
  });

  it('computes diff plan with additions, modifications, deletions, and skips sav/', () => {
    const sameMeta = writeGameFile(gameDir, 'ere/same.js', 'same');
    writeGameFile(gameDir, 'ere/changed.js', 'old-code');
    writeGameFile(gameDir, 'ere/obsolete.js', 'to-delete');
    writeGameFile(gameDir, 'sav/save00.sav', 'player-save');
    writeGameFile(gameDir, 'ere.config.json', '{"window":{}}');

    const newChanged = Buffer.from('new-code-v2');
    const added = Buffer.from('brand-new');

    const plan = computeUpdatePlan({
      gamePath: gameDir,
      localVersion: 1002002,
      manifest: {
        version: 1002003,
        versionName: '1.2.3',
        minAllowVersion: 1000002,
        fileBaseUrls: ['https://m1.example/game'],
        files: {
          'ere/same.js': sameMeta,
          'ere/changed.js': {
            sha256: sha256Buffer(newChanged),
            size: newChanged.length,
          },
          'ere/added.js': {
            sha256: sha256Buffer(added),
            size: added.length,
          },
        },
      },
    });

    expect(plan.status).toBe('update-available');
    expect(plan.downloads.map((d) => d.rel).sort()).toEqual([
      'ere/added.js',
      'ere/changed.js',
    ]);
    expect(plan.deletions).toEqual(['ere/obsolete.js']);
  });

  it('emits manual-required when localVersion is below minAllowVersion', () => {
    const plan = computeUpdatePlan({
      gamePath: gameDir,
      localVersion: 999,
      manifest: {
        version: 1002003,
        versionName: '1.2.3',
        minAllowVersion: 1000002,
        releasePage: 'https://example.invalid/releases',
        files: {},
      },
    });

    expect(plan.status).toBe('manual-required');
    expect(plan.releasePage).toBe('https://example.invalid/releases');
  });

  it('downloads silently with fallback mirrors, verifies sha256, and applies game-only updates in place', async () => {
    const oldMeta = writeGameFile(gameDir, 'ere/main.js', 'v1');
    writeGameFile(gameDir, 'ere/old.js', 'remove-me');
    writeGameFile(gameDir, 'sav/save00.sav', 'keep-save');
    const cfgMeta = writeGameFile(
      gameDir,
      'hot-update.json',
      JSON.stringify({
        manifestUrls: [
          'https://mirror1.invalid/update-manifest.json',
          'https://mirror2.invalid/update-manifest.json',
        ],
      }),
    );

    const nextMain = Buffer.from('v2-hotfix-payload');
    const manifest = {
      version: 1002003,
      patchRev: 0,
      versionName: '1.2.3',
      minAllowVersion: 1000002,
      fileBaseUrls: ['https://cdn1.invalid/game', 'https://cdn2.invalid/game'],
      files: {
        'hot-update.json': cfgMeta,
        'ere/main.js': {
          sha256: sha256Buffer(nextMain),
          size: nextMain.length,
        },
      },
    };
    expect(oldMeta.sha256).not.toBe(manifest.files['ere/main.js'].sha256);

    const fetchImpl = vi.fn(async (url) => {
      if (url.startsWith('https://mirror1.invalid/')) {
        throw new Error('network timeout');
      }
      if (url.startsWith('https://mirror2.invalid/')) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      if (url.startsWith('https://cdn1.invalid/')) {
        // Corrupted payload on primary mirror -> must fail sha256 and fall back to cdn2
        return new Response(Buffer.from('corrupted-bytes'), { status: 200 });
      }
      if (url.startsWith('https://cdn2.invalid/game/ere/main.js')) {
        return new Response(nextMain, { status: 200 });
      }
      return new Response('not found', { status: 404 });
    });

    const events = [];
    const updater = createHotUpdater({
      fetchImpl,
      logger: { info: vi.fn(), warn: vi.fn() },
      onStatus: (ev) => events.push(ev),
    });

    const res = await updater.checkAndDownload({
      gamePath: gameDir,
      meta: { version: 1002002 },
    });

    expect(res.status).toBe('ready-reload');
    expect(readFileSync(join(gameDir, 'ere/main.js'), 'utf8')).toBe(
      'v2-hotfix-payload',
    );
    expect(existsSync(join(gameDir, 'ere/old.js'))).toBe(false);
    expect(readFileSync(join(gameDir, 'sav/save00.sav'), 'utf8')).toBe(
      'keep-save',
    );
    expect(events.some((e) => e.stage === 'downloading' && e.percent === 100)).toBe(
      true,
    );
    expect(events.at(-1)).toMatchObject({
      stage: 'ready-reload',
      versionName: '1.2.3',
    });
  });

  it('aborts cleanly without touching live files when sha256 fails on all mirrors', async () => {
    writeGameFile(gameDir, 'ere/main.js', 'original-safe');
    const cfgMeta = writeGameFile(
      gameDir,
      'hot-update.json',
      JSON.stringify({ manifestUrls: ['https://m.invalid/manifest.json'] }),
    );
    const manifest = {
      version: 1002003,
      versionName: '1.2.3',
      fileBaseUrls: ['https://cdn.invalid/game'],
      files: {
        'hot-update.json': cfgMeta,
        'ere/main.js': {
          sha256: sha256Buffer(Buffer.from('expected-payload')),
          size: 16,
        },
      },
    };

    const fetchImpl = vi.fn(async (url) => {
      if (url.includes('manifest.json')) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      return new Response(Buffer.from('tampered-payload'), { status: 200 });
    });

    const updater = createHotUpdater({
      fetchImpl,
      logger: { info: vi.fn(), warn: vi.fn() },
    });
    const res = await updater.checkAndDownload({
      gamePath: gameDir,
      meta: { version: 1002002 },
    });

    expect(res.status).toBe('error');
    expect(readFileSync(join(gameDir, 'ere/main.js'), 'utf8')).toBe(
      'original-safe',
    );
    expect(existsSync(join(gameDir, '.hotupdate-staging'))).toBe(false);
  });

  it('stages app.asar.new and plan.json for deferred restart when engineAsar changes', async () => {
    const cfgMeta = writeGameFile(
      gameDir,
      'hot-update.json',
      JSON.stringify({ manifestUrls: ['https://m.invalid/manifest.json'] }),
    );
    const oldAsar = Buffer.from('old-asar');
    const newAsar = Buffer.from('new-asar-v2');
    const appAsarPath = join(resDir, 'app.asar');
    writeFileSync(appAsarPath, oldAsar);

    const scriptBuf = Buffer.from('new-script');
    const manifest = {
      version: 1002003,
      versionName: '1.2.3',
      fileBaseUrls: ['https://cdn.invalid/game'],
      engineAsar: {
        sha256: sha256Buffer(newAsar),
        size: newAsar.length,
        urls: ['https://cdn.invalid/app.asar'],
      },
      files: {
        'hot-update.json': cfgMeta,
        'ere/main.js': {
          sha256: sha256Buffer(scriptBuf),
          size: scriptBuf.length,
        },
      },
    };

    const fetchImpl = vi.fn(async (url) => {
      if (url.includes('manifest.json')) {
        return new Response(JSON.stringify(manifest), { status: 200 });
      }
      if (url.endsWith('/app.asar')) {
        return new Response(newAsar, { status: 200 });
      }
      if (url.endsWith('/ere/main.js')) {
        return new Response(scriptBuf, { status: 200 });
      }
      return new Response('', { status: 404 });
    });

    const events = [];
    const updater = createHotUpdater({
      fetchImpl,
      appAsarPath,
      isPackagedAsar: true,
      logger: { info: vi.fn(), warn: vi.fn() },
      onStatus: (ev) => events.push(ev),
    });

    const res = await updater.checkAndDownload({
      gamePath: gameDir,
      meta: { version: 1002002 },
    });

    expect(res.status).toBe('ready-restart');
    expect(existsSync(join(resDir, 'app.asar.new'))).toBe(true);
    expect(readFileSync(appAsarPath, 'utf8')).toBe('old-asar');
    expect(existsSync(join(gameDir, '.hotupdate-pending/plan.json'))).toBe(
      true,
    );
    expect(updater.hasPendingDeferred()).toBe(true);
    expect(events.at(-1)).toMatchObject({
      stage: 'ready-restart',
      versionName: '1.2.3',
      hasEngineUpdate: true,
    });
    expect(existsSync(join(gameDir, '.hotupdate-staging'))).toBe(false);
  });

  it('toggles process.noAsar cleanly via withNoAsar and hashes .asar-named files', () => {
    const prev = process.noAsar;
    process.noAsar = false;
    try {
      const seenInside = withNoAsar(() => process.noAsar);
      expect(seenInside).toBe(true);
      expect(process.noAsar).toBe(false);

      expect(() =>
        withNoAsar(() => {
          throw new Error('boom');
        }),
      ).toThrow('boom');
      expect(process.noAsar).toBe(false);

      const asarFile = join(resDir, 'sample.asar');
      const payload = Buffer.from('asar-archive-bytes');
      writeFileSync(asarFile, payload);
      expect(sha256File(asarFile)).toBe(sha256Buffer(payload));
    } finally {
      process.noAsar = prev;
    }
  });

  it('guards deferred moves and state updates behind $asarSwapped in Windows swap script', () => {
    const script = buildWindowsSwapScript();
    expect(script).toContain('$asarSwapped');
    expect(script).toContain('swap-error.log');
    expect(script).toContain('if ($asarSwapped) {');
    const guardIdx = script.indexOf('if ($asarSwapped) {');
    const movesIdx = script.indexOf('foreach ($mv in $plan.moves)');
    expect(guardIdx).toBeGreaterThan(-1);
    expect(movesIdx).toBeGreaterThan(guardIdx);
  });
});
