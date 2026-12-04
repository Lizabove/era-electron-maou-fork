import { beforeEach, describe, expect, it, vi } from 'vitest';

import EraApi from '@/era/model/era-api';
import { resTypeEnum } from '@/era/const';

function createEra() {
  return {
    cleanListener: vi.fn(),
    config: { system: { saveFiles: 10 } },
    connect: vi.fn(),
    data: {
      abl: { 1: { 攻击: 3 } },
      base: { 1: { 体力: 10 } },
      callname: { 1: { '-1': 'Era', '-2': 'Era' } },
      cflag: {},
      cstr: {},
      deltabase: { 1: { 体力: 0 } },
      equip: {},
      exp: {},
      flag: { 100: 5 },
      item: { bought: -1, hold: { 0: 2 }, price: { 0: 100 }, sales: {} },
      juel: {},
      love: { 1: 0 },
      mark: {},
      maxbase: { 1: { 体力: 50 } },
      no: [1],
      relation: { 1: {} },
      talent: {},
      version: 0,
    },
    erePath: '/ere',
    error: vi.fn(),
    extendedTables: { tequip: 1 },
    fieldNames: {
      flag: { 1: { n: '旗标名' } },
      global: { 0: { n: '全局名' } },
      item: { 0: { n: '道具名' } },
      juel: { 0: { n: '宝石名' } },
    },
    global: { 0: 0 },
    listen: vi.fn(),
    logger: { level: 'info', warn: vi.fn() },
    log: vi.fn(),
    path: '/game',
    quit: vi.fn(),
    res: {},
    staticData: {
      abl: { 0: '攻击' },
      base: { 0: '体力' },
      chara: {
        1: { abl: { 攻击: 9 }, name: 'Era' },
        2: { name: 'Uma' },
        10: { name: 'Ten' },
      },
      flag: { 0: 100 },
      gamebase: {
        allowVersion: 0,
        defaultChara: 1,
        gameCode: 'ERB',
        version: 100,
      },
      global: { 0: '全局A' },
      item: { name: { 0: '道具A' }, price: { 0: 100 } },
      juel: { 0: '宝石A' },
      relationship: { callname: {}, relation: {} },
    },
  };
}

