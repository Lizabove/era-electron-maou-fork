// @vitest-environment jsdom
// Modified from EraElectron v5.0.0 (GPL-2.0-only) by Lizabove (2026-11-19 ~ 2026-12-04): added tests for ModernShell, __ui intents, and right-hold fast-forward.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';

vi.mock('element-plus', () => {
  const message = Object.assign(vi.fn(), {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
  });
  return {
    ElMessage: message,
    ElMessageBox: { prompt: vi.fn() },
    ElNotification: vi.fn(),
  };
});
vi.mock('chart.js', () => ({
  CategoryScale: {},
  Chart: { register: vi.fn() },
  Colors: {},
  Legend: {},
  LinearScale: {},
  LineElement: {},
  PointElement: {},
  Title: {},
  Tooltip: {},
}));
vi.mock('chartjs-plugin-annotation', () => ({ default: {} }));
vi.mock('vue-chartjs', () => ({
  Line: { name: 'Line', template: '<canvas />' },
}));

import connector from '@/renderer/utils/connector';
import { lineType } from '@/renderer/utils/embedded';

const stubs = {
  'config-dialog': true,
  'copyright-dialog': true,
  'el-col': { template: '<div><slot /></div>' },
  'el-container': { template: '<div><slot /></div>' },
  'el-input': {
    methods: {
      focus() {
        this.focused = true;
      },
    },
    template: '<input />',
  },
  'el-main': { template: '<div><slot /></div>' },
  'el-row': { template: '<div><slot /></div>' },
  'el-scrollbar': {
    computed: {
      wrapRef() {
        return { scrollHeight: 0 };
      },
    },
    methods: {
      setScrollTop() {},
    },
    template: '<div><slot /></div>',
  },
  'print-block': true,
};

let handlers;

async function mountApp(stubOverrides = {}) {
  const App = (await import('@/renderer/app.vue')).default;
  return mount(App, { global: { stubs: { ...stubs, ...stubOverrides } } });
}

function createPrintBlockStub() {
  const counter = { mounts: 0 };
  return {
    counter,
    stub: {
      setup() {
        ++counter.mounts;
        return () => null;
      },
    },
  };
}

