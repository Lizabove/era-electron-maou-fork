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

import HubStage from '@/renderer/shell/HubStage.vue';
import InspectModal from '@/renderer/shell/InspectModal.vue';
import StorySidebar from '@/renderer/shell/StorySidebar.vue';
import { resetShellState, shellState } from '@/renderer/shell/shell-store';
import connector from '@/renderer/utils/connector';

const sampleSidebar = {
  world: {
    dateLabel: '第0年 1月1日（第1日）',
    periodLabel: '上午',
    moonNote: '',
    gold: '500 pts.',
  },
  master: {
    name: '魔王',
    levelText: 'Lv.1 · 上限 Lv.35',
    levelTooltip: '第一阶段',
    bars: [
      { label: '体力', cur: 10000, max: 10000, variant: 'hp', suffix: '' },
      { label: '气力', cur: 10000, max: 10000, variant: 'sp', suffix: '' },
      { label: '威望', cur: 0, max: 100, variant: 'prestige', suffix: '' },
    ],
  },
  target: {
    cid: 17,
    name: '玛奥',
    color: '#ff96b8',
    role: 'Lv.1',
    tags: [
      { label: '【便服】', tone: 'cloth' },
      { label: '处女', tone: 'pink' },
    ],
    bars: [
      { label: '目标 体力', cur: 1500, max: 1500, variant: 'hp', suffix: '' },
      { label: '目标 气力', cur: 1500, max: 1500, variant: 'sp', suffix: '' },
    ],
  },
  assistant: {
    cid: 37,
    name: '露露姆',
    color: '#d4b8ff',
    role: 'Lv.5',
    bars: [
      { label: '助手 体力', cur: 2000, max: 2000, variant: 'hp', suffix: '' },
      { label: '助手 气力', cur: 2000, max: 2000, variant: 'sp', suffix: '' },
    ],
  },
  dungeon: {
    stats: [
      { label: '迷宫 Lv', value: 'Lv.1' },
      { label: '陷阱 Lv', value: 'Lv.1' },
      { label: '驻守魔物', value: '5 只' },
      { label: '近卫兵', value: '1 体' },
    ],
    alert: true,
    status: '⚠ 勇者入侵中：2 人（迎击 1）',
  },
};

const sampleHub = {
  starAcc: 100,
  guideAcc: 0,
  heroInvasionCount: 2,
  advice: {
    acc: 100,
    urgent: false,
    isGuide: false,
    text: '今日可优先前往 [100] 调教目标。',
  },
  inspect: [
    {
      acc: 101,
      label: '能力显示',
      displayLabel: '能力显示',
      available: true,
      desc: '查看全员状态',
    },
    {
      acc: 500,
      label: '魔城宝库',
      displayLabel: '魔城宝库',
      available: true,
      modalId: 'treasury-preview',
      desc: '精粹与密函',
    },
    {
      acc: 102,
      label: '地下城',
      displayLabel: '地下城卷宗',
      available: true,
      modalId: 'dungeon-dossier',
      desc: '查看迷宫详情',
    },
    {
      acc: 997,
      label: '悬赏',
      displayLabel: '悬赏',
      available: true,
      desc: '任务布告',
    },
    {
      acc: 996,
      label: '实绩',
      displayLabel: '实绩',
      available: true,
      desc: '成就记录',
    },
  ],
  turnActions: [
    {
      acc: 100,
      label: '调教',
      available: true,
      desc: '调教当前目标',
      isTurn: true,
    },
    {
      acc: 109,
      label: '侵略',
      available: true,
      desc: '出征四界',
      isTurn: true,
    },
    {
      acc: 115,
      label: '审讯·内殿',
      available: false,
      desc: '暂未解锁',
      isTurn: true,
    },
    {
      acc: 199,
      label: '休息',
      available: true,
      desc: '推进入下一个时段',
      isTurn: true,
    },
  ],
  manageActions: [
    { acc: 105, label: '能力值提升', available: true, desc: '', isTurn: false },
    { acc: 108, label: '换装', available: false, desc: '', isTurn: false },
    {
      acc: 104,
      label: '迎击',
      available: true,
      desc: '拦截入侵勇者',
      isTurn: false,
    },
    { acc: 106, label: '贩卖奴隶', available: false, desc: '', isTurn: false },
    { acc: 103, label: '处刑', available: false, desc: '', isTurn: false },
  ],
  tradeActions: [
    { acc: 107, label: '购物', available: true, desc: '', isTurn: false },
    { acc: 120, label: '召唤', available: true, desc: '', isTurn: false },
    { acc: 111, label: '设施·设备', available: true, desc: '', isTurn: false },
    { acc: 110, label: '实验室', available: false, desc: '', isTurn: false },
    { acc: 113, label: '魔界银行', available: true, desc: '', isTurn: false },
    { acc: 114, label: '打工', available: true, desc: '', isTurn: false },
  ],
  systemActions: [
    { acc: 200, label: '保存', available: true, desc: '', isTurn: false },
    { acc: 300, label: '读取', available: true, desc: '', isTurn: false },
    { acc: 777, label: '设定', available: true, desc: '', isTurn: false },
    { acc: 888, label: '通信', available: true, desc: '', isTurn: false },
    { acc: 998, label: '调教典', available: true, desc: '', isTurn: false },
  ],
};

