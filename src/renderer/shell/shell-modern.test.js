// @vitest-environment jsdom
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

import BacklogDrawer from '@/renderer/shell/BacklogDrawer.vue';
import StorySidebar from '@/renderer/shell/StorySidebar.vue';
import {
  clearBacklog,
  closeDrawers,
  dispatchUiIntent,
  extractBacklogItems,
  getShellSnapshot,
  pushBacklogPassage,
  resetShellState,
  shellState,
  toggleBacklog,
  toggleLeftDrawer,
  toggleRightDrawer,
} from '@/renderer/shell/shell-store';
import connector from '@/renderer/utils/connector';
import { lineType } from '@/renderer/utils/embedded';

const appStubs = {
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
        return { scrollTop: 120, scrollHeight: 240, clientHeight: 120 };
      },
    },
    methods: {
      setScrollTop() {},
    },
    template: '<div><slot /></div>',
  },
  'print-block': true,
};

describe('M1 modern shell & backlog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetShellState();
  });

  it('extracts backlog prose, list colors and dividers while skipping hidden/empty rows', () => {
    const items = extractBacklogItems([
      { type: lineType.text, contents: [], show: false, __uiOnly: true },
      { type: lineType.empty },
      { type: lineType.lineUp },
      {
        type: lineType.text,
        isList: false,
        contents: ['第一段旁白'],
        color: '#a9d3ff',
      },
      {
        type: lineType.text,
        isList: true,
        contents: [
          { content: '「对话', color: '#ffb069' },
          { isBlank: 2 },
          { content: '正文」', color: '#ffb069' },
        ],
      },
      { type: lineType.divider, content: '章节分割' },
      { type: lineType.button, contents: ['[1] 继续'] },
    ]);

    expect(items).toEqual([
      { kind: 'text', text: '第一段旁白', color: '#a9d3ff' },
      { kind: 'text', text: '「对话  正文」', color: '#ffb069' },
      { kind: 'divider', text: '章节分割' },
      { kind: 'choices', items: ['[1] 继续'] },
    ]);
  });

  it('caps backlog passages and manages exclusive drawer toggles', () => {
    expect(
      pushBacklogPassage([{ type: lineType.button, contents: ['[0] 返回'] }]),
    ).toBe(false);

    for (let i = 1; i <= 45; i += 1) {
      expect(
        pushBacklogPassage([{ type: lineType.text, contents: [`段落 ${i}`] }]),
      ).toBe(true);
    }
    expect(shellState.backlog).toHaveLength(40);
    expect(shellState.backlog[0].items[0].text).toBe('段落 6');

    toggleLeftDrawer(true);
    expect(shellState.leftDrawerOpen).toBe(true);
    toggleRightDrawer(true);
    expect(shellState.rightDrawerOpen).toBe(true);
    expect(shellState.leftDrawerOpen).toBe(false);
    toggleBacklog(true);
    expect(shellState.backlogOpen).toBe(true);
    expect(shellState.rightDrawerOpen).toBe(false);
    closeDrawers();
    expect(shellState.backlogOpen).toBe(false);

    clearBacklog();
    expect(getShellSnapshot('modern').backlogCount).toBe(0);
  });

  it('renders StorySidebar standby without fake stats, then syncs live sidebar data and shortcuts', async () => {
    const wrapper = mount(StorySidebar, {
      props: {
        gameBase: { title: '魔王 Redux', version: 1000001 },
        sidebar: null,
        backlogCount: 3,
        activeAccelerators: [200, 998],
        inputEnabled: true,
      },
    });

    expect(wrapper.text()).not.toContain('DoL 阅读壳层');
    expect(wrapper.text()).not.toContain('P0 兼容模式');
    expect(wrapper.text()).not.toContain('切换为经典单栏文字界面');
    expect(wrapper.text()).not.toContain('12,480');

    const saveBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('保存'));
    const loadBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('读取'));
    expect(saveBtn.attributes('disabled')).toBeUndefined();
    expect(loadBtn.attributes('disabled')).toBeDefined();

    await saveBtn.trigger('click');
    expect(wrapper.emitted('trigger-shortcut')).toEqual([['200']]);

    await wrapper.setProps({
      sidebar: {
        world: {
          dateLabel: '第 1 年 5 月 15 日',
          periodLabel: '夜晚',
          moonNote: '《满月》',
          gold: '24,500 pts.',
        },
        master: {
          name: '魔王',
          levelText: 'Lv.12',
          bars: [{ label: '体力', cur: 9000, max: 10000, variant: 'hp' }],
        },
        target: {
          name: '露露姆',
          tags: [{ label: '魅魔', tone: 'pink' }],
          bars: [{ label: '气力', cur: 1200, max: 2000, variant: 'sp' }],
        },
      },
    });
    expect(wrapper.text()).toContain('24,500 pts.');
    expect(wrapper.text()).toContain('9000/10000');
    expect(wrapper.text()).toContain('露露姆');
  });

  it('renders BacklogDrawer entries and emits close without touching input', async () => {
    const wrapper = mount(BacklogDrawer, {
      props: {
        open: true,
        passages: [
          {
            id: 1,
            seq: 1,
            title: '王座厅',
            items: [{ kind: 'text', text: '过往对白', color: '#ffb069' }],
          },
        ],
      },
    });

    expect(wrapper.text()).toContain('过往对白');
    await wrapper.find('.backlog-close').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('integrates ModernShell backlog, Escape close without stealing input, selection guard, and classic switch', async () => {
    const handlers = {};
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

    const App = (await import('@/renderer/app.vue')).default;
    const wrapper = mount(App, { global: { stubs: appStubs } });

    handlers.setConfig({
      config: { window: { shell: 'modern', height: 720, width: 1280 } },
    });
    handlers.prepare();
    await nextTick();
    expect(document.body.classList.contains('era-shell-modern')).toBe(true);

    dispatchUiIntent({ op: 'scene', payload: { title: '序章场景' } });
    handlers.print({ config: {}, content: '第一幕剧情文字' });
    handlers.input({ config: { any: true }, inputKey: 'k0' });
    await nextTick();

    handlers.clear();
    await nextTick();
    expect(window.ere.showShellState().backlogCount).toBe(1);

    const openBacklogBtn = wrapper
      .findAll('.head-btn')
      .find((b) => b.text().includes('回看'));
    await openBacklogBtn.trigger('click');
    await nextTick();
    expect(wrapper.find('[aria-label="回看记录"]').exists()).toBe(true);

    handlers.input({ config: { any: true }, inputKey: 'k-any' });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('[aria-label="回看记录"]').exists()).toBe(false);
    expect(connector.returnInput).not.toHaveBeenCalled();

    // Text selection inside passage prevents accidental left-click advance
    const origGetSel = window.getSelection;
    window.getSelection = () => ({ toString: () => '选中一段文本' });
    await wrapper.find('.modern-passage-scroll').trigger('click');
    expect(connector.returnInput).not.toHaveBeenCalled();
    window.getSelection = origGetSel;

    // In-game one-way classic switch buttons are removed; shell stays configurable via native config
    expect(wrapper.text()).not.toContain('经典单栏');

    handlers.setConfig({
      config: { window: { shell: 'classic', height: 720, width: 1280 } },
    });
    await nextTick();
    expect(document.body.classList.contains('era-shell-modern')).toBe(false);
    wrapper.unmount();
  });

  it('scales passage text + UI scale via font buttons, advances on wheel down, and handles rapid left-clicks without swallow', async () => {
    const handlers = {};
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

    const App = (await import('@/renderer/app.vue')).default;
    const wrapper = mount(App, {
      global: { stubs: appStubs },
    });
    handlers.setConfig({
      config: {
        window: { shell: 'modern', height: 1080, width: 1920, fontSize: 16 },
      },
    });
    handlers.prepare();
    handlers.print({ config: {}, content: '第一段正文' });
    handlers.input({ config: { any: true }, inputKey: 'k-ux-1' });
    await nextTick();

    // 1. Text line must not hardcode 1rem inline so it inherits passageStyle
    //    (print-block 在本测试里被 stub 掉，直接断言行数据上的 fontSize)
    const passageLine = window.ere
      .showLines()
      .find((l) => (l.contents || []).some((c) => String(c).includes('第一段正文')));
    expect(passageLine).toBeTruthy();
    expect(passageLine.fontSize).not.toBe('1rem');

    const incBtn = wrapper.find('[data-font-inc]');
    await incBtn.trigger('click');
    await nextTick();
    const shellStyle = wrapper.find('.era-modern-shell').attributes('style') || '';
    expect(shellStyle).toContain('--era-ui-scale');
    expect(shellStyle).not.toContain('--era-ui-scale: 1;');

    // 2. Wheel up does not advance; wheel down advances once then respects cooldown
    const scrollEl = wrapper.find('.modern-passage-scroll');
    await scrollEl.trigger('wheel', { deltaY: -120 });
    expect(connector.returnInput).not.toHaveBeenCalled();

    await scrollEl.trigger('wheel', { deltaY: 120 });
    expect(connector.returnInput).toHaveBeenCalledTimes(1);
    expect(connector.returnInput).toHaveBeenLastCalledWith('k-ux-1', {
      val: '',
      continue: false,
    });

    // Immediate second wheel within cooldown is ignored
    handlers.input({ config: { any: true }, inputKey: 'k-ux-2' });
    await nextTick();
    await scrollEl.trigger('wheel', { deltaY: 120 });
    expect(connector.returnInput).toHaveBeenCalledTimes(1);

    // 3. Rapid double-click (detail=2) calls preventDefault on mousedown and advances cleanly
    const mdEvent = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      detail: 2,
      clientX: 100,
      clientY: 100,
    });
    scrollEl.element.dispatchEvent(mdEvent);
    expect(mdEvent.defaultPrevented).toBe(true);
    await scrollEl.trigger('click', { button: 0, clientX: 101, clientY: 101 });
    expect(connector.returnInput).toHaveBeenCalledTimes(2);
    expect(connector.returnInput).toHaveBeenLastCalledWith('k-ux-2', {
      val: '',
      continue: false,
    });

    // Drag gesture (>= 5px) does not advance
    handlers.input({ config: { any: true }, inputKey: 'k-ux-3' });
    await nextTick();
    scrollEl.element.dispatchEvent(
      new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        detail: 1,
        clientX: 100,
        clientY: 100,
      }),
    );
    await scrollEl.trigger('click', { button: 0, clientX: 120, clientY: 100 });
    expect(connector.returnInput).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });

  it('preserves NBSP alignment and multi-span spacing for juel settlement rows while stripping UI emojis', async () => {
    const { stripShellEmojiPreserveLayout } = await import(
      '@/renderer/shell/shell-assets'
    );
    const nbsp = '\u00a0';
    // Plain aligned spans without emojis must remain 100% verbatim
    expect(stripShellEmojiPreserveLayout(`${nbsp.repeat(7)}0`)).toBe(
      `${nbsp.repeat(7)}0`,
    );
    expect(stripShellEmojiPreserveLayout(' + ')).toBe(' + ');
    expect(stripShellEmojiPreserveLayout(`)${nbsp.repeat(12)}= `)).toBe(
      `)${nbsp.repeat(12)}= `,
    );
    expect(stripShellEmojiPreserveLayout(') - ')).toBe(') - ');
    // Functional UI emoji is stripped without collapsing NBSP alignment; dialogue marks stay intact
    expect(stripShellEmojiPreserveLayout('⚠️ 警报  ❤')).toBe('警报  ❤');
    expect(stripShellEmojiPreserveLayout(`📊 ${nbsp.repeat(4)}总账`)).toBe(
      `${nbsp.repeat(4)}总账`,
    );
    // Extended symbols (⛔/⏳/❌) and ZWJ sequences (👩‍🔬) are stripped cleanly
    expect(stripShellEmojiPreserveLayout('⛔ 禁行 ⏳ 等待 ❌ 失败 👩‍🔬 主管 ❤')).toBe(
      '禁行 等待 失败 主管 ❤',
    );
  });

  it('forwards window Space/Enter/printable keys for any-wait fast-forward without focus, while respecting overlays', async () => {
    const handlers = {};
    vi.spyOn(connector, 'register').mockImplementation((action, handler) => {
      handlers[action] = handler;
    });
    vi.spyOn(connector, 'registerMenu').mockImplementation(() => {});
    vi.spyOn(connector, 'ready').mockImplementation(() => {});
    const returnSpy = vi.spyOn(connector, 'returnInput').mockImplementation(() => {});
    vi.spyOn(connector, 'saveConfig').mockImplementation(() => {});
    vi.spyOn(connector, 'restart').mockImplementation(() => {});
    window.findInPage = { find: vi.fn(), listen: vi.fn() };
    window.ipc = { load: vi.fn(), listen: vi.fn() };

    const App = (await import('@/renderer/app.vue')).default;
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { stubs: appStubs },
    });
    try {
      handlers.setConfig({
        config: {
          window: { shell: 'modern', height: 1080, width: 1920, fontSize: 16 },
        },
      });
      handlers.prepare();
      await nextTick();
      // Move focus away from el-input (e.g. after clicking a stage button)
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      handlers.input({ config: { any: true, hideInput: true }, inputKey: 'k-ff-1' });
      await nextTick();
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', cancelable: true }),
      );
      expect(returnSpy).toHaveBeenCalledWith('k-ff-1', {
        val: '',
        continue: false,
      });

      handlers.input({ config: { any: true, hideInput: true }, inputKey: 'k-ff-2' });
      toggleBacklog(true);
      await nextTick();
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
      );
      expect(returnSpy).not.toHaveBeenCalledWith('k-ff-2', expect.anything());

      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
      );
      await nextTick();
      expect(shellState.backlogOpen).toBe(false);
      expect(returnSpy).not.toHaveBeenCalledWith('k-ff-2', expect.anything());

      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', cancelable: true }),
      );
      expect(returnSpy).toHaveBeenCalledWith('k-ff-2', {
        val: '',
        continue: false,
      });

      handlers.input({ config: { any: false }, inputKey: 'k-choice' });
      await nextTick();
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', cancelable: true }),
      );
      expect(returnSpy).not.toHaveBeenCalledWith('k-choice', expect.anything());
    } finally {
      wrapper.unmount();
    }
  });
});
