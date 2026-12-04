import { describe, expect, it } from 'vitest';

import {
  embeddedTableNames,
  extNames,
  loggerLevelEnum,
  resTypeEnum,
  staticFormatPriority,
  staticFormatRegex,
} from '@/era/const';

describe('resTypeEnum', () => {
  it('assigns image=0 and audio=1', () => {
    expect(resTypeEnum).toEqual({ image: 0, audio: 1 });
  });
});

describe('extNames', () => {
  it('maps image extensions', () => {
    ['gif', 'jpeg', 'jpg', 'png', 'svg', 'webp'].forEach((ext) =>
      expect(extNames[ext]).toBe(resTypeEnum.image),
    );
  });

  it('maps audio extensions', () => {
    ['flac', 'mp3', 'wav', 'wma'].forEach((ext) =>
      expect(extNames[ext]).toBe(resTypeEnum.audio),
    );
  });
});

describe('loggerLevelEnum', () => {
  it('assigns increasing levels and exposes its keys', () => {
    expect(loggerLevelEnum).toMatchObject({
      debug: 0,
      error: 1,
      info: 2,
      warn: 3,
    });
    expect(loggerLevelEnum.keys).toEqual(['debug', 'error', 'info', 'warn']);
  });
});

describe('embeddedTableNames', () => {
  it('marks embedded tables', () => {
    expect(embeddedTableNames.chara).toBeUndefined();
    expect(embeddedTableNames.base).toBe(1);
    expect(embeddedTableNames.global).toBe(1);
  });
});

describe('static format config', () => {
  it('orders formats by priority', () => {
    expect(staticFormatPriority).toEqual(['yml', 'json', 'csv']);
  });

  it('matches chara files with each format', () => {
    expect(staticFormatRegex[0].test('chara1.yml')).toBe(true);
    expect(staticFormatRegex[1].test('chara1.json')).toBe(true);
    expect(staticFormatRegex[2].test('chara1.csv')).toBe(true);
  });
});
