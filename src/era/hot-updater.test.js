// Added by Lizabove (2026-12-04) — GPL-2.0-only unit tests for src/era/hot-updater.js
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { spawn } = require('child_process');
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
  buildWindowsSwapSpawnSpec,
  computeUpdatePlan,
  createHotUpdater,
  inspectPendingDeferredPlan,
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

  it('builds a pure-ASCII cmd.exe -> powershell -EncodedCommand spawn spec for special-char paths', () => {
    const ps1Path = join(
      tmpRoot,
      '中文 & (目录) [brackets]',
      'maou-hotupdate-swap-123.ps1',
    );
    const spec = buildWindowsSwapSpawnSpec(ps1Path);
    expect(spec.command.toLowerCase()).toContain('cmd.exe');
    expect(spec.args[0]).toBe('/d');
    expect(spec.args[1]).toBe('/c');
    expect(spec.args).toContain('-EncodedCommand');
    expect(spec.options).toMatchObject({
      cwd: os.tmpdir(),
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    for (const arg of spec.args) {
      expect(/^[\x20-\x7e]+$/.test(arg)).toBe(true);
    }
  });

  it('embeds Base64 JSON config and top-level try/catch/finally error logging in swap script', () => {
    const script = buildWindowsSwapScript({
      parentPid: 99999,
      planPath: 'C:\\测试 & [1]\\plan.json',
      exePath: 'C:\\测试 & [1]\\ERA-Electron.exe',
      workDir: 'C:\\测试 & [1]',
      relaunch: true,
    });
    expect(script).toContain('$__cfgB64 = "');
    expect(script).toContain('ConvertFrom-Json');
    expect(script).toContain('System.Diagnostics.ProcessStartInfo');
    expect(script).not.toContain('Start-Process');
    expect(script).toContain('try {');
    expect(script).toContain('} catch {');
    expect(script).toContain('} finally {');
    expect(script).toContain('swap-error.log');
  });

  it('reuses valid pending deferred plan without re-downloading and cleans stale pending after swap', async () => {
    const cfgMeta = writeGameFile(
      gameDir,
      'hot-update.json',
      JSON.stringify({ manifestUrls: ['https://m.invalid/manifest.json'] }),
    );
    const oldAsar = Buffer.from('old-asar');
    const newAsar = Buffer.from('new-asar-v2');
    const newAsarSha = sha256Buffer(newAsar);
    const appAsarPath = join(resDir, 'app.asar');
    writeFileSync(appAsarPath, oldAsar);

    const scriptBuf = Buffer.from('new-script-v2');
    const pendingDir = join(gameDir, '.hotupdate-pending');
    const stagedScript = join(pendingDir, 'game/ere/main.js');
    mkdirSync(join(stagedScript, '..'), { recursive: true });
    writeFileSync(stagedScript, scriptBuf);
    const appAsarNewPath = join(resDir, 'app.asar.new');
    writeFileSync(appAsarNewPath, newAsar);
    const planPath = join(pendingDir, 'plan.json');
    writeFileSync(
      planPath,
      JSON.stringify({
        version: 1002003,
        patchRev: 2,
        versionName: '1.2.3',
        targetAsarSha256: newAsarSha,
        appAsarNew: appAsarNewPath,
        appAsarTarget: appAsarPath,
        pendingDir,
        moves: [{ src: stagedScript, dest: join(gameDir, 'ere/main.js') }],
        deletions: [],
        stateFile: join(gameDir, '.hotupdate-state.json'),
        stateJson: '{"version":1002003}',
      }),
      'utf8',
    );
    writeGameFile(gameDir, 'ere/main.js', 'old-script');

    const manifest = {
      version: 1002003,
      patchRev: 2,
      versionName: '1.2.3',
      fileBaseUrls: ['https://cdn.invalid/game'],
      engineAsar: {
        sha256: newAsarSha,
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
      throw new Error(`Unexpected file download URL: ${url}`);
    });

    const updater = createHotUpdater({
      fetchImpl,
      appAsarPath,
      isPackagedAsar: true,
      logger: { info: vi.fn(), warn: vi.fn() },
    });

    const res = await updater.checkAndDownload({
      gamePath: gameDir,
      meta: { version: 1002002 },
    });
    expect(res.status).toBe('ready-restart');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Calling again should immediately return ready-restart without hitting fetchImpl
    const res2 = await updater.checkAndDownload({
      gamePath: gameDir,
      meta: { version: 1002002 },
      manual: true,
    });
    expect(res2.status).toBe('ready-restart');
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // Once app.asar matches targetAsarSha256, inspectPendingDeferredPlan cleans up stale pending dir & app.asar.new
    const cleaned = inspectPendingDeferredPlan(gameDir, {
      localAsarSha256: newAsarSha,
      remoteVersion: 1002004,
      remotePatchRev: 0,
      remoteAsarSha256: 'other',
    });
    expect(cleaned).toBeNull();
    expect(existsSync(pendingDir)).toBe(false);
    expect(existsSync(appAsarNewPath)).toBe(false);
  });

  if (process.platform === 'win32') {
    it('executes detached Windows swap script end-to-end inside a special-char path', async () => {
      const specialRoot = join(tmpRoot, '测试 & [brackets] 路径');
      const spGame = join(specialRoot, 'game');
      const spRes = join(specialRoot, 'resources');
      const spPending = join(spGame, '.hotupdate-pending');
      mkdirSync(join(spPending, 'game/ere'), { recursive: true });
      mkdirSync(spRes, { recursive: true });

      const appAsar = join(spRes, 'app.asar');
      const appAsarNew = join(spRes, 'app.asar.new');
      writeFileSync(appAsar, 'old-asar');
      writeFileSync(appAsarNew, 'new-asar-swapped');

      const moveSrc = join(spPending, 'game/ere/target.js');
      const moveDest = join(spGame, 'ere/target.js');
      mkdirSync(join(moveDest, '..'), { recursive: true });
      writeFileSync(moveSrc, '// NEW');
      writeFileSync(moveDest, '// OLD');

      const obsolete = join(spGame, 'ere/obsolete.js');
      writeFileSync(obsolete, 'bye');

      const stateFile = join(spGame, '.hotupdate-state.json');
      const planPath = join(spPending, 'plan.json');
      writeFileSync(
        planPath,
        JSON.stringify({
          appAsarNew,
          appAsarTarget: appAsar,
          pendingDir: spPending,
          moves: [{ src: moveSrc, dest: moveDest }],
          deletions: [obsolete],
          stateFile,
          stateJson: '{"version":1002005}',
        }),
        'utf8',
      );

      const ps1Path = join(specialRoot, 'swap & [1].ps1');
      writeFileSync(
        ps1Path,
        buildWindowsSwapScript({
          parentPid: 0,
          planPath,
          exePath: '',
          workDir: specialRoot,
          relaunch: false,
        }),
        'utf8',
      );

      const spec = buildWindowsSwapSpawnSpec(ps1Path);
      const child = spawn(spec.command, spec.args, spec.options);
      child.unref();

      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        if (!existsSync(spPending) && !existsSync(appAsarNew) && !existsSync(ps1Path)) {
          break;
        }
        await new Promise((r) => setTimeout(r, 150));
      }

      expect(readFileSync(appAsar, 'utf8')).toBe('new-asar-swapped');
      expect(existsSync(appAsarNew)).toBe(false);
      expect(readFileSync(moveDest, 'utf8')).toBe('// NEW');
      expect(existsSync(obsolete)).toBe(false);
      expect(readFileSync(stateFile, 'utf8')).toBe('{"version":1002005}');
      expect(existsSync(spPending)).toBe(false);
      expect(existsSync(ps1Path)).toBe(false);
    }, 15000);
  }
});
