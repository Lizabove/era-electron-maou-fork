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

import TrainCommandDock from '@/renderer/shell/TrainCommandDock.vue';
import TrainStatusPanel from '@/renderer/shell/TrainStatusPanel.vue';
import {
  dispatchUiIntent,
  finalizePendingTrainSoftClear,
  notifyShellClear,
  resetShellState,
  shellState,
} from '@/renderer/shell/shell-store';
import connector from '@/renderer/utils/connector';

const PHYSICAL_AXES = [
  [0, 'C阴核', 2, 1200, 3000, 33.3],
  [1, 'V私处', 1, 300, 1000, 22.2],
  [2, 'A肛门', 0, 0, 100, 0],
  [14, 'B乳房', 1, 500, 1000, 44.4],
  [17, 'M口部', 0, 50, 100, 50],
  [16, 'U尿道', 0, 0, 100, 0],
  [15, 'F局部', 0, 0, 100, 0],
  [3, '润滑', 2, 2000, 3000, 50],
  [20, 'V润', 1, 400, 1000, 33.3],
  [21, 'A润', 0, 20, 100, 20],
].map(([id, label, lv, cur, next, pct]) => ({
  id,
  label,
  lv,
  cur,
  next,
  pct,
  displayText: `LV${lv} ${cur}/${next}`,
}));

const MENTAL_AXES = [
  [4, '恭顺', 1, 450, 1000, 38.9],
  [5, '欲情', 3, 4500, 10000, 21.4],
  [6, '屈服', 1, 200, 1000, 11.1],
  [7, '习得', 0, 80, 100, 80],
  [8, '耻情', 1, 350, 1000, 27.8],
  [9, '苦痛', 0, 0, 100, 0],
  [10, '恐怖', 0, 0, 100, 0],
  [11, '反感', 0, 0, 100, 0],
  [12, '不快', 0, 0, 100, 0],
  [13, '抑郁', 0, 0, 100, 0],
].map(([id, label, lv, cur, next, pct]) => ({
  id,
  label,
  lv,
  cur,
  next,
  pct,
  displayText: `LV${lv} ${cur}/${next}`,
}));

const sampleTrainStatus = {
  header: {
    targetCid: 17,
    targetName: '玛奥',
    targetCallname: '玛奥',
    clothText: '全裸姿态',
    isAssiPlay: false,
    playerName: '魔王',
    assiName: '露露姆',
    prevComName: '爱抚',
  },
  specialGauges: [
    {
      id: 'ejac-master',
      label: '射精（魔王）',
      cur: 4200,
      max: 10000,
      variant: 'ejac',
      suffix: '避孕套使用中',
    },
    {
      id: 'milk-target',
      label: '母乳（玛奥）',
      cur: 1500,
      max: 10000,
      variant: 'milk',
      suffix: '',
    },
    {
      id: 'urine-player',
      label: '尿意（魔王）',
      cur: 5600,
      max: 10000,
      variant: 'urine-ready',
      thresholdPct: 50,
      suffix: '可浴尿',
    },
  ],
  exCounters: [
    { id: 0, label: '阴蒂绝顶', count: 2 },
    { id: 3, label: '乳房绝顶', count: 1 },
  ],
  sceneTags: ['浴室PLAY中'],
  equipTags: ['媚药效果发挥中', '插入中'],
  physicalPalam: PHYSICAL_AXES,
  mentalPalam: MENTAL_AXES,
  denialPalam: { id: 100, label: '否定', cur: 350 },
};