describe('EraApi', () => {
  let era;
  let api;

  beforeEach(() => {
    era = createEra();
    api = new EraApi(era);
  });

  describe('set/get (era-set)', () => {
    it('returns undefined for empty keys', () => {
      expect(api.set()).toBeUndefined();
      expect(api.set('')).toBeUndefined();
    });

    it('resolves single-key getters', () => {
      expect(api.get('no')).toBe(era.data.no);
      expect(api.get('gameconfig')).toBe(era.config);
      expect(api.get('gamebase')).toBe(era.staticData.gamebase);
      expect(api.get('global')).toBe(era.global);
      expect(api.get('flag')).toBe(era.data.flag);
      expect(api.get('love')).toBe(era.data.love);
      expect(api.get('item')).toBe(era.data.item);
      expect(api.get('tequip')).toBe(era.data.tequip);
    });

    it('sorts character ids numerically', () => {
      expect(api.get('chara')).toEqual([1, 2, 10]);
    });

    it('reads and writes the version', () => {
      expect(api.set('version', 500)).toBe(500);
      expect(api.get('version')).toBe(500);
    });

    it('returns names/keys/entries views of static tables', () => {
      expect(api.get('palamnames')).toEqual(['0']);
      expect(api.get('itemnames')).toEqual(['0']);
      expect(api.get('globalkeys')).toEqual(['全局A']);
      expect(api.get('flagentries')).toEqual([['0', 100]]);
    });

    it('errors on unknown keys', () => {
      expect(api.get('nope')).toBeUndefined();
      expect(era.error).toHaveBeenCalled();
    });

    it('handles two-part keys', () => {
      expect(api.get('callname:1')).toEqual({ '-1': 'Era', '-2': 'Era' });
      expect(api.get('chara:2')).toBe(era.staticData.chara[2]);
      expect(api.get('relation:1')).toEqual({});
      expect(api.get('palamname:0')).toBe('宝石名');
      expect(api.get('flagname:1')).toBe('旗标名');
    });

    it('reads and writes numeric tables with add support', () => {
      expect(api.set('love:1', 10)).toBe(10);
      expect(api.add('love:1', 5)).toBe(15);
      expect(api.get('love:1')).toBe(15);
    });

    it('maps global keys through static data', () => {
      expect(api.set('global:0', 3)).toBe(3);
      expect(era.global['全局A']).toBe(3);
    });

    it('maps flag keys through static data', () => {
      expect(api.set('flag:0', 9)).toBe(9);
      expect(era.data.flag[100]).toBe(9);
    });

    it('handles item sub-tables', () => {
      expect(api.set('itemprice:0', 50)).toBe(50);
      expect(era.data.item.price['道具A']).toBe(50);
      expect(api.set('item:0', 3)).toBe(3);
      expect(era.data.item.hold['道具A']).toBe(3);
      expect(api.set('item:bought', 4)).toBe(4);
      expect(era.data.item.bought).toBe(4);
    });

    it('clamps base against maxbase', () => {
      expect(api.set('base:1:0', 100)).toBe(50);
      expect(api.set('base:1:0', -5)).toBe(0);
    });

    it('handles three-part keys', () => {
      expect(api.set('deltabase:1:0', 5)).toBe(5);
      expect(api.set('abl:1:0', 7)).toBe(7);
      expect(api.set('callname:1:2', 'X')).toBe('X');
      expect(api.set('relation:1:2', 5)).toBe(5);
      expect(era.data.callname[1][2]).toBe('X');
      expect(era.data.relation[1][2]).toBe(5);
    });

    it('reads static character sub-tables', () => {
      expect(api.get('staticabl:1:0')).toBe(9);
    });
  });

  describe('character listing', () => {
    it('lists all, added and in-train characters', () => {
      era.data.tequip = { 1: {}, 2: {} };
      expect(api.getAllCharacters()).toEqual([1, 2, 10]);
      expect(api.getAddedCharacters()).toEqual([1]);
      expect(api.getCharactersInTrain()).toEqual([1, 2]);
      expect(api.getLineCount()).toBe(0);
    });
  });

  describe('addCharacter / removeCharacter', () => {
    it('adds a character and seeds its tables', () => {
      expect(api.addCharacter(2)).toBe(true);
      expect(era.data.no).toContain(2);
      expect(era.data.callname[2][-1]).toBe('Uma');
      expect(era.data.callname[2][-2]).toBe('Uma');
    });

    it('supports [dst, src] pairs', () => {
      expect(api.addCharacter([3, 2])).toBe(true);
      expect(era.data.callname[3][-1]).toBe('Uma');
    });

    it('returns false for unknown characters', () => {
      expect(api.addCharacter(99)).toBe(false);
    });

    it('removes characters and clears cross references', () => {
      era.data.no = [1, 2];
      era.data.relation = { 1: { 2: 5 }, 2: {} };
      era.data.callname = { 1: { 2: 'x' }, 2: {} };
      api.removeCharacter(2);
      expect(era.data.no).toEqual([1]);
      expect(era.data.relation[1][2]).toBeUndefined();
      expect(era.data.callname[1][2]).toBeUndefined();
      expect(era.data.base[2]).toBeUndefined();
    });
  });

  describe('training lifecycle', () => {
    it('seeds train tables per character', () => {
      era.staticData.tequip = { 0: 't' };
      era.staticData.source = { 0: 's' };
      era.staticData.stain = { 0: 'st' };
      era.staticData.ex = { 0: 'E' };
      api.beginTrain(1);
      expect(era.data.tequip[1]).toEqual({ t: 0 });
      expect(era.data.deltabase[1]['体力']).toBe(0);
      expect(era.data.palam[1]['宝石A']).toBe(0);
      expect(era.data.ex[1]['E']).toBe(0);
    });

    it('advances a turn and then ends training', () => {
      era.data.tequip = { 1: {} };
      era.data.deltabase = { 1: { 体力: 5 } };
      era.data.source = { 1: { s: 2 } };
      era.data.delta = { 1: { 宝石A: 3 } };
      era.data.palam = { 1: { 宝石A: 0 } };
      era.data.nowex = { 1: { E: 4 } };
      era.data.ex = { 1: { E: 1 } };
      era.data.gotjuel = { 1: { 宝石A: 2 } };
      era.data.juel = { 1: { 宝石A: 0 } };

      api.nextTurnInTrain();
      expect(era.data.base[1]['体力']).toBe(15);
      expect(era.data.deltabase[1]['体力']).toBe(0);
      expect(era.data.source[1].s).toBe(0);
      expect(era.data.palam[1]['宝石A']).toBe(3);
      expect(era.data.ex[1]['E']).toBe(5);
      expect(era.data.nowex[1]['E']).toBe(0);

      api.endTrain();
      expect(era.data.juel[1]['宝石A']).toBe(2);
      expect(era.data.tequip).toBeUndefined();
    });
  });

  describe('resources', () => {
    beforeEach(() => {
      era.res = {
        'a.png': { type: resTypeEnum.image, path: 'eeip:///a.png' },
        'b.mp3': { type: resTypeEnum.audio, path: 'emip:///b.mp3' },
      };
    });

    it('checks image availability', () => {
      expect(api.checkImage()).toBe(false);
      expect(api.checkImage('a.png')).toBe(true);
      expect(api.checkImage('A.PNG')).toBe(true);
      expect(api.checkImage('b.mp3')).toBe(false);
      expect(api.checkImage('missing')).toBeFalsy();
      expect(api.checkImage('a.png', 'b.mp3')).toEqual([true, false]);
    });

    it('plays the first available audio', () => {
      expect(api.playMusic('B.MP3')).toBe(true);
      expect(era.connect).toHaveBeenCalledWith('playMusic', {
        config: { loop: false },
        path: 'emip:///b.mp3',
      });
      expect(api.playMusic('a.png')).toBe(false);
      expect(api.playMusic(['missing', 'b.mp3'], { loop: true })).toBe(true);
    });
  });

  describe('output helpers', () => {
    it('notifies through the connection', () => {
      api.notify('hi', 'title', 'info', 1000);
      expect(era.connect).toHaveBeenCalledWith('notify', {
        content: 'hi',
        duration: 1000,
        title: 'title',
        type: 'info',
      });
    });

    it('prints empty content as a plain newline', () => {
      expect(api.print('')).toBe(1);
      expect(era.connect).toHaveBeenCalledWith('println', {});
    });

    it('applies dict replacements before printing', () => {
      api.print('hello abc', { dict: [['abc', 'XYZ']] });
      expect(era.connect).toHaveBeenCalledWith('print', {
        config: { dict: [['abc', 'XYZ']] },
        content: 'hello XYZ',
      });
    });

    it('sends alignment/title/color commands', () => {
      api.setTitle('t');
      api.setAlign('center');
      api.setColor('red');
      expect(era.connect).toHaveBeenCalledWith('setTitle', 't');
      expect(era.connect).toHaveBeenCalledWith('setAlign', 'center');
      expect(era.connect).toHaveBeenCalledWith('setColor', 'red');
    });

    it('quits by throwing', () => {
      expect(() => api.quit()).toThrow('quit');
      expect(era.quit).toHaveBeenCalled();
    });
  });

  describe('debugging', () => {
    it('toggles debug level', () => {
      expect(api.isDebug()).toBe(false);
      expect(api.toggleDebug()).toBe(true);
      expect(era.logger.level).toBe('debug');
      expect(api.toggleDebug()).toBe(false);
      expect(era.logger.level).toBe('info');
    });
  });
});
