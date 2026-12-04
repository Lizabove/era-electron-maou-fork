import { describe, expect, it } from 'vitest';

import EraResource from '@/era/model/era-resource';
import { resTypeEnum } from '@/era/const';

describe('EraResource', () => {
  it('detects image resources and keeps geometry', () => {
    const res = new EraResource('cg/a.png', 1, 2, 3, 4, 5, 6);
    expect(res.type).toBe(resTypeEnum.image);
    expect(res).toMatchObject({
      x: 1,
      y: 2,
      width: 3,
      height: 4,
      posX: 5,
      posY: 6,
    });
  });

  it('defaults image geometry to 0', () => {
    const res = new EraResource('cg/a.jpg');
    expect(res).toMatchObject({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      posX: 0,
      posY: 0,
    });
  });

  it('detects audio resources', () => {
    const res = new EraResource('bgm/theme.mp3');
    expect(res.type).toBe(resTypeEnum.audio);
  });

  it('throws on unsupported extensions', () => {
    expect(() => new EraResource('cg/a.txt')).toThrow(/unsupported resource!/);
  });

  describe('generateUrl', () => {
    it('prefixes image paths with eeip://', () => {
      const res = new EraResource('a.png');
      res.generateUrl('/root');
      expect(res.path).toBe('eeip:///root/a.png');
    });

    it('prefixes audio paths with emip://', () => {
      const res = new EraResource('a.mp3');
      res.generateUrl('/root');
      expect(res.path).toBe('emip:///root/a.mp3');
    });

    it('leaves http paths untouched', () => {
      const res = new EraResource('http://host/a.png');
      res.generateUrl('/root');
      expect(res.path).toBe('http://host/a.png');
    });
  });
});
