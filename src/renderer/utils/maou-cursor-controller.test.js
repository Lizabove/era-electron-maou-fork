// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  destroyMaouCursor,
  getCursorPrefs,
  initMaouCursor,
  setCursorBusy,
  updateCursorPrefs,
} from '@/renderer/utils/maou-cursor-controller';

describe('maou-cursor-controller', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.customCursor;
    delete document.documentElement.dataset.cursorSize;
    delete document.documentElement.dataset.cursorBusy;
    HTMLCanvasElement.prototype.getContext = () => null;
  });

  afterEach(() => {
    destroyMaouCursor();
  });

  it('initializes root attributes and trail canvas, and persists prefs via updateCursorPrefs', () => {
    const prefs = initMaouCursor();
    expect(prefs).toMatchObject({
      enabled: true,
      size: 'standard',
      trailMode: 'both',
      ripple: true,
    });
    expect(document.documentElement.dataset.customCursor).toBe('on');
    expect(document.documentElement.dataset.cursorSize).toBe('standard');
    expect(document.getElementById('maou-cursor-trail-canvas')).not.toBeNull();

    const updated = updateCursorPrefs({
      size: 'large',
      trailMode: 'sparks',
      ripple: false,
    });
    expect(updated.size).toBe('large');
    expect(updated.trailMode).toBe('sparks');
    expect(updated.ripple).toBe(false);
    expect(document.documentElement.dataset.cursorSize).toBe('large');

    const stored = JSON.parse(
      window.localStorage.getItem('maou_redux_cursor_prefs_v1'),
    );
    expect(stored.size).toBe('large');
    expect(stored.trailMode).toBe('sparks');
    expect(stored.ripple).toBe(false);

    updateCursorPrefs({ enabled: false });
    expect(document.documentElement.dataset.customCursor).toBe('off');
  });

  it('toggles busy attribute and spawns click ripple only when enabled and ripple=true', () => {
    vi.useFakeTimers();
    try {
      initMaouCursor({ enabled: true, ripple: true, trailMode: 'off' });

      setCursorBusy(true);
      expect(document.documentElement.dataset.cursorBusy).toBe('on');
      setCursorBusy(false);
      expect(document.documentElement.dataset.cursorBusy).toBeUndefined();

      document.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 120, clientY: 80 }),
      );
      expect(document.querySelectorAll('.maou-cursor-ripple')).toHaveLength(1);
      vi.advanceTimersByTime(400);
      expect(document.querySelectorAll('.maou-cursor-ripple')).toHaveLength(0);

      updateCursorPrefs({ ripple: false });
      document.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 120, clientY: 80 }),
      );
      expect(document.querySelectorAll('.maou-cursor-ripple')).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('restores saved prefs on init and cleans up on destroy', () => {
    window.localStorage.setItem(
      'maou_redux_cursor_prefs_v1',
      JSON.stringify({
        enabled: false,
        size: 'large',
        trailMode: 'ribbon',
        ripple: false,
      }),
    );
    const loaded = initMaouCursor();
    expect(loaded).toMatchObject({
      enabled: false,
      size: 'large',
      trailMode: 'ribbon',
      ripple: false,
    });
    expect(document.documentElement.dataset.customCursor).toBe('off');
    expect(document.documentElement.dataset.cursorSize).toBe('large');

    destroyMaouCursor();
    expect(document.getElementById('maou-cursor-trail-canvas')).toBeNull();
    expect(getCursorPrefs().size).toBe('large');
  });
});