const sampleTrainChoices = {
  commands: [
    {
      acc: 0,
      comId: 0,
      shownId: 0,
      label: '爱抚',
      category: 'caress',
      color: '#FFB6C1',
      blocked: false,
      fresh: true,
      active: false,
      ascended: false,
      tooltip: '轻柔爱抚全身',
    },
    {
      acc: 10,
      comId: 10,
      shownId: 10,
      label: '跳蛋',
      category: 'tool',
      color: '#6495ED',
      blocked: false,
      fresh: false,
      active: true,
      ascended: false,
      tooltip: '持续振动中',
    },
    {
      acc: 20,
      comId: 20,
      shownId: 120,
      label: '插入Ｇ点蹂躏⭐',
      category: 'v_sex',
      color: '#FFA500',
      blocked: false,
      fresh: false,
      active: false,
      ascended: true,
      tooltip: '升格特殊动作',
    },
    {
      acc: 38,
      comId: 38,
      shownId: 38,
      label: '口交（差一点）',
      category: 'service',
      color: '#7F7F7F',
      blocked: true,
      fresh: false,
      active: false,
      ascended: false,
      tooltip: '实行值差 4 点',
    },
    {
      acc: 40,
      comId: 40,
      shownId: 40,
      label: '打屁股',
      category: 'sm',
      color: '#FF6347',
      blocked: false,
      fresh: false,
      active: false,
      ascended: false,
      tooltip: '轻度痛觉调教',
    },
  ],
  recentItems: [
    {
      acc: 200,
      comId: 0,
      shownId: 0,
      label: '爱抚',
      blocked: false,
      active: false,
      ascended: false,
      color: '#FFB6C1',
      tooltip: '最近执行',
    },
  ],
  filters: [
    {
      acc: 909,
      label: '显示进阶',
      mask: 64,
      enabled: true,
      isShowAll: true,
      color: '#FFD700',
      tooltip: '显示差一点指令',
    },
    {
      acc: 904,
      label: '爱抚系过滤',
      mask: 1,
      enabled: false,
      isShowAll: false,
      color: '#FFB6C1',
      tooltip: '切换爱抚系过滤',
    },
  ],
  subMenus: [
    { acc: 900, label: '能力表示', tooltip: '查看目标能力' },
    { acc: 901, label: '污秽表示', tooltip: '查看污秽' },
    { acc: 999, label: '调教结束', tooltip: '结束本次调教' },
  ],
  showAll: true,
  hintText: '口交实行值还差 4 点',
  emptyNearMissNote: '',
  prevComName: '爱抚',
};

const appStubs = {
  'config-dialog': true,
  'copyright-dialog': true,
  'el-container': { template: '<div class="el-container"><slot /></div>' },
  'el-main': { template: '<main class="el-main"><slot /></main>' },
  'el-scrollbar': {
    computed: {
      wrapRef() {
        return { scrollHeight: 240, clientHeight: 120 };
      },
    },
    methods: {
      setScrollTop() {},
    },
    template: '<div class="el-scrollbar"><slot /></div>',
  },
  'el-row': { template: '<div class="el-row"><slot /></div>' },
  'el-col': { template: '<div class="el-col"><slot /></div>' },
  'el-input': {
    props: ['modelValue', 'disabled', 'placeholder'],
    emits: ['update:modelValue', 'input', 'keyup'],
    methods: {
      focus() {
        this.focused = true;
      },
    },
    template:
      '<input class="el-input-stub" :value="modelValue" :disabled="disabled" :placeholder="placeholder" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  'print-block': {
    props: ['line'],
    template:
      '<div class="stub-print-line">{{ (line?.contents || []).map((c) => (typeof c === "string" ? c : c?.content || "")).join("") }}</div>',
  },
};

function createConnectorMock() {
  const listeners = new Map();
  return {
    listeners,
    emit(channel, ...args) {
      const fn = listeners.get(channel);
      if (fn) {
        fn(...args);
      }
    },
    register(channel, fn) {
      listeners.set(channel, fn);
    },
  };
}