const samplePanels = {
  'dungeon-dossier': {
    id: 'dungeon-dossier',
    title: '地下城卷宗',
    data: {
      overview: {
        mazeLv: 1,
        mazeExp: 12,
        trapLv: 1,
        heroBaseLv: 2,
        totalMinions: 5,
        guardTotal: 1,
        slaveCount: 1,
        heroCount: 2,
        interceptCount: 1,
        outsideHeroes: 0,
        meatToilet: 0,
        exhibit: 0,
        homefrontSummary: '玛奥',
        taxSummary: '+10% 征收',
        prestigeTier: '【相安无事】',
        floors: [
          { floor: 1, minions: 5, hero: 2, inter: 1, facility: '商店街' },
          { floor: 2, minions: 0, hero: 0, inter: 0, facility: '无' },
        ],
      },
      traps: [{ id: 59, name: '粘液地刺', count: 2 }],
      daily: { prestige: 65, grade: '【相安无事】' },
    },
  },
  'treasury-preview': {
    id: 'treasury-preview',
    title: '魔城宝库概览',
    data: {
      essence: 7,
      intelCount: 3,
      techLv: 2,
      knowledge: ['调合知识'],
      materials: [{ id: 0, name: '暗影草', icon: '🌿', count: 4 }],
      trainItems: [{ id: 1, name: '皮鞭', count: 1 }],
      rings: [{ id: 300, name: '魅惑指环', count: 1 }],
      armoryCount: { types: 1, total: 2 },
      seedCount: { types: 0, total: 0 },
    },
  },
};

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
        return { scrollHeight: 240, clientHeight: 120 };
      },
    },
    methods: {
      setScrollTop() {},
    },
    template: '<div><slot /></div>',
  },
  'print-block': {
    props: ['line'],
    template:
      '<div class="stub-print-line">{{ (line?.contents || []).map((c) => (typeof c === "string" ? c : c?.content || "")).join("") }}</div>',
  },
};

