import { beforeEach, describe, expect, it, vi } from 'vitest';

import EraApiBase from '@/era/model/era-api-base';
import { resTypeEnum } from '@/era/const';

function createEra(overrides = {}) {
  return {
    cleanListener: vi.fn(),
    config: {},
    connect: vi.fn(),
    data: {},
    extendedTables: {},
    fieldNames: {},
    global: {},
    path: '/game',
    res: {},
    staticData: {},
    ...overrides,
  };
}

describe('EraApiBase', () => {
  let era;
  let api;

  beforeEach(() => {
    era = createEra();
    api = new EraApiBase(era);
  });

  it('proxies era state through getters', () => {
    era.config = { a: 1 };
    era.data = { b: 2 };
    era.res = { c: 3 };
    expect(api.config).toBe(era.config);
    expect(api.data).toBe(era.data);
    expect(api.res).toBe(era.res);
    expect(api.extendedTables).toBe(era.extendedTables);
    expect(api.staticData).toBe(era.staticData);
  });

  describe('line counting', () => {
    it('increments total lines and enables waiting', () => {
      expect(api.addTotalLines()).toBe(1);
      expect(api.allowWait).toBe(true);
      expect(api.addTotalLines()).toBe(2);
    });

    it('only updates total lines when the value changes', () => {
      api.totalLines = 5;
      expect(api.setTotalLines(7)).toBe(7);
      expect(api.allowWait).toBe(true);
      expect(api.setTotalLines(7)).toBe(7);
    });
  });

  describe('resource lookup', () => {
    beforeEach(() => {
      era.res = {
        'a.png': {
          type: resTypeEnum.image,
          path: 'eeip:///a.png',
          x: 1,
          y: 2,
          width: 3,
          height: 4,
          posX: 5,
          posY: 6,
        },
        'song.mp3': { type: resTypeEnum.audio, path: 'emip:///song.mp3' },
      };
    });

    it('resolves images case-insensitively', () => {
      expect(api.getImageObject('A.PNG')).toEqual([
        {
          src: 'eeip:///a.png',
          x: 1,
          y: 2,
          width: 3,
          height: 4,
          posX: 5,
          posY: 6,
        },
      ]);
    });

    it('picks the first alternative that exists', () => {
      const [img] = api.getImageObject('missing.png\tA.png');
      expect(img.src).toBe('eeip:///a.png');
    });

    it('drops unknown and audio-only names', () => {
      expect(api.getImageObject(['unknown.png', 'song.mp3'])).toEqual([]);
    });

    it('resolves whole images with width/height only', () => {
      expect(api.getWholeImage('A.PNG')).toEqual([
        {
          src: 'eeip:///a.png',
          width: 3,
          height: 4,
        },
      ]);
    });
  });

  it('returns raw data and global', () => {
    era.data = { no: [1] };
    era.global = { saves: {} };
    expect(api.raw()).toEqual({ data: era.data, global: era.global });
  });

  it('cleans pending listeners on reset', () => {
    api.inputKey = 'input-key';
    api.clearKey = 'clear-key';
    api.isContinue = true;
    api.resetParams();
    expect(era.cleanListener).toHaveBeenCalledWith('input-key');
    expect(era.cleanListener).toHaveBeenCalledWith('clear-key');
    expect(api.inputKey).toBeUndefined();
    expect(api.clearKey).toBeUndefined();
    expect(api.isContinue).toBe(false);
  });

  it('sends text through the era connection', () => {
    api.text('print', 'hello', { align: 'left' });
    expect(era.connect).toHaveBeenCalledWith('print', {
      content: 'hello',
      config: { align: 'left' },
    });
  });

  it('initialises default data from static tables', () => {
    era.data = {
      callname: { 1: {} },
      flag: {},
      no: [1],
      relation: { 1: {} },
    };
    era.staticData = {
      chara: { 1: { name: 'A' } },
      flag: { 1: 1, 2: 1 },
      relationship: { callname: {}, relation: {} },
    };
    api.fillData();
    expect(era.data.flag[1]).toBe(0);
    expect(era.data.callname[1][-1]).toBe('A');
    expect(era.data.callname[1][-2]).toBe('A');
  });
});