describe('M3 TrainStatusPanel, TrainCommandDock & ModernShell lifecycle', () => {
  beforeEach(() => {
    resetShellState();
  });

  it('TrainStatusPanel renders all 20 PALAM axes, special gauges, ex counters, and tags', () => {
    const wrapper = mount(TrainStatusPanel, {
      props: { status: sampleTrainStatus },
    });

    const palamRows = wrapper.findAll('.ts-palam-row');
    expect(palamRows).toHaveLength(20);
    expect(wrapper.text()).toContain('◆ 身体反应 (10 轴)');
    expect(wrapper.text()).toContain('◇ 心理状态 (10 轴)');
    expect(wrapper.text()).toContain('C阴核');
    expect(wrapper.text()).toContain('A润');
    expect(wrapper.text()).toContain('恭顺');
    expect(wrapper.text()).toContain('抑郁');
    expect(wrapper.text()).toContain('射精（魔王）');
    expect(wrapper.text()).toContain('避孕套使用中');
    expect(wrapper.text()).toContain('母乳（玛奥）');
    expect(wrapper.text()).toContain('阴蒂绝顶：2次');
    expect(wrapper.text()).toContain('浴室PLAY中');
    expect(wrapper.text()).toContain('插入中');
    expect(wrapper.find('[data-palam-id="100"]').text()).toContain('350');
  });

  it('TrainCommandDock handles 8-category tabs, badges, and clickable blocked near-miss buttons', async () => {
    const wrapper = mount(TrainCommandDock, {
      props: {
        train: sampleTrainChoices,
        inputEnabled: true,
      },
    });

    expect(wrapper.findAll('.train-cmd-btn')).toHaveLength(5);
    expect(wrapper.find('[data-cmd-acc="0"]').classes()).toContain('is-fresh');
    expect(wrapper.find('[data-cmd-acc="10"]').classes()).toContain(
      'is-active',
    );
    expect(wrapper.find('[data-cmd-acc="20"]').classes()).toContain(
      'is-ascended',
    );
    expect(wrapper.find('[data-cmd-acc="20"]').text()).toContain('⭐');

    const blockedBtn = wrapper.find('[data-cmd-acc="38"]');
    expect(blockedBtn.classes()).toContain('is-blocked');
    expect(blockedBtn.attributes('disabled')).toBeUndefined();
    await blockedBtn.trigger('click');
    expect(wrapper.emitted('trigger-action')?.[0]).toEqual([38]);

    await wrapper.find('[data-train-tab="service"]').trigger('click');
    expect(wrapper.findAll('.train-cmd-btn')).toHaveLength(1);
    expect(wrapper.find('.train-cmd-btn').text()).toContain('口交');

    await wrapper.find('[data-train-tab="sm"]').trigger('click');
    expect(wrapper.findAll('.train-cmd-btn')).toHaveLength(1);
    expect(wrapper.find('.train-cmd-btn').text()).toContain('打屁股');

    await wrapper.find('.recent-btn').trigger('click');
    expect(wrapper.emitted('trigger-action')?.[1]).toEqual([200]);

    await wrapper.find('.tool-pill.is-show-all').trigger('click');
    expect(wrapper.emitted('trigger-action')?.[2]).toEqual([909]);
  });

  it('App + ModernShell filters classic lines via trainLineWatermark, archives only post-watermark kojo to Backlog, and closes drawer on Escape', async () => {
    const bus = createConnectorMock();
    HTMLCanvasElement.prototype.getContext = () => null;
    const regSpy = vi
      .spyOn(connector, 'register')
      .mockImplementation((ch, fn) => bus.register(ch, fn));
    const menuSpy = vi
      .spyOn(connector, 'registerMenu')
      .mockImplementation(() => {});
    const retSpy = vi
      .spyOn(connector, 'returnInput')
      .mockImplementation(() => {});
    const readySpy = vi.spyOn(connector, 'ready').mockImplementation(() => {});
    const cfgSpy = vi
      .spyOn(connector, 'saveConfig')
      .mockImplementation(() => {});
    const restartSpy = vi
      .spyOn(connector, 'restart')
      .mockImplementation(() => {});
    window.findInPage = { find: vi.fn(), listen: vi.fn() };
    window.ipc = { load: vi.fn(), listen: vi.fn() };

    const App = (await import('@/renderer/app.vue')).default;
    const wrapper = mount(App, {
      global: { stubs: appStubs },
    });

    bus.emit('setConfig', {
      config: { window: { shell: 'modern', fontSize: 22 } },
      fixed: {},
    });
    bus.emit('setGameBase', { title: '魔王 Redux' });
    bus.emit('print', {
      content: '经典状态行：1日(午前)',
      config: { flush: true },
    });
    bus.emit('print', {
      content: '',
      config: {
        flush: true,
        __ui: {
          v: 1,
          op: 'scene',
          payload: {
            mode: 'train',
            title: '调教室 · 玛奥',
            subtitle: '第0年 1月1日 · 上午',
            rightTitle: '调教参数与槽位',
          },
        },
      },
    });
    bus.emit('print', {
      content: '',
      config: {
        flush: true,
        __ui: {
          v: 1,
          op: 'panel',
          payload: {
            id: 'train-status',
            title: '调教参数与槽位',
            data: sampleTrainStatus,
          },
        },
      },
    });
    bus.emit('print', {
      content: '',
      config: {
        flush: true,
        __ui: {
          v: 1,
          op: 'choices',
          payload: { train: sampleTrainChoices },
        },
      },
    });
    bus.emit('input', {
      inputKey: 'train-turn-1',
      config: { any: false, useRule: false },
    });
    await nextTick();

    expect(shellState.trainLineWatermark).toBeGreaterThan(0);
    expect(wrapper.find('[data-train-status-panel]').exists()).toBe(true);
    expect(wrapper.find('[data-train-command-dock]').exists()).toBe(true);
    expect(wrapper.find('.modern-passage-card').text()).not.toContain(
      '经典状态行：1日(午前)',
    );

    // Post-command kojo prose printed after watermark
    bus.emit('print', {
      content: '「嗯……别、别这样摸啊……」玛奥脸颊微红。',
      config: { flush: true },
    });
    await nextTick();
    expect(wrapper.find('.modern-passage-card').text()).toContain(
      '玛奥脸颊微红',
    );

    // Narrow screen drawer toggle + Escape close
    await wrapper.find('.right-toggle-btn').trigger('click');
    await nextTick();
    expect(shellState.rightDrawerOpen).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(shellState.rightDrawerOpen).toBe(false);

    // Next turn clear() archives only post-watermark kojo into Backlog
    bus.emit('clear', {});
    await nextTick();
    expect(shellState.trainLineWatermark).toBe(0);
    expect(shellState.backlog).toHaveLength(1);
    const archivedText = shellState.backlog[0].items
      .map((i) => i.text)
      .join('\n');
    expect(archivedText).toContain('玛奥脸颊微红');
    expect(archivedText).not.toContain('经典状态行');

    // Block-1 checks: A+ updates passageFontSize, activeTrainTab persists across clear & resets on hub
    const fontBefore = shellState.prefs.passageFontSize;
    await wrapper.find('[data-font-inc]').trigger('click');
    await nextTick();
    expect(shellState.prefs.passageFontSize).toBe(Math.min(24, fontBefore + 1));

    // Verify no portrait overlay element is rendered in modern shell
    bus.emit('setOverlay', { url: 'avatar.png', opacity: 1 });
    await nextTick();
    expect(wrapper.html()).not.toContain('avatar.png');

    // Leaving train mode to hub resets activeTrainTab to all
    shellState.activeTrainTab = 'sm';
    bus.emit('print', {
      content: '',
      config: {
        flush: true,
        __ui: { v: 1, op: 'scene', payload: { mode: 'hub', title: '王座厅' } },
      },
    });
    await nextTick();
    expect(shellState.activeTrainTab).toBe('all');

    wrapper.unmount();
    regSpy.mockRestore();
    menuSpy.mockRestore();
    retSpy.mockRestore();
    readySpy.mockRestore();
    cfgSpy.mockRestore();
    restartSpy.mockRestore();
  });

  it('renders 7 dark-gold tab icons on TrainCommandDock and triggers non-blocking PALAM float delta + fresh tag pulse on TrainStatusPanel', async () => {
    const dock = mount(TrainCommandDock, {
      props: { train: sampleTrainChoices, inputEnabled: true },
    });
    expect(dock.findAll('.dock-tab')).toHaveLength(9);
    expect(dock.findAll('.dock-tab .tab-icon')).toHaveLength(7);
    dock.unmount();

    const panel = mount(TrainStatusPanel, {
      props: { status: sampleTrainStatus },
    });
    expect(panel.findAll('[data-palam-float-delta]')).toHaveLength(0);

    const nextPhysical = sampleTrainStatus.physicalPalam.map((ax) =>
      ax.id === 0 ? { ...ax, cur: ax.cur + 320, pct: 55 } : ax,
    );
    await panel.setProps({
      status: {
        ...sampleTrainStatus,
        physicalPalam: nextPhysical,
        equipTags: [...sampleTrainStatus.equipTags, '拘束中'],
      },
    });
    await nextTick();

    const row0 = panel.find('[data-palam-id="0"]');
    expect(row0.classes()).toContain('is-surging');
    expect(row0.classes()).toContain('is-big-surge');
    expect(row0.find('[data-palam-float-delta]').text()).toContain('+320');
    expect(panel.findAll('.ts-chip.is-tag-fresh').length).toBeGreaterThanOrEqual(
      1,
    );
    panel.unmount();
  });

  it('preserves lastTrainRoundLines across mid-turn source_check soft-clear and clears only when leaving train mode', () => {
    dispatchUiIntent({ op: 'scene', payload: { mode: 'train', title: '调教室 / 玛奥' } });
    const roundLines = [{ type: 0, contents: ['玛奥微微颤抖着咬住了下唇。'] }];
    notifyShellClear({ preserveTrainShell: true, trainRoundLines: roundLines });
    expect(shellState.lastTrainRoundLines).toHaveLength(1);

    finalizePendingTrainSoftClear();
    expect(shellState.lastTrainRoundLines).toHaveLength(1);

    notifyShellClear({ preserveTrainShell: false, keepTrainRoundCache: true });
    expect(shellState.lastTrainRoundLines).toHaveLength(1);

    dispatchUiIntent({ op: 'scene', payload: { mode: 'hub', title: '魔王城王座厅' } });
    expect(shellState.lastTrainRoundLines).toHaveLength(0);
  });
});