describe('M2 HubStage, InspectModal & ModernShell lifecycle', () => {
  beforeEach(() => {
    resetShellState();
    vi.restoreAllMocks();
  });

  it('renders 4 HubStage action groups, SVG hourglass on turn actions only, invasion highlight, disabled slots, and emits trigger-action/open-inspect', async () => {
    const wrapper = mount(HubStage, {
      props: {
        hub: sampleHub,
        sidebar: sampleSidebar,
        inputEnabled: true,
      },
    });

    const txt = wrapper.text();
    expect(txt).toContain('主要行动');
    expect(txt).toContain('部下与俘虏整备');
    expect(txt).toContain('商贸与领地经营');
    // 1.0.2 ui-polish：101/102 置顶并改题「情报与城务卷宗」（原「城务卷宗与档案」）
    expect(txt).toContain('情报与城务卷宗');
    expect(txt).not.toContain('所有据点指令均保留原有');
    expect(txt).not.toContain('不占时段');
    expect(txt).not.toContain('消耗一个时段');
    expect(txt).toContain('入侵 2');
    expect(txt).toContain('露露姆推荐：');

    expect(
      wrapper.findAll('[data-hub-group="turn"] [data-time-cost-icon]').length,
    ).toBeGreaterThanOrEqual(5);
    expect(
      wrapper.findAll('[data-hub-group="manage"] [data-time-cost-icon]').length,
    ).toBe(0);
    expect(
      wrapper.findAll('[data-hub-group="trade"] [data-time-cost-icon]').length,
    ).toBe(0);
    expect(
      wrapper.findAll('[data-hub-group="inspect"] [data-time-cost-icon]')
        .length,
    ).toBe(0);

    await wrapper.find('[data-inspect-acc="102"]').trigger('click');
    expect(wrapper.emitted('open-inspect')).toEqual([['dungeon-dossier']]);

    const interceptBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('[104]') && b.text().includes('迎击'));
    expect(interceptBtn.classes()).toContain('is-invasion');

    const lockedBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('[115]'));
    expect(lockedBtn.attributes('disabled')).toBeDefined();
    await lockedBtn.trigger('click');
    expect(wrapper.emitted('trigger-action')).toBeUndefined();

    const trainBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('[100]') && b.text().includes('调教'));
    await trainBtn.trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[100]]);

    const longDesc =
      '耗半日，于昏暗调教室中进行身体与意志调教，提升经验与顺从度，积累爱慕或淫乱倾向并推进剧情阶段。';
    const fullWrapper = mount(HubStage, {
      props: {
        hub: {
          ...sampleHub,
          turnActions: [
            { ...sampleHub.turnActions[0], desc: longDesc },
            ...sampleHub.turnActions.slice(1),
          ],
        },
        sidebar: sampleSidebar,
        inputEnabled: true,
      },
    });
    expect(fullWrapper.text()).toContain(longDesc);
    expect(fullWrapper.text()).not.toContain('…');
    expect(fullWrapper.text()).not.toContain('不占时段');
    fullWrapper.unmount();
  });

  it('renders InspectModal 4-tab dungeon-dossier and treasury-preview and emits close / jump-action cleanly', async () => {
    const returnSpy = vi
      .spyOn(connector, 'returnInput')
      .mockImplementation(() => {});

    const wrapper = mount(InspectModal, {
      props: {
        modalId: 'dungeon-dossier',
        panels: samplePanels,
        activeAccelerators: [102, 500, 501, 504, 505],
        inputEnabled: true,
      },
    });

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('地下城卷宗');
    expect(wrapper.text()).not.toContain('只读预览');
    expect(wrapper.text()).toContain('1 层');
    expect(wrapper.text()).toContain('商店街');

    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs.map((t) => t.text())).toEqual([
      '地城概况',
      '持有陷阱',
      '地城日常',
      '迷宫管理',
    ]);

    await tabs[1].trigger('click');
    expect(wrapper.text()).toContain('粘液地刺');
    expect(wrapper.text()).toContain('×2');

    await tabs[3].trigger('click');
    const jumpDungeon = wrapper
      .findAll('button')
      .find(
        (b) => b.text().includes('[102]') && b.text().includes('地下城配置'),
      );
    await jumpDungeon.trigger('click');
    expect(wrapper.emitted('jump-action')).toEqual([[102]]);

    await wrapper.setProps({ modalId: 'treasury-preview' });
    expect(wrapper.text()).toContain('魔城宝库');
    expect(wrapper.text()).not.toContain('只读预览');
    expect(wrapper.text()).toContain('淫魔精粹');
    expect(wrapper.text()).toContain('7 份');
    expect(wrapper.text()).toContain('敌情弱点密函');
    expect(wrapper.text()).toContain('3 份');
    expect(wrapper.text()).toContain('暗影草');

    const jumpTreasury = wrapper
      .findAll('button')
      .find(
        (b) =>
          b.text().includes('[500]') && b.text().includes('进入魔城综合宝库'),
      );
    await jumpTreasury.trigger('click');
    expect(wrapper.emitted('jump-action')).toEqual([[102], [500]]);

    await wrapper.find('.inspect-close').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(returnSpy).not.toHaveBeenCalled();
  });

  it('integrates App.vue + ModernShell Hub lifecycle, modal Esc, post-Hub watermark isolation, and clear()', async () => {
    const handlers = {};
    HTMLCanvasElement.prototype.getContext = () => null;
    vi.spyOn(connector, 'register').mockImplementation((action, handler) => {
      handlers[action] = handler;
    });
    vi.spyOn(connector, 'registerMenu').mockImplementation(() => {});
    vi.spyOn(connector, 'ready').mockImplementation(() => {});
    const returnSpy = vi
      .spyOn(connector, 'returnInput')
      .mockImplementation(() => {});
    vi.spyOn(connector, 'saveConfig').mockImplementation(() => {});
    vi.spyOn(connector, 'restart').mockImplementation(() => {});
    window.findInPage = { find: vi.fn(), listen: vi.fn() };
    window.ipc = { load: vi.fn(), listen: vi.fn() };

    const App = (await import('@/renderer/app.vue')).default;
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { stubs: appStubs },
    });

    handlers.setConfig({
      config: { window: { shell: 'modern', fontSize: 16 } },
      fixed: {},
    });
    handlers.setGameBase({ title: '魔王 Redux', version: 1000 });
    handlers.prepare();
    await nextTick();

    // Emit classic Hub menu rows followed by the 5 ordered M2 __ui intents
    handlers.print({ config: {}, content: '旧主菜单残留行' });
    for (const acc of [
      100, 101, 102, 500, 501, 504, 505, 496, 497, 498, 499, 200,
    ]) {
      handlers.printButton({
        accelerator: acc,
        config: {},
        content: `指令${acc}`,
      });
    }
    handlers.print({
      config: {
        flush: true,
        __ui: {
          v: 1,
          op: 'scene',
          payload: {
            mode: 'hub',
            title: '魔王城 · 王座厅',
            subtitle: '第0年 上午',
          },
        },
      },
      content: '',
    });
    handlers.print({
      config: {
        flush: true,
        __ui: {
          v: 1,
          op: 'state',
          payload: { slot: 'sidebar', data: sampleSidebar },
        },
      },
      content: '',
    });
    handlers.print({
      config: {
        flush: true,
        __ui: { v: 1, op: 'panel', payload: samplePanels['dungeon-dossier'] },
      },
      content: '',
    });
    handlers.print({
      config: {
        flush: true,
        __ui: { v: 1, op: 'panel', payload: samplePanels['treasury-preview'] },
      },
      content: '',
    });
    handlers.print({
      config: {
        flush: true,
        __ui: { v: 1, op: 'choices', payload: { hub: sampleHub } },
      },
      content: '',
    });
    handlers.input({
      inputKey: 'hub-1',
      config: { any: false, useRule: false },
    });
    await nextTick();

    expect(wrapper.find('[data-hub-stage]').exists()).toBe(true);
    expect(wrapper.find('.modern-right-panel').exists()).toBe(false);
    expect(wrapper.find('.story-sidebar').text()).toContain('500 pts.');
    expect(wrapper.find('.story-sidebar').text()).toContain('魔王');
    expect(wrapper.find('.story-sidebar').text()).toContain('玛奥');
    expect(wrapper.find('.story-sidebar').text()).toContain('Lv.1');

    // Top header stays clean; open [102] modal via HubStage card and close with Escape without stealing input
    expect(wrapper.findAll('.head-btn.inspect-btn')).toHaveLength(0);
    const hub102Btn = wrapper.find('[data-inspect-acc="102"]');
    expect(hub102Btn.exists()).toBe(true);
    await hub102Btn.trigger('click');
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(returnSpy).not.toHaveBeenCalled();

    // Post-Hub transition before clear() (e.g. first_visit(100) prose appended after Hub)
    handlers.print({
      config: { flush: true },
      content: '进入调教房前的开场独白',
    });
    handlers.print({
      config: { flush: true },
      content: '玛奥怯生生地抬起头来。',
    });
    handlers.input({ inputKey: 'any-1', config: { any: true } });
    await nextTick();

    expect(wrapper.find('[data-hub-stage]').exists()).toBe(false);
    const passageText = wrapper.find('.era-main-content').text();
    expect(passageText).toContain('进入调教房前的开场独白');
    expect(passageText).toContain('玛奥怯生生地抬起头来。');
    expect(passageText).not.toContain('旧主菜单残留行');
    expect(passageText).not.toContain('指令100');

    // clear() moves only post-Hub prose into Backlog and preserves StorySidebar gauges
    handlers.clear({});
    await nextTick();

    expect(shellState.backlog.length).toBe(1);
    const backlogJoined = shellState.backlog[0].items
      .map((x) => x.text)
      .join('\n');
    expect(backlogJoined).toContain('进入调教房前的开场独白');
    expect(backlogJoined).not.toContain('旧主菜单残留行');
    expect(shellState.scene).toBeNull();
    expect(shellState.choices).toBeNull();
    expect(wrapper.find('.story-sidebar').text()).toContain('玛奥');
    expect(wrapper.find('.story-sidebar').text()).toContain('500 pts.');

    wrapper.unmount();
  });

  it('commits buffered flush:false classic Hub lines and __ui intents atomically in App.vue on handlers.input()', async () => {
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
      attachTo: document.body,
      global: { stubs: appStubs },
    });

    handlers.setConfig({
      config: { window: { shell: 'modern', fontSize: 16 } },
      fixed: {},
    });
    handlers.setGameBase({ title: '魔王 Redux', version: 1000 });
    handlers.prepare();
    await nextTick();

    // Finish tutorial passage first
    handlers.print({ config: { flush: true }, content: '序章教学收尾文本' });
    handlers.input({ inputKey: 'tut-end', config: { any: true } });
    await nextTick();
    expect(wrapper.find('.era-main-content').text()).toContain(
      '序章教学收尾文本',
    );

    // Deferred draw_main_menu batch: clear() + flush:false classic rows + flush:false __ui intents
    handlers.clear({});
    handlers.print({ config: { flush: false }, content: '旧版直出主菜单行' });
    handlers.printButton({
      accelerator: 100,
      config: { flush: false },
      content: '指令100',
    });
    handlers.print({
      config: {
        flush: false,
        __ui: {
          v: 1,
          op: 'scene',
          payload: {
            mode: 'hub',
            title: '魔王城 · 王座厅',
            subtitle: '第0年 上午',
          },
        },
      },
      content: '',
    });
    handlers.print({
      config: {
        flush: false,
        __ui: { v: 1, op: 'choices', payload: { hub: sampleHub } },
      },
      content: '',
    });
    await nextTick();

    // Before handlers.input(): neither stale classic Hub rows nor partial HubStage leaked
    expect(wrapper.find('[data-hub-stage]').exists()).toBe(false);
    expect(wrapper.find('.era-main-content').text()).not.toContain(
      '旧版直出主菜单行',
    );
    expect(wrapper.find('.era-main-content').text()).not.toContain('指令100');

    // On handlers.input(): atomic switch straight into HubStage with accurate hubLineWatermark
    handlers.input({
      inputKey: 'hub-atomic',
      config: { any: false, useRule: false },
    });
    await nextTick();
    expect(wrapper.find('[data-hub-stage]').exists()).toBe(true);
    expect(shellState.hubLineWatermark).toBe(4);

    // Trailing __uiOnly intents (e.g. sidebar sync after switching target) must not blank HubStage
    handlers.print({
      config: {
        flush: false,
        __ui: {
          v: 1,
          op: 'state',
          payload: {
            slot: 'sidebar',
            data: { ...sampleSidebar, world: { ...sampleSidebar.world, gold: '4,000 pts.' } },
          },
        },
      },
      content: '',
    });
    handlers.input({
      inputKey: 'hub-after-target-switch',
      config: { any: false, useRule: false },
    });
    await nextTick();
    expect(wrapper.find('[data-hub-stage]').exists()).toBe(true);

    // Post-Hub prose still isolates pre-watermark classic Hub rows
    handlers.print({ config: { flush: true }, content: '进入调教后的正文' });
    handlers.input({ inputKey: 'after-hub', config: { any: true } });
    await nextTick();
    expect(wrapper.find('[data-hub-stage]').exists()).toBe(false);
    const postText = wrapper.find('.era-main-content').text();
    expect(postText).toContain('进入调教后的正文');
    expect(postText).not.toContain('旧版直出主菜单行');

    wrapper.unmount();
  });

  it('renders 20 obsidian-gold Hub icons, switches 3-state throne banner, and respects motionLevel for BannerParticles', async () => {
    const wrapper = mount(HubStage, {
      props: {
        hub: sampleHub,
        sidebar: sampleSidebar,
        inputEnabled: true,
        motionLevel: 'full',
      },
    });

    expect(wrapper.findAll('.hub-btn-icon')).toHaveLength(20);
    expect(wrapper.find('.passage-box').attributes('data-throne-banner')).toBe(
      'throne_am',
    );
    expect(wrapper.find('[data-banner-particles]').exists()).toBe(true);

    await wrapper.setProps({
      sidebar: {
        ...sampleSidebar,
        world: { ...sampleSidebar.world, periodLabel: '下午', moonNote: '' },
      },
    });
    expect(wrapper.find('.passage-box').attributes('data-throne-banner')).toBe(
      'throne_pm',
    );

    await wrapper.setProps({
      sidebar: {
        ...sampleSidebar,
        world: {
          ...sampleSidebar.world,
          periodLabel: '下午',
          moonNote: '《满月》',
        },
      },
      motionLevel: 'reduced',
    });
    expect(wrapper.find('.passage-box').attributes('data-throne-banner')).toBe(
      'throne_fullmoon',
    );
    expect(wrapper.find('[data-banner-particles]').exists()).toBe(false);

    wrapper.unmount();
  });

  it('holds empty passage band visually for up to 64ms on clear() from a custom stage without delaying shellState reset', async () => {
    vi.useFakeTimers();
    try {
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
        attachTo: document.body,
        global: { stubs: appStubs },
      });

      handlers.setConfig({
        config: { window: { shell: 'modern', fontSize: 16 } },
        fixed: {},
      });
      handlers.setGameBase({ title: '魔王 Redux', version: 1000 });
      handlers.prepare();

      handlers.print({
        config: {
          flush: true,
          __ui: {
            op: 'scene',
            payload: { mode: 'hub', title: '魔王城 · 王座厅', subtitle: '第0年 上午' },
          },
        },
        content: '',
      });
      handlers.print({
        config: { flush: true, __ui: { op: 'choices', payload: { hub: sampleHub } } },
        content: '',
      });
      handlers.input({ inputKey: 'hub-1', config: { any: false, useRule: false } });
      await nextTick();
      expect(wrapper.find('[data-hub-stage]').exists()).toBe(true);

      // Click action (clears inputParam.key before Main sends clear())
      await wrapper.find('[data-hub-group="turn"] button').trigger('click');
      await nextTick();

      // Main invokes clear() -> shellState resets immediately, visual band holds for <= 64ms
      handlers.clear({});
      await nextTick();

      expect(shellState.scene).toBeNull();
      expect(shellState.choices).toBeNull();
      expect(wrapper.find('.passage-stage-band').attributes('data-clear-holding')).toBe('true');
      expect(wrapper.find('.scene-title h1').text()).toBe('魔王城 · 王座厅');

      // Case 1: Timeout fallback at 64ms clears hold if nothing arrives
      vi.advanceTimersByTime(64);
      await nextTick();
      expect(wrapper.find('.passage-stage-band').attributes('data-clear-holding')).toBe('false');
      expect(wrapper.find('.scene-title h1').text()).toBe('魔王 Redux');

      // Case 2: Re-enter HubStage, clear(), and verify next stage immediately releases hold (< 64ms)
      handlers.print({
        config: {
          flush: true,
          __ui: {
            op: 'scene',
            payload: { mode: 'hub', title: '魔王城 · 王座厅', subtitle: '第0年 下午' },
          },
        },
        content: '',
      });
      handlers.print({
        config: { flush: true, __ui: { op: 'choices', payload: { hub: sampleHub } } },
        content: '',
      });
      handlers.input({ inputKey: 'hub-2', config: { any: false, useRule: false } });
      await nextTick();
      await wrapper.find('[data-hub-group="turn"] button').trigger('click');
      handlers.clear({});
      await nextTick();
      expect(wrapper.find('.passage-stage-band').attributes('data-clear-holding')).toBe('true');

      handlers.print({
        config: {
          flush: true,
          __ui: {
            op: 'scene',
            payload: { mode: 'subpage', subpage: 'shop', title: '魔界黑市' },
          },
        },
        content: '',
      });
      handlers.print({
        config: {
          flush: true,
          __ui: {
            op: 'choices',
            payload: { shop: { title: '魔界黑市', sections: [], items: [] } },
          },
        },
        content: '',
      });
      handlers.input({ inputKey: 'shop-1', config: { any: false, useRule: false } });
      await nextTick();

      expect(wrapper.find('.scene-title h1').text()).toBe('魔界黑市');
      expect(wrapper.find('.passage-stage-band').exists()).toBe(false);

      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('triggers [495]/[498]/[499] profile shortcuts when clicking master/target/assistant names in StorySidebar', async () => {
    const returnSpy = vi.spyOn(connector, 'returnInput').mockImplementation(() => {});
    const wrapper = mount(StorySidebar, {
      props: {
        gameBase: { title: '魔王 Redux', versionName: '1.0.5' },
        sidebar: {
          ...sampleSidebar,
          assistant: { name: '露露姆', role: '魅魔助手', bars: [] },
        },
        activeAccelerators: [495, 498, 499],
        inputEnabled: true,
      },
    });

    await wrapper.find('.sb-name-btn').trigger('click');
    await wrapper.find('.chara-name.is-name-btn').trigger('click');
    await wrapper.find('.assi-name.is-name-btn').trigger('click');

    expect(wrapper.emitted('trigger-shortcut')).toEqual([['495'], ['498'], ['499']]);
    returnSpy.mockRestore();
    wrapper.unmount();
  });
});
