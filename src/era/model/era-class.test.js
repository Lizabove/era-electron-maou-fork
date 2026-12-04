import { mkdtempSync, readFileSync } from 'node:fs';
import Module from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loggerLevelEnum } from '@/era/const';

// era-class requires era-start at load time, which pulls in electron and the
// game bundles. Stub it so the class can be unit tested in isolation.
const startSpy = vi.fn(async () => {});
const realRequire = Module.prototype.require;
Module.prototype.require = function stubbedRequire(request, ...rest) {
  if (request === '@/era/model/era-start') {
    return startSpy;
  }
  return realRequire.call(this, request, ...rest);
};
const Era = require('@/era/model/era-class');
Module.prototype.require = realRequire;

const CONSOLE_METHODS = ['debug', 'error', 'log', 'warn'];

function createLogger() {
  return {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    level: 'info',
    warn: vi.fn(),
  };
}

function createEra(overrides = {}) {
  const connect = vi.fn();
  const era = new Era(
    overrides.path ?? '/game',
    connect,
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
    overrides.logger ?? createLogger(),
    overrides.isDev ?? false,
  );
  era.connect = connect;
  return era;
}

describe('Era', () => {
  let savedConsole;
  let savedLoad;

  beforeEach(() => {
    startSpy.mockClear();
    savedConsole = {};
    CONSOLE_METHODS.forEach((m) => (savedConsole[m] = console[m]));
    savedLoad = Module._load;
  });

  afterEach(() => {
    CONSOLE_METHODS.forEach((m) => (console[m] = savedConsole[m]));
    Module._load = savedLoad;
  });

  describe('constructor', () => {
    it('resolves the game path and exposes an EraApi', () => {
      const era = createEra({ path: '/game/../root' });
      expect(era.path).toBe(path.resolve('/game/../root'));
      expect(era.erePath).toBe(path.join(path.resolve('/game/../root'), 'ere'));
      expect(era.api.constructor.name).toBe('EraApi');
      expect(era.api.era).toBe(era);
      expect(typeof era.api.set).toBe('function');
    });

    it('collects prototype api names without the constructor', () => {
      const era = createEra();
      expect(era.apiNames).toContain('set');
      expect(era.apiNames).toContain('print');
      expect(era.apiNames).not.toContain('constructor');
      expect(era.apiNames).toEqual([...era.apiNames].sort());
    });

    it('enables debug when dev mode is on', () => {
      const logger = createLogger();
      const era = createEra({ isDev: true, logger });
      expect(era.isDev).toBe(true);
      expect(era.api.debug).toBe(true);
      expect(logger.debug).toHaveBeenCalledWith(era.apiNames);
    });
  });

  describe('setPath', () => {
    it('updates path and erePath together', () => {
      const era = createEra();
      era.setPath('/other');
      expect(era.path).toBe(path.resolve('/other'));
      expect(era.erePath).toBe(path.join(path.resolve('/other'), 'ere'));
    });
  });

  describe('logging', () => {
    it('reports errors to the logger and the renderer', () => {
      const era = createEra();
      era.error('boom', 'line0\nline1');
      expect(era.logger.error).toHaveBeenCalledWith('boom', expect.any(String));
      expect(era.connect).toHaveBeenCalledWith(
        'error',
        expect.objectContaining({
          level: loggerLevelEnum.error,
          message: 'boom',
        }),
      );
    });

    it('logs at info level by default', () => {
      const era = createEra();
      era.log('hi');
      expect(era.logger.warn).not.toHaveBeenCalled();
      expect(era.connect).toHaveBeenCalledWith('log', {
        level: loggerLevelEnum.info,
        message: 'hi',
        stack: undefined,
      });
    });

    it('mirrors warnings to the logger', () => {
      const era = createEra();
      era.log('careful', 'stack', loggerLevelEnum.warn);
      expect(era.logger.warn).toHaveBeenCalledWith('careful', 'stack');
      expect(era.connect).toHaveBeenCalledWith('log', {
        level: loggerLevelEnum.warn,
        message: 'careful',
        stack: 'stack',
      });
    });

    it('sends data and static snapshots', () => {
      const era = createEra();
      era.data = { a: 1 };
      era.global = { g: 2 };
      era.fieldNames = { f: 3 };
      era.res = { r: 4 };
      era.staticData = { s: 5 };

      era.logData();
      expect(era.connect).toHaveBeenCalledWith('log', {
        level: loggerLevelEnum.info,
        message: { data: { a: 1 }, global: { g: 2 } },
        stack: undefined,
      });

      era.logStatic();
      expect(era.connect).toHaveBeenCalledWith('log', {
        level: loggerLevelEnum.info,
        message: { names: { f: 3 }, resources: { r: 4 }, static: { s: 5 } },
        stack: undefined,
      });
    });
  });

  describe('module cache', () => {
    it('lists cached files under the old path', () => {
      const era = createEra();
      era._module = { _cache: { '/game/ere/a.js': {}, '/elsewhere/b.js': {} } };
      era.oldPath = '/game';
      era.logCache();
      expect(era.logger.info).toHaveBeenCalledWith('cache file: #/a.js');
      expect(era.connect).toHaveBeenCalledWith(
        'log',
        expect.objectContaining({ message: expect.objectContaining({}) }),
      );
    });

    it('reports an empty cache', () => {
      const era = createEra();
      era._module = { _cache: {} };
      era.logCache();
      expect(era.logger.info).toHaveBeenCalledWith('cache: none');
    });

    it('drops cached files under a path', () => {
      const era = createEra();
      era._module = {
        _cache: { '/game/a.js': {}, '/game/b.js': {}, keep: {} },
      };
      era.reloadFiles('/game');
      expect(era._module._cache).toEqual({ keep: {} });
    });
  });

  describe('saveConfig', () => {
    it('writes the config next to the game', () => {
      const dir = mkdtempSync(path.join(tmpdir(), 'era-class-'));
      const era = createEra({ path: dir });
      era.config = { system: { static: 'csv' } };
      era.saveConfig();
      expect(
        JSON.parse(readFileSync(path.join(dir, 'ere.config.json'), 'utf-8')),
      ).toEqual({ system: { static: 'csv' } });
    });
  });

  describe('restart', () => {
    it('warns when no game is loaded', async () => {
      const era = createEra();
      era.game = undefined;
      await era.restart();
      expect(era.connect).toHaveBeenCalledWith(
        'print',
        expect.objectContaining({
          content: expect.stringContaining('还没有载入游戏'),
        }),
      );
    });

    it('resets state and relaunches the game', async () => {
      const era = createEra();
      era.game = vi.fn(async () => {});
      era.staticData = { gamebase: { title: 'T', version: 100 } };
      era.oldPath = '/old';
      era.api = {
        clear: vi.fn(async () => {}),
        loadGlobal: vi.fn(async () => true),
        print: vi.fn(),
        resetData: vi.fn(),
        resetParams: vi.fn(),
      };

      await era.restart();
      await new Promise((r) => setImmediate(r));

      expect(era.api.resetParams).toHaveBeenCalled();
      expect(era.api.resetData).toHaveBeenCalled();
      expect(era.api.loadGlobal).toHaveBeenCalled();
      expect(era.configPath).toHaveBeenCalledWith(
        expect.stringContaining('v0.1'),
        '/old',
        false,
        era.staticData.gamebase,
      );
      expect(era.api.clear).toHaveBeenCalled();
      expect(era.game).toHaveBeenCalled();
    });
  });

  describe('start', () => {
    it('delegates to era-start', async () => {
      const era = createEra();
      await era.start();
      expect(startSpy).toHaveBeenCalledTimes(1);
    });
  });
});
