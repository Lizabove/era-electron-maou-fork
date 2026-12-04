import { describe, expect, it } from 'vitest';

import { engineCommand, lineType } from '@/renderer/utils/embedded';

describe('lineType', () => {
  it('numbers keys by declaration order', () => {
    expect(lineType).toMatchObject({
      button: 1,
      divider: 2,
      empty: 3,
      image: 4,
      'image.whole': 5,
      inColRows: 6,
      lineChart: 7,
      lineUp: 8,
      multiCol: 9,
      progress: 10,
      text: 11,
    });
  });
});

describe('engineCommand', () => {
  it('numbers keys by declaration order', () => {
    expect(engineCommand).toMatchObject({
      config: 1,
      copyright: 2,
      downloadEnd: 3,
      downloadFailed: 4,
      downloadStart: 5,
      newVersion: 6,
      resize: 7,
      restart: 8,
      saveConfig: 9,
      start: 10,
      version: 11,
    });
  });
});