describe('app.vue', () => {
  beforeEach(() => {
    handlers = {};
    // jsdom has no 2d context; app.vue probes it inside a try/catch.
    HTMLCanvasElement.prototype.getContext = () => null;
    vi.spyOn(connector, 'register').mockImplementation((action, handler) => {
      handlers[action] = handler;
    });
    vi.spyOn(connector, 'registerMenu').mockImplementation(() => {});
    vi.spyOn(connector, 'ready').mockImplementation(() => {});
    vi.spyOn(connector, 'returnInput').mockImplementation(() => {});
    vi.spyOn(connector, 'saveConfig').mockImplementation(() => {});
    vi.spyOn(connector, 'restart').mockImplementation(() => {});
    window.findInPage = { find: vi.fn(), listen: vi.fn() };
    window.ipc = { load: vi.fn(), listen: vi.fn() };
  });

  it('registers the renderer connectors on mount', async () => {
    await mountApp();
    expect(window.ere).toBeDefined();
    expect(handlers).toHaveProperty('print');
    expect(handlers).toHaveProperty('printButton');
    expect(handlers).toHaveProperty('clear');
    expect(window.findInPage.listen).toHaveBeenCalled();
  });

  it('builds text lines', async () => {
    await mountApp();
    handlers.print({ config: {}, content: 'a\nb' });
    const line = window.ere.showLines().at(-1);
    expect(line.type).toBe(lineType.text);
    expect(line.contents).toEqual(['a', 'b']);
  });

  it('builds button lines and tracks accelerators', async () => {
    const warn = vi.spyOn(console, 'log').mockImplementation(() => {});
    await mountApp();
    handlers.printButton({ accelerator: 1, config: {}, content: 'go' });
    handlers.printButton({ accelerator: 1, config: {}, content: 'go2' });
    const line = window.ere.showLines().at(-1);
    expect(line.type).toBe(lineType.button);
    expect(line.contents).toEqual(['[1] go2']);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('builds divider lines', async () => {
    await mountApp();
    handlers.drawLine({ config: { content: 'D', isSolid: true } });
    const line = window.ere.showLines().at(-1);
    expect(line.type).toBe(lineType.divider);
    expect(line.border).toBe('solid');
    expect(line.position).toBe('center');
  });

  it('clamps progress values', async () => {
    await mountApp();
    handlers.printProgress({
      config: { duration: -1, height: 100 },
      inContent: 'in',
      outContent: 'out',
      percentage: 250,
    });
    const line = window.ere.showLines().at(-1);
    expect(line.percentage).toBe(100);
    expect(line.height).toBe(24);
    expect(line.transition).toBe('width 0.6s ease');
  });

  it('returns the new line count on clear', async () => {
    await mountApp();
    handlers.clear({ clearKey: 'ck', lineCount: 5 });
    expect(connector.returnInput).toHaveBeenCalledWith('ck', 0);
  });

  it('trims lines from the top when over window.limit and disableClear', async () => {
    await mountApp();
    handlers.setConfig({
      config: { system: { disableClear: true }, window: { limit: 3 } },
    });
    for (let i = 0; i < 6; ++i) {
      handlers.print({ config: {}, content: `line${i}` });
    }
    const lines = window.ere.showLines();
    expect(lines).toHaveLength(3);
    expect(lines.map((l) => l.contents[0])).toEqual([
      'line3',
      'line4',
      'line5',
    ]);
  });

  it('assigns stable unique ids so head trimming reuses rows', async () => {
    await mountApp();
    handlers.setConfig({
      config: { system: { disableClear: true }, window: { limit: 2 } },
    });
    handlers.print({ config: {}, content: 'a' });
    handlers.print({ config: {}, content: 'b' });
    const ids = window.ere.showLines().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    handlers.print({ config: {}, content: 'c' });
    const after = window.ere.showLines();
    expect(after.map((l) => l.id)).toEqual([ids[1], expect.any(Number)]);
  });

  it('reuses rows by position when disableClear is off', async () => {
    const { counter, stub } = createPrintBlockStub();
    await mountApp({ 'print-block': stub });
    handlers.printProgress({
      config: {},
      inContent: 'in',
      outContent: 'out',
      percentage: 10,
    });
    await nextTick();
    handlers.clear({ lineCount: 5 });
    handlers.printProgress({
      config: {},
      inContent: 'in',
      outContent: 'out',
      percentage: 20,
    });
    await nextTick();
    expect(counter.mounts).toBe(1);
  });

  it('keeps stable row keys when head trimming with disableClear on', async () => {
    const { counter, stub } = createPrintBlockStub();
    await mountApp({ 'print-block': stub });
    handlers.setConfig({
      config: { system: { disableClear: true }, window: { limit: 2 } },
    });
    handlers.print({ config: {}, content: 'a' });
    handlers.print({ config: {}, content: 'b' });
    await nextTick();
    expect(counter.mounts).toBe(2);
    handlers.print({ config: {}, content: 'c' });
    await nextTick();
    expect(counter.mounts).toBe(3);
  });

  it('sets the document title from game base and titles', async () => {
    await mountApp();
    handlers.setGameBase({
      author: 'me',
      gameCode: 'C',
      title: 'T',
      version: 1000,
    });
    expect(document.title).toBe('T v1.0 @ C');

    handlers.setTitle('plain');
    expect(document.title).toBe('plain');
  });

  it('handles pure __ui print frames as hidden placeholders without losing line counts', async () => {
    await mountApp();
    handlers.setConfig({
      config: {
        system: { collapseBlankLines: true },
        window: { shell: 'classic' },
      },
    });
    handlers.print({
      config: {
        __ui: { v: 1, op: 'scene', payload: { scene: 'hub' } },
      },
      content: '',
    });

    const lines = window.ere.showLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      show: false,
      type: lineType.text,
      __uiOnly: true,
    });
    expect(window.ere.showShellState().uiCount).toBe(1);
    expect(window.ere.showShellState().lastOp).toBe('scene');
    expect(window.ere.showShellState().scene).toEqual({ scene: 'hub' });

    handlers.print({ config: {}, content: 'visible line' });
    handlers.clear({ clearKey: 'q0', lineCount: 0 });
    expect(connector.returnInput).toHaveBeenLastCalledWith('q0', 2);

    handlers.clear({ clearKey: 'q1', lineCount: 1 });
    expect(connector.returnInput).toHaveBeenLastCalledWith('q1', 1);
    expect(window.ere.showLines()).toHaveLength(1);
  });

  it('dispatches config.__ui on printButton and drawLine while preserving visible rendering', async () => {
    await mountApp();
    handlers.printButton({
      accelerator: 1,
      config: {
        __ui: { v: 1, op: 'choices', payload: { items: [1] } },
      },
      content: 'Start',
    });
    handlers.drawLine({
      config: {
        __ui: { v: 1, op: 'toast', payload: { text: 'ok' } },
        content: '---',
      },
    });

    const lines = window.ere.showLines();
    expect(lines).toHaveLength(2);
    expect(lines[0].type).toBe(lineType.button);
    expect(lines[0].show).not.toBe(false);
    expect(lines[1].type).toBe(lineType.divider);
    expect(lines[1].show).not.toBe(false);
    expect(window.ere.showShellState().uiCount).toBe(2);
    expect(window.ere.showShellState().choices).toEqual({ items: [1] });
    expect(window.ere.showShellState().toasts).toEqual([{ text: 'ok' }]);
  });

  it('switches shell mode between classic and modern via setConfig', async () => {
    const wrapper = await mountApp();
    expect(window.ere.showShellState().mode).toBe('classic');
    expect(wrapper.find('[data-shell="classic"]').exists()).toBe(true);
    expect(wrapper.find('[data-shell="modern"]').exists()).toBe(false);

    handlers.setConfig({ config: { window: { shell: 'modern' } } });
    await nextTick();
    expect(window.ere.showShellState().mode).toBe('modern');
    expect(wrapper.find('[data-shell="modern"]').exists()).toBe(true);
    expect(wrapper.find('[data-shell="classic"]').exists()).toBe(false);

    handlers.setConfig({ config: { window: { shell: 'classic' } } });
    await nextTick();
    expect(window.ere.showShellState().mode).toBe('classic');
    expect(wrapper.find('[data-shell="classic"]').exists()).toBe(true);
  });

  it('advances waitAnyKey on right mouse hold without sticky continue or multi-choice auto-pick', async () => {
    vi.useFakeTimers();
    try {
      await mountApp();
      handlers.prepare();
      handlers.input({ config: { any: true }, inputKey: 'k1' });

      window.dispatchEvent(new MouseEvent('mousedown', { button: 2 }));
      expect(connector.returnInput).toHaveBeenCalledWith('k1', {
        continue: false,
        val: ' ',
      });

      handlers.input({ config: { any: true }, inputKey: 'k2' });
      vi.advanceTimersByTime(150);
      expect(connector.returnInput).toHaveBeenCalledWith('k2', {
        continue: false,
        val: ' ',
      });

      handlers.printButton({ accelerator: 1, config: {}, content: 'A' });
      handlers.printButton({ accelerator: 2, config: {}, content: 'B' });
      handlers.input({ config: { any: false }, inputKey: 'k3' });
      vi.advanceTimersByTime(60);
      expect(connector.returnInput).not.toHaveBeenCalledWith(
        'k3',
        expect.anything(),
      );

      window.dispatchEvent(new MouseEvent('mouseup', { button: 2 }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('starts right-hold timer before waitAnyKey arrives and advances subsequent battle frames cleanly', async () => {
    vi.useFakeTimers();
    try {
      await mountApp();
      handlers.prepare();
      // Right mouse held down during transition while any is not yet active
      window.dispatchEvent(new MouseEvent('mousedown', { button: 2 }));

      handlers.input({
        config: { any: true, hideInput: true, useRule: false },
        inputKey: 'k_battle_1',
      });
      vi.advanceTimersByTime(150);
      expect(connector.returnInput).toHaveBeenCalledWith('k_battle_1', {
        continue: false,
        val: ' ',
      });

      handlers.printButton({ accelerator: 1, config: {}, content: '继续' });
      handlers.printButton({ accelerator: 2, config: {}, content: '撤退' });
      handlers.input({ config: { any: false }, inputKey: 'k_choice' });
      vi.advanceTimersByTime(60);
      expect(connector.returnInput).not.toHaveBeenCalledWith(
        'k_choice',
        expect.anything(),
      );

      window.dispatchEvent(new MouseEvent('mouseup', { button: 2 }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders pure-text top-right hot-update percentage badge and dispatches reload/restart actions', async () => {
    let statusHandler = null;
    const reloadGame = vi.fn();
    const restartToApply = vi.fn();
    window.hotUpdate = {
      onStatus: vi.fn((cb) => {
        statusHandler = cb;
        return () => {
          statusHandler = null;
        };
      }),
      reloadGame,
      restartToApply,
    };

    try {
      const wrapper = await mountApp();
      expect(wrapper.find('[data-hotupdate-badge]').exists()).toBe(false);

      statusHandler({
        stage: 'downloading',
        versionName: '1.2.3',
        percent: 42,
        completedFiles: 3,
        totalFiles: 7,
      });
      await nextTick();
      expect(wrapper.find('[data-hotupdate-badge]').text()).toContain(
        '检测到更新 v1.2.3 · 42%',
      );

      statusHandler({
        stage: 'ready-reload',
        versionName: '1.2.3',
      });
      await nextTick();
      expect(wrapper.find('[data-hotupdate-badge]').text()).toContain(
        'v1.2.3 已就绪 · 点击重载',
      );
      await wrapper.find('.era-hotupdate-text').trigger('click');
      expect(reloadGame).toHaveBeenCalledTimes(1);

      statusHandler({
        stage: 'ready-restart',
        versionName: '1.2.3',
        hasEngineUpdate: true,
      });
      await nextTick();
      expect(wrapper.find('[data-hotupdate-badge]').text()).toContain(
        'v1.2.3 已就绪（含界面） · 点击重启',
      );
      await wrapper.find('.era-hotupdate-text').trigger('click');
      expect(restartToApply).toHaveBeenCalledTimes(1);
    } finally {
      delete window.hotUpdate;
    }
  });
});
