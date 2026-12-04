import { realpathSync } from 'node:fs';
import Module from 'node:module';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// era-start.js destructures `app` from electron at load time via CommonJS
// `require`, which Vitest's `vi.mock` does not intercept. Inject a stub around
// the require instead so the integration test gets a deterministic engine
// version.
const realRequire = Module.prototype.require;
Module.prototype.require = function stubbedRequire(request, ...rest) {
  if (request === 'electron') {
    return { app: { getVersion: () => '4.8.5' } };
  }
  return realRequire.call(this, request, ...rest);
};
const EraApi = require('@/era/model/era-api');
const eraStart = require('@/era/model/era-start');
Module.prototype.require = realRequire;

const fixturePath = path.resolve(
  import.meta.dirname,
  '../../../test-resources',
);

describe('era-start helpers', () => {
  describe('toHashPath', () => {
    it('builds a hash path relative to the base', () => {
      expect(eraStart.toHashPath('/root', '/root/ere/main.js')).toBe(
        '#/ere/main.js',
      );
    });
  });

  describe('isInsideRoot', () => {
    it('accepts paths inside the root', () => {
      expect(eraStart.isInsideRoot('/root', '/root/a/b.js')).toBe(true);
      expect(eraStart.isInsideRoot('/root', '/root')).toBe(true);
      expect(eraStart.isInsideRoot('/root', '/root/a/../b.js')).toBe(true);
    });

    it('rejects paths escaping the root', () => {
      expect(eraStart.isInsideRoot('/root', '/root/../etc/passwd')).toBe(false);
      expect(eraStart.isInsideRoot('/root/game', '/other')).toBe(false);
    });
  });

  describe('dropModuleCache', () => {
    it('drops both the literal and the real path', () => {
      const file = path.join(fixturePath, 'build', 'static.json');
      const literal = path.join(fixturePath, 'build', '.', 'static.json');
      const cache = { [realpathSync(file)]: 1, [literal]: 1 };
      eraStart.dropModuleCache(cache, literal);
      expect(cache[realpathSync(file)]).toBeUndefined();
      expect(cache[literal]).toBeUndefined();
    });

    it('does not throw for missing files', () => {
      expect(() =>
        eraStart.dropModuleCache({}, '/definitely/missing.js'),
      ).not.toThrow();
    });
  });

  describe('addProxyFunc', () => {
    let eraModule;

    beforeEach(() => {
      eraModule = { logger: { error: vi.fn(), warn: vi.fn() } };
      eraStart.addProxyFunc(eraModule);
    });

    it('marks the injected helpers', () => {
      expect(eraModule.proxyKojo._s).toBe(true);
      expect(eraModule.dispatchButton._s).toBe(true);
    });

    it('rewrites string dict entries into regex replacements', () => {
      const kojo = { greet: (args, dict) => [args, dict] };
      const proxy = eraModule.proxyKojo(kojo);
      const [args, dict] = proxy.greet({ NAME: 'Era', num: 5 });
      expect(args).toHaveLength(1);
      expect(args[0][0]).toBeInstanceOf(RegExp);
      expect(args[0][1]).toBe('Era');
      expect(dict).toEqual({ NAME: 'Era', num: 5 });
    });

    it('copies static properties onto the proxy member', () => {
      const withProps = Object.assign(() => 0, { meta: 1 });
      const proxy = eraModule.proxyKojo({ withProps });
      expect(proxy.withProps.meta).toBe(1);
    });

    it('logs an error when accessing an unknown key', async () => {
      const proxy = eraModule.proxyKojo({});
      await proxy.missing();
      expect(eraModule.logger.error).toHaveBeenCalledWith(
        'invalid key! missing',
      );
    });

    it('blocks setting and deleting properties', () => {
      const proxy = eraModule.proxyKojo({ a: () => 0 });
      expect(Reflect.set(proxy, 'a', 1)).toBe(false);
      expect(Reflect.deleteProperty(proxy, 'a')).toBe(false);
      expect(eraModule.logger.warn).toHaveBeenCalledTimes(2);
    });

    it('dispatches button groups', () => {
      const fn = vi.fn((x) => x);
      expect(eraModule.dispatchButton({ 1: fn }, 1, 'arg')).toBe('arg');
      expect(fn).toHaveBeenCalledWith('arg');
      eraModule.dispatchButton({}, 2);
      expect(eraModule.logger.warn).toHaveBeenCalledWith(
        'invalid accelerator: 2',
      );
    });
  });
});

describe('eraStart (integration)', () => {
  const originalRequire = Module.prototype.require;
  let consoleBackup;
  let era;

  const connect = vi.fn();
  const cleanListener = vi.fn();
  const listen = vi.fn((_key, cb) => cb(null, 0));

  function createEra() {
    const obj = {
      _module: Module,
      _require: originalRequire,
      apiNames: [],
      cleanListener,
      configPath: vi.fn(),
      connect,
      erePath: path.join(fixturePath, 'ere'),
      error: vi.fn(),
      isDev: false,
      listen,
      log: vi.fn(),
      logStatic: vi.fn(),
      logger: {
        debug: vi.fn(),
        error: vi.fn(),
        info: vi.fn(),
        level: 'info',
        warn: vi.fn(),
      },
      oldPath: 'old-path',
      path: fixturePath,
      quit: vi.fn(),
      resizeWindow: vi.fn(),
      restart: vi.fn(async () => {}),
      setIcon: vi.fn(),
      setProgressBar: vi.fn(),
      checkEngineVersion: vi.fn(),
    };
    obj.api = new EraApi(obj);
    obj.apiNames = Object.getOwnPropertyNames(Object.getPrototypeOf(obj.api))
      .filter((f) => f !== 'constructor')
      .sort();
    return obj;
  }

  beforeEach(() => {
    connect.mockClear();
    era = createEra();
  });

  afterEach(() => {
    Module.prototype.require = originalRequire;
    if (consoleBackup) {
      Object.assign(console, consoleBackup);
      consoleBackup = undefined;
    }
    Object.keys(Module._cache)
      .filter((e) => e.startsWith(fixturePath))
      .forEach((e) => delete Module._cache[e]);
  });

  it('loads the csv fixture game', async () => {
    await eraStart.call(era);

    expect(era.ready).toBe(true);
    expect(era.game).toBeTypeOf('function');
    expect(era.config.system.static).toBe('csv');
    expect(era.staticData.gamebase.title).toBe('Test');
    expect(Object.keys(era.staticData.chara)).toContain('0');
    expect(era.res.test.type).toBe(1);
    expect(connect).toHaveBeenCalledWith('prepare');
  });
});
