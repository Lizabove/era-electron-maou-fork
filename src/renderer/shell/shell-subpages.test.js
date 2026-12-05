// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

vi.mock('vue-chartjs', () => ({
  Line: { name: 'Line', template: '<canvas />' },
}));

import AblupStage from '@/renderer/shell/AblupStage.vue';
import AtelierStage from '@/renderer/shell/AtelierStage.vue';
import LaboStage from '@/renderer/shell/LaboStage.vue';
import BankStage from '@/renderer/shell/BankStage.vue';
import PtjStage from '@/renderer/shell/PtjStage.vue';
import BattleHudBanner from '@/renderer/shell/BattleHudBanner.vue';
import CharaDetailStage from '@/renderer/shell/CharaDetailStage.vue';
import CharaRosterStage from '@/renderer/shell/CharaRosterStage.vue';
import ModernShell from '@/renderer/shell/ModernShell.vue';
import PersonalChroniclePanel from '@/renderer/shell/PersonalChroniclePanel.vue';
import QuestStage from '@/renderer/shell/QuestStage.vue';
import SaveLoadStage from '@/renderer/shell/SaveLoadStage.vue';
import ShopStage from '@/renderer/shell/ShopStage.vue';
import SovereignTalentStage from '@/renderer/shell/SovereignTalentStage.vue';
import DungeonStage from '@/renderer/shell/DungeonStage.vue';
import InnerSanctumStage from '@/renderer/shell/InnerSanctumStage.vue';
import InfrastructureStage from '@/renderer/shell/InfrastructureStage.vue';
import TitleStage from '@/renderer/shell/TitleStage.vue';
import AchievementStage from '@/renderer/shell/AchievementStage.vue';
import TreasuryStage from '@/renderer/shell/TreasuryStage.vue';
import SubpageHeaderBar from '@/renderer/shell/SubpageHeaderBar.vue';
import WardrobeStage from '@/renderer/shell/WardrobeStage.vue';
import {
  detectPassagePaging,
  stripInlinePagingLines,
} from '@/renderer/shell/paging-utils';
import { dispatchUiIntent, resetShellState, shellState } from '@/renderer/shell/shell-store';
import { lineType } from '@/renderer/utils/embedded';

describe('M4 BattleHudBanner and SubpageHeaderBar', () => {
  beforeEach(() => {
    resetShellState();
  });

  it('BattleHudBanner renders duel combatants with HP/MP gauges, stance, and tags', () => {
    const wrapper = mount(BattleHudBanner, {
      props: {
        battle: {
          kind: 'duel',
          title: '圣灵骑士堡垒决斗',
          turn: 2,
          maxTurn: 10,
          left: {
            cid: 0,
            name: '魔王',
            sideLabel: '己方出战',
            lv: 20,
            hp: 8500,
            maxHp: 10000,
            mp: 6200,
            maxMp: 10000,
            atk: 45,
            def: 60,
            stance: '鲁莽强袭',
            tags: ['警觉先攻'],
          },
          right: {
            cid: 17,
            name: '玛奥',
            sideLabel: '敌方迎战',
            lv: 12,
            hp: 1100,
            maxHp: 1500,
            mp: 900,
            maxMp: 1500,
            atk: 24,
            def: 20,
            stance: '',
            tags: ['防护结界'],
          },
        },
      },
    });

    expect(wrapper.text()).toContain('魔王');
    expect(wrapper.text()).toContain('鲁莽强袭');
    expect(wrapper.text()).toContain('8500/10000');
    expect(wrapper.text()).toContain('玛奥');
    expect(wrapper.text()).toContain('1100/1500');
    expect(wrapper.text()).toContain('VS');
  });

  it('BattleHudBanner renders party vs dungeon monster columns', () => {
    const wrapper = mount(BattleHudBanner, {
      props: {
        battle: {
          kind: 'party',
          title: '地下城第 2 层遭遇战',
          left: {
            cid: 17,
            name: '入侵勇者',
            sideLabel: '入侵冒险者小队',
            lv: 8,
            hp: 800,
            maxHp: 1200,
            mp: 600,
            maxMp: 1000,
            atk: 18,
            def: 15,
            tags: [],
          },
          monsters: [
            {
              col: 1,
              label: '第1列 史莱姆×5',
              curHp: 250,
              maxHp: 500,
              suffix: '',
            },
          ],
        },
      },
    });

    expect(wrapper.text()).toContain('地下城驻防魔物阵列');
    expect(wrapper.text()).toContain('第1列 史莱姆×5');
    expect(wrapper.text()).toContain('250/500');
  });

  it('SubpageHeaderBar renders shop/saveload chips and emits quick action accelerators', async () => {
    const wrapper = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'shop',
          gold: '12,345 pts.',
          techLv: 3,
          unlockProgress: '商店等级 Lv.2',
          quickActions: [
            { acc: 998, label: '陷阱货架' },
            { acc: 999, label: '返回据点', isExit: true },
          ],
        },
        inputEnabled: true,
      },
    });

    expect(wrapper.text()).toContain('12,345 pts.');
    expect(wrapper.text()).toContain('技巧 Lv.3');
    const btns = wrapper.findAll('.sp-action-btn');
    expect(btns).toHaveLength(2);
    await btns[0].trigger('click');
    expect(wrapper.emitted('trigger-action')?.[0]).toEqual([998]);
  });

  it('BattleHudBanner renders live action badges, HP deltas, and final state; SubpageHeaderBar renders invasion regions', () => {
    const hud = mount(BattleHudBanner, {
      props: {
        battle: {
          kind: 'duel',
          title: '实时决斗',
          turn: 3,
          isFinal: true,
          left: {
            cid: 0,
            name: '魔王',
            lv: 20,
            hp: 9000,
            maxHp: 10000,
            mp: 7000,
            maxMp: 10000,
            atk: 45,
            def: 60,
            actionBadge: '⚔ 出手',
            isActing: true,
            hpDelta: 0,
            mpDelta: 0,
            tags: [],
          },
          right: {
            cid: 17,
            name: '玛奥',
            lv: 12,
            hp: 600,
            maxHp: 1500,
            mp: 800,
            maxMp: 1500,
            atk: 24,
            def: 20,
            actionBadge: '💥 受击',
            isHit: true,
            hpDelta: -420,
            mpDelta: 0,
            tags: [],
          },
        },
      },
    });
    expect(hud.classes()).toContain('is-final');
    expect(hud.text()).toContain('第 3 轮（完结）');
    expect(hud.text()).toContain('出手');
    expect(hud.text()).toContain('受击');
    expect(hud.text()).toContain('-420');

    const inv = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'invasion',
          lvCapText: '威权上限 Lv.35',
          monsterCount: 650,
          regions: [
            { label: '人间界', cur: 10000, max: 10000, pct: 100 },
            { label: '精灵界', cur: 4000, max: 20000, pct: 20 },
          ],
          quickActions: [{ acc: 999, label: '返回据点', isExit: true }],
        },
        inputEnabled: true,
      },
    });
    expect(inv.text()).toContain('兵力 650 只');
    expect(inv.text()).toContain('人间界');
    expect(inv.text()).toContain('100%');
    expect(inv.text()).toContain('20%');
  });

  it('ShopStage renders shelves and emits clickable item/tab accelerators even when unaffordable', async () => {
    const wrapper = mount(ShopStage, {
      props: {
        shop: {
          shopMode: 'normal',
          gold: '500 pts.',
          money: 500,
          subtitleChips: ['技巧 Lv.2'],
          tabs: [
            { acc: 997, label: '普通物品', active: true },
            { acc: 998, label: '陷阱与戒指', active: false },
            { acc: 999, label: '返回据点', isExit: true },
          ],
          ownedSummary: [{ id: 0, label: '振动宝石' }],
          sections: [
            {
              title: '调教道具',
              items: [
                {
                  acc: 1,
                  id: 1,
                  name: '跳蛋',
                  price: 750,
                  priceText: '750pts.',
                  owned: 0,
                  affordable: false,
                  tooltip: '调教道具',
                },
              ],
            },
          ],
        },
        inputEnabled: true,
      },
    });
    const itemBtn = wrapper.find('[data-shop-acc="1"]');
    expect(itemBtn.classes()).toContain('is-unaffordable');
    expect(itemBtn.attributes('disabled')).toBeUndefined();
    await itemBtn.trigger('click');
    expect(wrapper.emitted('trigger-action')?.[0]).toEqual([1]);
  });

  it('SaveLoadStage renders 20-slot card grid, autosave card, and enforces load vs save clickability', async () => {
    const wrapper = mount(SaveLoadStage, {
      props: {
        saveload: {
          kind: 'load',
          storyName: '魔王纪年',
          page: 1,
          totalPages: 5,
          slotRange: '0–19',
          occupiedCount: 1,
          autosaveSlot: {
            acc: 99,
            slot: 99,
            occupied: true,
            comment: 'Day 5 自动存档',
            clickable: true,
            isLastLoad: false,
          },
          slots: [
            {
              acc: 0,
              slot: 0,
              occupied: true,
              comment: 'Day 3 手动档',
              clickable: true,
              isLastLoad: true,
              isLastSave: false,
              isClearSlot: false,
            },
            {
              acc: 1,
              slot: 1,
              occupied: false,
              comment: '',
              clickable: false,
              isLastLoad: false,
              isLastSave: false,
              isClearSlot: false,
            },
          ],
          canPrevPage: true,
          canNextPage: true,
          prevAcc: 101,
          nextAcc: 102,
          quickActions: [{ acc: 100, label: '返回', isExit: true }],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-slot-acc="99"]').text()).toContain(
      'Day 5 自动存档',
    );
    expect(
      wrapper.find('[data-slot-acc="1"]').attributes('disabled'),
    ).toBeDefined();
    expect(wrapper.find('.sl-top-bar').text()).not.toContain('上一页');
    expect(wrapper.find('.sl-top-bar').text()).not.toContain('下一页');
    expect(wrapper.find('[data-saveload-prev]').text()).toContain('←');
    expect(wrapper.find('[data-saveload-prev]').text()).toContain('101');
    expect(wrapper.find('[data-saveload-next]').text()).toContain('→');
    expect(wrapper.find('[data-saveload-next]').text()).toContain('102');

    await wrapper.find('[data-slot-acc="0"]').trigger('click');
    await wrapper.find('[data-saveload-prev]').trigger('click');
    await wrapper.find('[data-saveload-next]').trigger('click');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(wrapper.emitted('trigger-action')).toEqual([
      [0],
      [101],
      [102],
      [102],
    ]);
    wrapper.unmount();
  });

  it('AblupStage renders 12 JUEL cells, upgrade-ready cards, and emits [888]/[acc]', async () => {
    const wrapper = mount(AblupStage, {
      props: {
        ablup: {
          name: '玛奥',
          lv: 10,
          mark3: 1,
          hasAccelerator: true,
          juels: [
            { id: 0, label: '阴核', value: 1200, isDenial: false },
            { id: 100, label: '否定', value: 300, isDenial: true },
          ],
          abilities: [
            {
              acc: 0,
              label: '阴蒂感觉',
              level: 2,
              canUpgrade: true,
              lost: false,
            },
            {
              acc: 10,
              label: '顺从',
              level: 1,
              canUpgrade: false,
              lost: false,
            },
          ],
          tailAbilities: [
            {
              acc: 99,
              label: '反抗刻印',
              level: 1,
              canUpgrade: true,
              lost: false,
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-ablup-acc="0"]').classes()).toContain(
      'is-ready',
    );
    expect(wrapper.text()).toContain('可升级');
    await wrapper.find('[data-ablup-acc="888"]').trigger('click');
    expect(wrapper.emitted('trigger-action')?.[0]).toEqual([888]);
  });

  it('WardrobeStage renders split skin/equipment cards and emits action accelerators', async () => {
    const wrapper = mount(WardrobeStage, {
      props: {
        wardrobe: {
          name: '玛奥',
          lv: 12,
          atk: 35,
          def: 28,
          gold: '5,000 pts.',
          clothText: '便服',
          mainGarb: '女仆装',
          specialGarb: '无',
          weaponText: '铁剑',
          armorText: '锁子甲',
          ringText: '[A] 力量戒指 ｜ [B] 无',
          exBagText: '[1] 治疗药水',
          unlockedMain: 3,
          unlockedSpecial: 1,
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('女仆装');
    expect(wrapper.text()).toContain('锁子甲');
    await wrapper.find('[data-wardrobe-acc="11"]').trigger('click');
    expect(wrapper.emitted('trigger-action')?.[0]).toEqual([11]);
  });

  it('SubpageHeaderBar hides quickActions not present in activeAccelerators', () => {
    const wrapper = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'generic',
          chips: ['金币：1,000 pts.'],
          quickActions: [
            { acc: 101, label: '前页' },
            { acc: 100, label: '返回', isExit: true },
            { acc: 999, label: '无效旧入口', isExit: true },
          ],
        },
        activeAccelerators: [100, 101],
        inputEnabled: true,
      },
    });
    const labels = wrapper.findAll('.sp-action-btn').map((b) => b.text());
    expect(labels).toEqual(['[101]前页', '[100]返回']);
    expect(wrapper.text()).not.toContain('无效旧入口');
  });

  it('CharaDetailStage renders 3-band layout, trims trailing blank lines, supports edge/keyboard paging and hourglass icons', async () => {
    const lines = [
      { type: lineType.divider, content: '' },
      { type: lineType.text, contents: ['NO.000 你'] },
      { type: lineType.text, contents: ['素质：【威压感】'] },
      { type: lineType.text, contents: ['能力：顺从 Lv1'] },
      { type: lineType.lineUp },
      { type: lineType.lineUp },
      { type: lineType.empty },
      {
        type: lineType.button,
        accelerator: 0,
        valCount: 1,
        contents: ['改名'],
      },
      {
        type: lineType.button,
        accelerator: 4,
        valCount: 1,
        contents: ['结婚（耗半日）'],
      },
      {
        type: lineType.button,
        accelerator: 100,
        valCount: 1,
        contents: ['返回'],
      },
      {
        type: lineType.button,
        accelerator: 101,
        valCount: 1,
        contents: ['前页'],
      },
      {
        type: lineType.button,
        accelerator: 102,
        valCount: 1,
        contents: ['后页'],
      },
    ];
    const wrapper = mount(CharaDetailStage, {
      props: {
        detail: {
          cid: 0,
          noText: 'NO.000',
          name: '你',
          isMaster: true,
          isFavorite: false,
          job: '魔王',
          titleBadge: '苏醒之不死魔王',
          lv: 5,
          atk: 20,
          def: 18,
          mag: 22,
          spd: 19,
          hp: 10050,
          maxHp: 10050,
          mp: 6000,
          maxMp: 10050,
          subPage: 1,
          pageLabels: ['概览', '状态经验', '外观装备', '霸权天赋', '个人志'],
          canPrevPage: true,
          canNextPage: true,
          canPrevChara: false,
          canNextChara: true,
        },
        lines,
        bodyEndIndex: 7,
        buttonValCount: 0,
        defaultSetting: {},
        getLineKeyRoot: (_, i) => i,
        getParagraphStyle: () => ({}),
        activeAccelerators: [0, 4, 100, 101, 102],
        inputEnabled: true,
      },
      global: {
        stubs: {
          'el-row': { template: '<div class="stub-row"><slot /></div>' },
          'el-col': { template: '<div><slot /></div>' },
          'print-block': {
            props: ['line'],
            template:
              '<span class="stub-pb">{{ (line?.contents || []).map((c) => (typeof c === "string" ? c : c?.content || "")).join("") }}</span>',
          },
        },
      },
    });

    const bodyText = wrapper.find('.cd-body-content').text();
    expect(bodyText).toContain('素质：【威压感】');
    expect(bodyText).toContain('能力：顺从 Lv1');
    expect(wrapper.findAll('.cd-body-content br')).toHaveLength(0);

    const marryBtn = wrapper.find('[data-chara-act="4"]');
    expect(marryBtn.text()).toContain('结婚');
    expect(marryBtn.text()).not.toContain('耗半日');
    expect(marryBtn.find('[data-time-cost-icon]').exists()).toBe(true);
    expect(
      wrapper.find('[data-chara-act="0"] [data-time-cost-icon]').exists(),
    ).toBe(false);

    await wrapper.find('[data-page-prev]').trigger('click');
    await wrapper.find('[data-page-next]').trigger('click');
    await wrapper.find('[data-chara-nav="100"]').trigger('click');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(wrapper.emitted('value-return')).toEqual([
      [101],
      [102],
      [100],
      [102],
    ]);
    wrapper.unmount();
  });

  it('CharaRosterStage renders grouped rows, sort/filter controls, and edge paging buttons', async () => {
    const wrapper = mount(CharaRosterStage, {
      props: {
        roster: {
          page: 1,
          totalPages: 3,
          sortSelect: 1200,
          sortAct: 0,
          filterMode: 0,
          filterLabel: '全部显示',
          filteredTotal: 30,
          total: 30,
          canPrevPage: true,
          canNextPage: true,
          rows: [
            {
              cid: 0,
              acc: 0,
              group: 'master',
              badge: { content: '[魔王]', color: '#cfa86b' },
              name: '你',
              lv: 5,
              middleText: '攻击20/防御18',
              hp: 10050,
              maxHp: 10050,
              mp: 6000,
              maxMp: 10050,
              tags: [],
            },
            {
              cid: 17,
              acc: 17,
              group: 'unique',
              badge: { content: '[可调教]', color: '#6464ff' },
              categoryBadge: { content: '[★专属]', color: '#ffd787' },
              name: '玛奥',
              lv: 10,
              middleText: '攻击25/防御20',
              hp: 2000,
              maxHp: 2000,
              mp: 1800,
              maxMp: 1800,
              tags: [{ content: '<爱慕>', color: '#ff6464' }],
            },
          ],
        },
        inputEnabled: true,
      },
    });

    expect(wrapper.text()).toContain('魔王城直属眷属与专属角色');
    expect(wrapper.text()).toContain('玛奥');
    await wrapper.find('[data-roster-prev]').trigger('click');
    await wrapper.find('[data-roster-next]').trigger('click');
    await wrapper.find('[data-roster-cid="17"]').trigger('click');
    await wrapper.find('[data-roster-acc="999"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([
      [997],
      [998],
      [17],
      [999],
    ]);
    wrapper.unmount();
  });
});

const modernStubs = {
  'el-col': { template: '<div><slot /></div>' },
  'el-container': { template: '<div><slot /></div>' },
  'el-main': { template: '<div><slot /></div>' },
  'el-row': { template: '<div class="stub-row"><slot /></div>' },
  'el-scrollbar': {
    methods: { setScrollTop() {} },
    template: '<div><slot /></div>',
  },
  'el-input': {
    methods: { focus() {} },
    template: '<input />',
  },
  'print-block': {
    props: ['line'],
    template:
      '<span class="stub-pb">{{ (line?.contents || []).join("") || line?.content || "" }}</span>',
  },
};

function makeModernProps(lines, overrides = {}) {
  return {
    lines,
    buttonValCount: 0,
    defaultSetting: { gutter: 0, height: 18 },
    getLineKeyRoot: (_, i) => i,
    getParagraphStyle: () => ({}),
    inputParam: { key: 'k-page', any: false, useRule: false },
    shellState,
    ...overrides,
  };
}

describe('Universal edge-arrow paging (paging-utils & ModernShell)', () => {
  beforeEach(() => {
    resetShellState();
  });

  it('Achievement wall renders [900]/[901] edge arrows, strips inline 上一页/下一页, preserves [999] 合上, and supports ArrowRight', async () => {
    const lines = [
      { type: lineType.text, contents: ['铜 · 流程纪念 (1/2)'] },
      {
        type: lineType.button,
        accelerator: 900,
        valCount: 1,
        contents: ['上一页'],
      },
      {
        type: lineType.button,
        accelerator: 901,
        valCount: 1,
        contents: ['下一页'],
      },
      {
        type: lineType.button,
        accelerator: 999,
        valCount: 1,
        contents: ['合上'],
      },
    ];
    shellState.scene = {
      mode: 'subpage',
      subpage: 'achievement',
      title: '魔王实绩墙',
    };
    const wrapper = mount(ModernShell, {
      attachTo: document.body,
      props: makeModernProps(lines),
      global: { stubs: modernStubs },
    });

    expect(wrapper.find('[data-passage-prev]').text()).toContain('←');
    expect(wrapper.find('[data-passage-prev]').text()).toContain('900');
    expect(wrapper.find('[data-passage-next]').text()).toContain('→');
    expect(wrapper.find('[data-passage-next]').text()).toContain('901');

    const passageText = wrapper.find('.era-main-content').text();
    expect(passageText).not.toContain('上一页');
    expect(passageText).not.toContain('下一页');
    expect(passageText).toContain('合上');

    await wrapper.find('[data-passage-prev]').trigger('click');
    await wrapper.find('[data-passage-next]').trigger('click');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(wrapper.emitted('value-return')).toEqual([[900], [901], [901]]);
    wrapper.unmount();
  });

  it('detectPassagePaging maps reversed tailor (998/997) and config (102/101) paging buttons by label semantics', () => {
    const tailorPaging = detectPassagePaging([
      {
        type: lineType.button,
        accelerator: 998,
        valCount: 1,
        contents: ['上一页'],
      },
      {
        type: lineType.button,
        accelerator: 997,
        valCount: 1,
        contents: ['下一页'],
      },
    ]);
    expect(tailorPaging.active).toBe(true);
    expect(tailorPaging.prevAcc).toBe(998);
    expect(tailorPaging.nextAcc).toBe(997);

    const configPaging = detectPassagePaging([
      {
        type: lineType.button,
        accelerator: 102,
        valCount: 1,
        contents: ['上一页'],
      },
      {
        type: lineType.button,
        accelerator: 101,
        valCount: 1,
        contents: ['下一页'],
      },
    ]);
    expect(configPaging.active).toBe(true);
    expect(configPaging.prevAcc).toBe(102);
    expect(configPaging.nextAcc).toBe(101);
  });

  it('stripInlinePagingLines strips [101] 上一页 and [102] 下一页 from multiCol rows while preserving sibling [100] 返回', () => {
    const lines = [
      { type: lineType.text, contents: ['奴隶一览'] },
      {
        type: lineType.multiCol,
        columns: [
          {
            type: lineType.button,
            accelerator: 101,
            valCount: 1,
            contents: ['[101] 上一页'],
          },
          {
            type: lineType.button,
            accelerator: 100,
            valCount: 1,
            contents: ['[100] 返回'],
          },
          {
            type: lineType.button,
            accelerator: 102,
            valCount: 1,
            contents: ['[102] 下一页'],
          },
        ],
      },
    ];
    const paging = detectPassagePaging(lines);
    expect(paging.active).toBe(true);
    expect(paging.prevAcc).toBe(101);
    expect(paging.nextAcc).toBe(102);

    const stripped = stripInlinePagingLines(lines, 0, paging);
    expect(stripped).toHaveLength(2);
    expect(stripped[1].columns).toHaveLength(1);
    expect(stripped[1].columns[0].accelerator).toBe(100);
  });

  it('does not misclassify or strip non-paging action labels like 返回上一页', () => {
    const lines = [
      {
        type: lineType.button,
        accelerator: 999,
        valCount: 1,
        contents: ['返回上一页'],
      },
    ];
    const paging = detectPassagePaging(lines);
    expect(paging.active).toBe(false);
    expect(stripInlinePagingLines(lines, 0, paging)).toHaveLength(1);
  });

  it('applies explicit ablup-picker paging bounds to disable [data-passage-prev] on page 1 while enabling [data-passage-next]', async () => {
    const lines = [
      { type: lineType.text, contents: ['要提高谁的能力值？'] },
      {
        type: lineType.button,
        accelerator: 1000,
        valCount: 1,
        contents: ['- 上一页'],
      },
      {
        type: lineType.button,
        accelerator: 999,
        valCount: 1,
        contents: ['- 返  回'],
      },
      {
        type: lineType.button,
        accelerator: 1001,
        valCount: 1,
        contents: ['- 下一页'],
      },
    ];
    shellState.scene = {
      mode: 'subpage',
      subpage: 'ablup-picker',
      title: '能力提升',
    };
    shellState.panels['subpage-header'] = {
      id: 'subpage-header',
      title: '能力提升选人',
      data: {
        kind: 'ablup-picker',
        paging: { prevAcc: 1000, nextAcc: 1001, canPrev: false, canNext: true },
        quickActions: [{ acc: 999, label: '返回', isExit: true }],
      },
    };
    const wrapper = mount(ModernShell, {
      attachTo: document.body,
      props: makeModernProps(lines),
      global: { stubs: modernStubs },
    });

    const prevBtn = wrapper.find('[data-passage-prev]');
    const nextBtn = wrapper.find('[data-passage-next]');
    expect(prevBtn.attributes('disabled')).toBeDefined();
    expect(nextBtn.attributes('disabled')).toBeUndefined();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(wrapper.emitted('value-return')).toBeUndefined();

    await nextBtn.trigger('click');
    expect(wrapper.emitted('value-return')).toEqual([[1001]]);
    wrapper.unmount();
  });

  it('AblupStage renders Juel orb icons and triggers orb pulse + ability upgrade flare on state update', async () => {
    const wrapper = mount(AblupStage, {
      props: {
        ablup: {
          name: '玛奥',
          lv: 5,
          mark3: 0,
          hasAccelerator: false,
          juels: [
            { id: 0, label: '阴核', value: 1200, isDenial: false },
            { id: 4, label: '恭顺', value: 800, isDenial: false },
            { id: 100, label: '否定', value: 0, isDenial: true },
          ],
          abilities: [
            { acc: 0, label: 'C感觉', level: 1, canUpgrade: true, lost: false },
          ],
          tailAbilities: [],
        },
        inputEnabled: true,
      },
    });

    expect(wrapper.findAll('.juel-orb-icon')).toHaveLength(3);
    await wrapper.setProps({
      ablup: {
        name: '玛奥',
        lv: 5,
        mark3: 0,
        hasAccelerator: false,
        juels: [
          { id: 0, label: '阴核', value: 700, isDenial: false },
          { id: 4, label: '恭顺', value: 800, isDenial: false },
          { id: 100, label: '否定', value: 0, isDenial: true },
        ],
        abilities: [
          { acc: 0, label: 'C感觉', level: 2, canUpgrade: false, lost: false },
        ],
        tailAbilities: [],
      },
    });

    expect(wrapper.find('[data-juel-id="0"]').classes()).toContain('is-pulsing');
    expect(wrapper.find('[data-ablup-acc="0"]').classes()).toContain(
      'is-just-upgraded',
    );
    wrapper.unmount();
  });

  it('BattleHudBanner renders bloodmoon backdrop, strike/shield icons, dual-layer ghost HP bars, and hit shake/vignette respecting motionLevel', async () => {
    const baseBattle = {
      kind: 'duel',
      title: '血月魔城遭遇战',
      turn: 1,
      left: {
        cid: 0,
        name: '魔王',
        lv: 20,
        hp: 9000,
        maxHp: 10000,
        mp: 8000,
        maxMp: 10000,
        atk: 50,
        def: 60,
        tags: [],
      },
      right: {
        cid: 17,
        name: '勇者',
        lv: 15,
        hp: 1500,
        maxHp: 1500,
        mp: 1000,
        maxMp: 1000,
        atk: 30,
        def: 25,
        tags: [],
      },
    };
    const wrapper = mount(BattleHudBanner, {
      props: { battle: baseBattle, motionLevel: 'full' },
    });

    expect(wrapper.find('[data-battle-bg]').exists()).toBe(true);
    expect(wrapper.findAll('.battle-stat-icon')).toHaveLength(4);
    expect(wrapper.findAll('[data-gauge-ghost]')).toHaveLength(2);
    expect(wrapper.classes()).not.toContain('is-shaking');

    await wrapper.setProps({
      battle: {
        ...baseBattle,
        turn: 2,
        right: { ...baseBattle.right, hp: 1050, isHit: true, hpDelta: -450 },
      },
    });
    expect(wrapper.classes()).toContain('is-shaking');
    expect(wrapper.find('[data-battle-vignette]').exists()).toBe(true);
    wrapper.unmount();

    const offHud = mount(BattleHudBanner, {
      props: { battle: baseBattle, motionLevel: 'off' },
    });
    await offHud.setProps({
      battle: {
        ...baseBattle,
        turn: 2,
        right: { ...baseBattle.right, hp: 900, isHit: true, hpDelta: -600 },
      },
    });
    expect(offHud.classes()).not.toContain('is-shaking');
    expect(offHud.find('[data-battle-vignette]').exists()).toBe(false);
    offHud.unmount();
  });

  it('SubpageHeaderBar renders 5-realm invasion banner and ShopStage/WardrobeStage/SaveLoadStage render dark-gold icons', () => {
    const inv = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'invasion',
          lvCapText: '威权上限 Lv.60',
          monsterCount: 900,
          regions: [
            { label: '人间界', cur: 10000, max: 10000, pct: 100 },
            { label: '精灵族领域', cur: 5000, max: 20000, pct: 25 },
          ],
          quickActions: [{ acc: 999, label: '返回据点', isExit: true }],
        },
        inputEnabled: true,
      },
    });
    expect(inv.attributes('data-realm-banner')).toBe('realm_elf');
    inv.unmount();

    const wb = mount(WardrobeStage, {
      props: {
        wardrobe: { name: '玛奥', lv: 10, atk: 30, def: 25 },
        inputEnabled: true,
      },
    });
    expect(wb.findAll('.wb-act-icon')).toHaveLength(9);
    wb.unmount();
  });

  it('dispatches expedition stage state cleanly and switches BattleHudBanner backdrop to the active expedition stage', () => {
    dispatchUiIntent({
      op: 'state',
      payload: { slot: 'expedition', stage: 7, title: '暗夜血堡' },
    });
    expect(shellState.expeditionStage).toBe(7);
    expect(shellState.expeditionTitle).toBe('暗夜血堡');

    const hud = mount(BattleHudBanner, {
      props: {
        battle: {
          kind: 'duel',
          turn: 1,
          left: { cid: 0, name: '魔王', lv: 50, hp: 9000, maxHp: 10000, mp: 8000, maxMp: 10000, atk: 80, def: 70, tags: [] },
          right: { cid: 17, name: '血族贵女', lv: 350, hp: 5000, maxHp: 5000, mp: 3000, maxMp: 3000, atk: 60, def: 50, tags: [] },
        },
        expeditionStage: 7,
      },
    });
    expect(hud.find('[data-battle-bg]').attributes('src')).toContain('exp_7');
    hud.unmount();

    dispatchUiIntent({
      op: 'state',
      payload: { slot: 'expedition', stage: 0, title: '' },
    });
    expect(shellState.expeditionStage).toBe(0);
  });

  it('BattleHudBanner renders pure-text skip button and emits skip-battle when canSkip is true', async () => {
    const hud = mount(BattleHudBanner, {
      props: {
        canSkip: true,
        battle: {
          kind: 'duel',
          turn: 2,
          maxTurn: 10,
          isFinal: false,
          left: { cid: 0, name: '魔王', lv: 10, hp: 5000, maxHp: 5000, mp: 1000, maxMp: 1000, atk: 50, def: 40, tags: [] },
          right: { cid: 1, name: '勇者', lv: 8, hp: 800, maxHp: 1200, mp: 400, maxMp: 400, atk: 40, def: 30, tags: [] },
        },
      },
    });
    const skipBtn = hud.find('[data-battle-skip]');
    expect(skipBtn.exists()).toBe(true);
    expect(skipBtn.text()).toContain('快进跳过');
    await skipBtn.trigger('click');
    await hud.find('[data-battle-hud-banner]').trigger('click');
    expect(hud.emitted('skip-battle')).toHaveLength(2);

    await hud.setProps({ canSkip: false });
    expect(hud.find('[data-battle-skip]').exists()).toBe(false);
    await hud.find('[data-battle-hud-banner]').trigger('click');
    expect(hud.emitted('skip-battle')).toHaveLength(2);
    hud.unmount();
  });
});

describe('Modern Subpages Refactor (Quest, Atelier, SovereignTalent, PersonalChronicle)', () => {
  beforeEach(() => {
    resetShellState();
  });

  it('QuestStage renders main quest hero card, 3-column bounty cards, and emits slot/reroll/exit accelerators', async () => {
    const wrapper = mount(QuestStage, {
      props: {
        quest: {
          gold: '15,000 G',
          sideDone: 12,
          graduateAt: 100,
          totalPool: 90,
          rerollsLeft: 2,
          maxRerolls: 3,
          graduated: false,
          mainQuest: {
            completed: false,
            stage: 2,
            total: 12,
            title: '初筑魔城防线',
            goal: '布置 3 处陷阱并累计获得 20,000 G',
            rewardText: '金币 5,000 G + 威望 +15',
            desc: '前往陷阱货架与地下城进行布置。',
            progressBars: [
              { label: '已装陷阱', valueText: '2 / 3 处', pct: 67 },
              { label: '累计获得资金', valueText: '15,000 / 20,000 G', pct: 75 },
            ],
          },
          activeQuest: null,
          boardQuests: [
            {
              acc: 1,
              id: 0,
              star: 2,
              title: '初次审讯',
              goal: '完成 1 次牢房审讯',
              rewardText: '金币 1,200 G + 魔力结晶×2',
              desc: '在角色档案页执行审讯。',
              remaining: 2,
              unlocked: true,
              lockReason: '',
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('初筑魔城防线');
    expect(wrapper.text()).toContain('初次审讯');
    await wrapper.find('[data-quest-acc="1"]').trigger('click');
    await wrapper.find('[data-quest-acc="990"]').trigger('click');
    await wrapper.find('[data-quest-acc="999"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[1], [990], [999]]);
    wrapper.unmount();
  });

  it('AtelierStage renders KPI strip, 6 materials, local tabs, recipes, facilities, and emits action accelerators', async () => {
    const wrapper = mount(AtelierStage, {
      props: {
        atelier: {
          gold: '22,000 G',
          essence: 8,
          coreLv: 2,
          maxLv: 5,
          batchCount: 2,
          masteryRank: 3,
          masteryExp: 45,
          lastGold: 3200,
          workshopCount: 1,
          supervisor: { name: '露露姆', yieldPct: 20, greatPct: 10 },
          gardenWorkerCount: 1,
          maxGardenWorkers: 4,
          gardenWorkerNames: '玛奥',
          materials: [{ idx: 0, name: '暗影草', count: 12, sellPrice: 50 }],
          facilities: [
            {
              acc: 10,
              isCore: true,
              name: '炼金大釜与工坊核心',
              lv: 2,
              maxLv: 5,
              isMax: false,
              actionWord: '升级',
              costText: '2000G',
              affordable: true,
              yieldNote: '当前 2 炉/日',
              desc: '提升每日自动炼成炉数',
            },
          ],
          recipes: [
            {
              acc: 21,
              id: 1,
              name: '黑曜点金阵',
              active: true,
              locked: false,
              affordAll: true,
              affordOne: true,
              statusLabel: '★ 运转中',
              costPerBatch: '暗影草×2',
              desc: '自动换算大量金币',
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('黑曜点金阵');
    expect(wrapper.text()).toContain('露露姆');
    await wrapper.find('[data-atelier-tab="recipes"]').trigger('click');
    expect(wrapper.find('[data-atelier-facilities]').exists()).toBe(false);
    await wrapper.find('[data-atelier-tab="all"]').trigger('click');
    await wrapper.find('[data-atelier-acc="10"]').trigger('click');
    await wrapper.find('[data-atelier-acc="21"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[10], [21]]);
    wrapper.unmount();
  });

  it('SovereignTalentStage renders 3-branch tree, switches to awakenings tab, and emits node/respec/exit accelerators', async () => {
    const wrapper = mount(SovereignTalentStage, {
      props: {
        sovereign: {
          available: 2,
          spent: 1,
          total: 3,
          breakdown: '等级+1 / 主线+2',
          respecCost: 5000,
          canRespec: true,
          newlyAwakened: [],
          branches: [
            {
              key: 'dominion',
              title: '深渊支配系',
              subtitle: '调教与攻心',
              progCount: 1,
              tiers: [
                {
                  tier: 1,
                  roman: 'I',
                  cost: 1,
                  prevOk: true,
                  nodes: [
                    {
                      acc: 1,
                      code: '1A',
                      name: '铁腕支配',
                      styleTag: '强攻快感流',
                      short: '审讯冷却缩短',
                      active: true,
                      sibActive: false,
                      canClick: false,
                      statusLabel: '★ 生效',
                    },
                    {
                      acc: 2,
                      code: '1B',
                      name: '蚀心低语',
                      styleTag: '温养后宫流',
                      short: '攻心倍率提升',
                      active: false,
                      sibActive: true,
                      canClick: false,
                      statusLabel: '◇ 互斥锁定',
                    },
                    {
                      acc: 3,
                      code: '2A',
                      name: '深渊压迫',
                      styleTag: '强攻快感流',
                      short: '压制强化',
                      active: false,
                      sibActive: false,
                      canClick: true,
                      statusLabel: '1 点',
                    },
                  ],
                },
              ],
            },
          ],
          awakenings: [
            {
              label: '威压感',
              owned: false,
              conds: [{ text: '处刑 3 人', ok: true }],
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('铁腕支配');
    expect(wrapper.text()).toContain('5000G');
    expect(wrapper.find('[data-sv-node="2"]').classes()).toContain('is-locked');
    expect(wrapper.find('[data-sv-node="2"]').attributes('disabled')).toBeDefined();
    await wrapper.find('[data-sv-node="2"]').trigger('click');
    await wrapper.find('[data-sv-node="3"]').trigger('click');
    await wrapper.find('[data-sv-tab="awakenings"]').trigger('click');
    expect(wrapper.find('[data-sv-awakenings]').text()).toContain('威压感');
    await wrapper.find('[data-sv-acc="90"]').trigger('click');
    await wrapper.find('[data-sv-acc="999"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[3], [90], [999]]);
    wrapper.unmount();
  });

  it('PersonalChroniclePanel renders modern profile cards and CharaDetailStage supports clickable page tabs', async () => {
    const pc = mount(PersonalChroniclePanel, {
      props: {
        chronicle: {
          isMaster: false,
          identityHeading: '入城履历与身份纪要',
          exclusiveTitle: '青梅竹马勇者',
          race: '人类',
          personality: '坚毅',
          stateLabel: '魔王城待机（可调教）',
          originLine: '为救妹妹孤身闯入地下城。',
          kpis: [{ label: '累计接受调教', value: '5 次' }],
          job: '圣骑士',
          lv: 12,
          atkEff: 38,
          atkBase: 30,
          defEff: 32,
          defBase: 28,
          karma: { value: 45, label: '善良', desc: '仍保有正道秩序感' },
          faith: { value: 60, desc: '祈祷时常常走神' },
          masteries: [{ label: '女仆家政', val: 55, rank: '资深', mult: '1.28' }],
          savingsText: '300 G',
          debtText: '无负债',
          isSelfIntro: true,
          moodText: '「绝对不会向魔王低头……」',
        },
        inputEnabled: true,
      },
    });
    expect(pc.text()).toContain('青梅竹马勇者');
    expect(pc.text()).toContain('绝对不会向魔王低头');
    await pc.find('[data-chronicle-toggle="19"]').trigger('click');
    expect(pc.emitted('trigger-action')).toEqual([[19]]);
    pc.unmount();

    const detail = mount(CharaDetailStage, {
      props: {
        detail: {
          cid: 0,
          noText: 'NO.000',
          name: '你',
          isMaster: true,
          job: '魔王',
          lv: 10,
          atk: 30,
          def: 28,
          mag: 32,
          spd: 25,
          hp: 10000,
          maxHp: 10000,
          mp: 8000,
          maxMp: 10000,
          subPage: 0,
          pageLabels: ['概览', '状态经验', '外观装备', '霸权天赋', '个人志'],
          canPrevPage: false,
          canNextPage: true,
          canPrevChara: false,
          canNextChara: true,
        },
        lines: [],
        bodyEndIndex: 0,
        getLineKeyRoot: (_, i) => i,
        getParagraphStyle: () => ({}),
        inputEnabled: true,
      },
    });
    await detail.find('[data-page-tab="3"]').trigger('click');
    await detail.find('[data-page-tab="4"]').trigger('click');
    expect(detail.emitted('value-return')).toEqual([[113], [114]]);
    detail.unmount();
  });

  it('CharaDetailStage deduplicates classic HP/MP progress bars in bodyLines and excludes 110..114 from dockActions', () => {
    const detail = mount(CharaDetailStage, {
      props: {
        detail: {
          cid: 37,
          noText: 'NO.037',
          name: '露露姆',
          isMaster: false,
          job: '魔界女仆长',
          lv: 15,
          atk: 60,
          def: 60,
          mag: 60,
          spd: 60,
          hp: 2000,
          maxHp: 2000,
          mp: 2000,
          maxMp: 2000,
          subPage: 0,
          pageLabels: ['概览', '状态经验', '外观装备', '素质条件', '个人志'],
          canPrevPage: false,
          canNextPage: true,
          canPrevChara: true,
          canNextChara: false,
        },
        lines: [
          { type: lineType.divider, border: 'solid', content: '' },
          { type: lineType.text, contents: ['NO.037 露露姆'] },
          { type: lineType.text, contents: ['自称：露露姆'] },
          {
            type: lineType.multiCol,
            columns: [
              {
                type: lineType.progress,
                inContent: '体力',
                outContent: '(2000/2000)',
                percentage: 100,
              },
            ],
          },
          {
            type: lineType.multiCol,
            columns: [
              {
                type: lineType.progress,
                inContent: '气力',
                outContent: '(2000/2000)',
                percentage: 100,
              },
            ],
          },
          { type: lineType.text, contents: ['身高 157.6 cm'] },
          { type: lineType.button, accelerator: 10, contents: ['[10] 提升能力'] },
          {
            type: lineType.multiCol,
            columns: [
              { type: lineType.button, accelerator: 110, disabled: true, contents: ['[110] 概览'] },
              { type: lineType.button, accelerator: 111, disabled: false, contents: ['[111] 状态经验'] },
            ],
          },
        ],
        bodyEndIndex: 6,
        getLineKeyRoot: (_, i) => i,
        getParagraphStyle: () => ({}),
        inputEnabled: true,
      },
      global: {
        stubs: {
          'print-block': {
            props: ['line'],
            template: '<div class="stub-print-block">{{ line.type === 5 ? (line.inContent + line.outContent) : (line.contents || []).join("") }}</div>',
          },
          'el-row': { template: '<div><slot /></div>' },
          'el-col': { template: '<div><slot /></div>' },
        },
      },
    });
    const bodyText = detail.find('.cd-body-content').text();
    expect(bodyText).toContain('自称：露露姆');
    expect(bodyText).toContain('身高 157.6 cm');
    expect(bodyText).not.toContain('体力(2000/2000)');
    expect(bodyText).not.toContain('气力(2000/2000)');
    expect(detail.find('[data-chara-act="10"]').exists()).toBe(true);
    expect(detail.find('[data-chara-act="111"]').exists()).toBe(false);
    detail.unmount();
  });

  it('TreasuryStage switches 4 tabs and emits trigger-action for essence, consumables, armory, and bag sweep', async () => {
    const wrapper = mount(TreasuryStage, {
      props: {
        treasury: {
          gold: '50,000 G',
          essence: 6,
          intelCount: 2,
          weakCharges: 1,
          warSupplyCount: 2,
          materials: [{ idx: 0, name: '月光魔草', count: 12 }],
          essenceActions: [
            { acc: 701, label: '汲取精粹 / 魔力超载', costText: '耗 1 枚', summary: '回气力', disabled: false },
          ],
          hubActions: [
            { acc: 705, label: '暗部搜集密函', badge: '2,500 G', summary: '搜集密函', disabled: false },
          ],
          consumables: [
            { acc: 400, name: '力之种子', count: 3, summary: '攻击+3' },
          ],
          trainItems: [],
          armory: {
            weapons: [{ label: '魔剑 ×1' }],
            armors: [],
            traps: [],
            siege: [{ label: '破城冲车 ×1' }],
          },
          bagLootCount: 4,
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-treasury-panel="essence"]').exists()).toBe(true);
    await wrapper.find('[data-treasury-acc="701"]').trigger('click');
    await wrapper.find('[data-treasury-tab="consumables"]').trigger('click');
    expect(wrapper.find('[data-treasury-panel="consumables"]').exists()).toBe(true);
    await wrapper.find('[data-treasury-acc="400"]').trigger('click');
    await wrapper.find('[data-treasury-tab="armory"]').trigger('click');
    expect(wrapper.find('[data-treasury-panel="armory"]').text()).toContain('魔剑 ×1');
    await wrapper.find('[data-treasury-tab="bag"]').trigger('click');
    await wrapper.find('[data-treasury-acc="801"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[701], [400], [801]]);
    wrapper.unmount();
  });

  it('DungeonStage renders 3 tabs, floor trap slots, facility confirmation dialog, and emits actions', async () => {
    const wrapper = mount(DungeonStage, {
      props: {
        dungeon: {
          gold: '20,000 G',
          displayFlag: 1,
          notice: '已扩建 1 层的设施',
          noneSelected: false,
          buildCost: 10000,
          expandCost: 2000,
          expandMax: 3,
          floors: [
            { floor: 1, floorAcc: 110, selected: true, installed: true, facId: 500, expandLv: 2, slotText: '商店街' },
          ],
          palette: [{ acc: 500, label: '商店街' }],
          confirmDialog: {
            floorCount: 1,
            targetName: '商店街',
            desc: '每日产出税金',
            totalCostText: '10000 G',
          },
          monsterInterceptEnabled: true,
          doctrineLabel: '常规迎击',
          subordinateActions: [{ acc: 10, label: '部下总览' }],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-dungeon-notice]').text()).toContain('已扩建 1 层的设施');
    expect(wrapper.find('[data-dungeon-confirm]').exists()).toBe(true);
    await wrapper.find('[data-dungeon-acc="0"]').trigger('click');
    await wrapper.find('[data-dungeon-acc="900"]').trigger('click');
    await wrapper.find('[data-dungeon-acc="100"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[0], [900], [100]]);
    wrapper.unmount();
  });

  it('InnerSanctumStage renders halfday cards with count badges and emits trigger-action', async () => {
    const wrapper = mount(InnerSanctumStage, {
      props: {
        sanctum: {
          gold: '15,000 G',
          maouHp: '1800/2000',
          maouMp: '1500/2000',
          cards: [
            { acc: 1, title: '地牢审讯', costsTurn: true, count: 2, badge: '可审讯 2 人', tone: 'crimson', summary: '攻心审讯' },
            { acc: 7, title: '万界回想屋', costsTurn: false, badge: '图鉴回放', tone: 'arcane', summary: '结局回放' },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('可审讯 2 人');
    expect(wrapper.text()).toContain('不占时段');
    await wrapper.find('[data-sanctum-acc="1"]').trigger('click');
    await wrapper.find('[data-sanctum-acc="999"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[1], [999]]);
    wrapper.unmount();
  });

  it('ShopStage supports custom currencyLabel and isActive merit highlight', async () => {
    const wrapper = mount(ShopStage, {
      props: {
        shop: {
          mode: 'merit',
          currencyLabel: '魔玉',
          gold: '18 枚',
          tabs: [{ acc: 999, label: '启程', isExit: true }],
          sections: [
            {
              title: '王权法则',
              items: [
                { acc: 15, name: '双百王权', priceText: '已启用 / 0 玉切换', affordable: true, isActive: true },
              ],
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('.gold-chip').text()).toBe('魔玉：18 枚');
    expect(wrapper.find('[data-shop-acc="15"]').classes()).toContain('is-active-merit');
    await wrapper.find('[data-shop-acc="15"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[15]]);
    wrapper.unmount();
  });

  it('TitleStage renders black-gold gothic sword logo, key visual, NG+ badge, and emits title actions', async () => {
    const wrapper = mount(TitleStage, {
      props: {
        titleData: {
          title: 'era_maou / Redux',
          versionText: '1.0.4',
          author: 'odradekk / lizabove',
          hasClearSave: true,
          actions: [
            { acc: 0, label: '旧的奴隶', sub: '读取存档继续', primary: true },
            { acc: 1, label: '新的猎物', sub: '开启二周目或新档' },
            { acc: 2, label: '音乐设置 / 试听' },
            { acc: 3, label: '万界回想屋', accent: true },
          ],
        },
        inputEnabled: true,
        motionLevel: 'off',
      },
    });
    expect(wrapper.find('[data-title-logo]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Ver 1.0.4');
    expect(wrapper.text()).toContain('已有一周目通关档');
    await wrapper.find('[data-title-acc="0"]').trigger('click');
    await wrapper.find('[data-title-acc="3"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[0], [3]]);
    wrapper.unmount();
  });

  it('SubpageHeaderBar renders generic subpage banners for summon/labo/bank/achievement', () => {
    const wrapper = mount(SubpageHeaderBar, {
      props: {
        header: {
          kind: 'generic',
          subpage: 'achievement',
          chips: ['金币：15,000 G'],
          quickActions: [{ acc: 999, label: '返回据点', isExit: true }],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-generic-banner]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('InfrastructureStage renders facilities, museum exhibits, guard warning, and emits actions', async () => {
    const wrapper = mount(InfrastructureStage, {
      props: {
        infra: {
          gold: '7,000 G',
          guardCount: 0,
          exhibitTotal: 3,
          farmCount: 1,
          videoCount: 2,
          quickLinks: [
            { acc: 888, title: '魔城领地与炼金工坊', badge: '不占时段', summary: '自动炼成秘药与魔导装' },
            { acc: 500, title: '魔城综合宝库', badge: '不占时段', summary: '炼金素材与能力种子' },
          ],
          facilities: [
            { acc: 51, title: '人类牧场', count: 1, badge: '1 台', summary: '巡视肉便器', meta: '播种者：怪物', tone: 'crimson' },
            { acc: 99, title: '影像水晶球棚', count: 2, badge: '2 部', summary: '浏览已拍摄影像', tone: 'arcane' },
          ],
          exhibits: [
            { acc: 0, name: '石像', count: 2, unit: '个' },
            { acc: 9, name: '画像', count: 1, unit: '幅' },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.find('[data-infrastructure-stage]').exists()).toBe(true);
    expect(wrapper.text()).toContain('当前没有待机部下护卫');
    await wrapper.find('[data-infra-acc="888"]').trigger('click');
    await wrapper.find('[data-infra-acc="51"]').trigger('click');
    await wrapper.find('[data-infra-acc="0"]').trigger('click');
    await wrapper.find('[data-infra-acc="100"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([[888], [51], [0], [100]]);
    wrapper.unmount();
  });

  it('PtjStage renders roster, policy toggles, inspector 10-job matrix, and emits batch/per-chara accelerators', async () => {
    const wrapper = mount(PtjStage, {
      props: {
        ptj: {
          gold: '18,500 G',
          selectedCid: 35,
          defaultDays: 3,
          staminaCost: 500,
          lastNotice: { tone: 'ok', text: '已续派 1 人（菲娅[研究·3天]）' },
          policy: {
            autoDiligence: true,
            protectKeyRoles: true,
            autoRenew: false,
          },
          kpi: {
            totalCandidates: 2,
            rosterCount: 1,
            workingCount: 0,
            readyCount: 1,
            recoveringCount: 0,
            protectedCount: 1,
            totalPending: 0,
            readyCycleIncome: 9600,
            bestResearchMastery: 64,
            researchDiscountPct: 19,
            intelDroppedToday: false,
          },
          workers: [
            {
              cid: 35,
              name: '菲娅',
              nameColor: '',
              lv: 20,
              baseIncome: 476,
              stamina: 1800,
              maxStamina: 2000,
              staminaPct: 90,
              staminaMinPct: 25,
              canWorkStamina: true,
              maxDiligence: 5,
              roleTag: '',
              specialtySummary: '★研究(×2.0)',
              rosterEnabled: true,
              rosterJob: 409,
              rosterDays: 0,
              bestJob: 409,
              bestJobName: '研究',
              effectiveJob: 409,
              effectiveJobName: '研究',
              effectiveApt: 2.0,
              effectiveAptTag: '★王牌×2.0',
              effectiveMastery: 64,
              effectiveDiligence: 5,
              effectiveDays: 3,
              expectedShift: 1600,
              expectedCycle: 9600,
              status: 'ready',
              dispatchActive: false,
              dispatchJob: 0,
              dispatchJobName: '',
              dispatchDaysLeft: 0,
              dispatchShiftsLeft: 0,
              dispatchPending: 0,
              dispatchDone: 0,
              shiftDoneThisHalfday: false,
              accToggleRoster: 10035,
              accResetJob: 29035,
              accRecall: 30035,
              accDispatch: 40035,
              accShift: 50035,
              accDiligenceBase: 60350,
              accDaysBase: 70350,
              jobs: [
                {
                  job: 409,
                  idx: 9,
                  accSelect: 20359,
                  name: '研究',
                  rate: 2.0,
                  apt: 2.0,
                  aptTag: '★王牌×2.0',
                  mastery: 64,
                  diligence: 5,
                  allowed: true,
                  extraDesc: '知识道具最高7折',
                  expectedShift: 1600,
                  isSelected: true,
                  isEffective: true,
                  isWorking: false,
                },
              ],
            },
          ],
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('菲娅');
    expect(wrapper.text()).toContain('研究');
    expect(wrapper.find('[data-ptj-notice]').text()).toContain('已续派 1 人');
    await wrapper.find('[data-ptj-acc="888"]').trigger('click');
    await wrapper.find('[data-ptj-acc="9012"]').trigger('click');
    await wrapper.find('[data-ptj-roster="35"]').trigger('click');
    await wrapper.find('[data-ptj-job="35-409"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([
      [888],
      [9012],
      [10035],
      [20359],
    ]);
    wrapper.unmount();
  });

  it('BankStage renders 4 KPI cards, quick deposit/withdraw/loan/repay tiers, and emits bank/ptj-switch accelerators', async () => {
    const wrapper = mount(BankStage, {
      props: {
        bank: {
          gold: '10,000 G',
          cash: 10000,
          deposit: 20000,
          debt: 4600,
          deadline: 18,
          deadlineWarning: false,
          prestige: 40,
          maxLoan: 10000,
          availLoan: 4695,
          dailyInterestMin: 80,
          dailyInterestMax: 160,
          lastNotice: { tone: 'ok', text: '活期存款结算利息 +120 G。' },
          quick: {
            dep25: 2500,
            dep50: 5000,
            dep100: 10000,
            wd25: 5000,
            wd50: 10000,
            wd100: 20000,
            loan25: 1173,
            loan50: 2347,
            loan100: 4695,
            repay25: 1150,
            repay50: 2300,
            repayAll: 4600,
            canRepayFull: true,
          },
          ptjSummary: {
            rosterCount: 4,
            workingCount: 2,
            readyCount: 2,
            totalPending: 3500,
          },
        },
        inputEnabled: true,
      },
    });
    expect(wrapper.text()).toContain('魔界银行');
    expect(wrapper.text()).toContain('一键结清');
    expect(wrapper.find('[data-bank-notice]').text()).toContain('+120 G');
    await wrapper.find('[data-bank-acc="102"]').trigger('click');
    await wrapper.find('[data-bank-acc="403"]').trigger('click');
    await wrapper.find('[data-bank-acc="990"]').trigger('click');
    await wrapper.find('[data-bank-acc="999"]').trigger('click');
    expect(wrapper.emitted('trigger-action')).toEqual([
      [102],
      [403],
      [990],
      [999],
    ]);
    wrapper.unmount();
  });
});

describe('LaboStage modern shell', () => {
  it('renders workbench, 5 tabs, inline drawer, and emits trigger-action accelerators', async () => {
    const wrapper = mount(LaboStage, {
      props: {
        inputEnabled: true,
        labo: {
          gold: '250,000 G',
          goldRaw: 250000,
          medals: 5,
          essence: 12,
          elixirCount: 2,
          lastNotice: { type: 'ok', text: '已为【测试勇者】改写瞳色（-5,000 G）。' },
          subjects: [
            { cid: 0, noText: 'NO.000', name: '魔王', lv: 30, stateCode: 0, stateLabel: '魔王本人', isMaster: true, acc: 1000000 },
            { cid: 21, noText: 'NO.021', name: '测试勇者', lv: 18, stateCode: 0, stateLabel: '城内待机', isTarget: true, acc: 1000021 },
          ],
          activeSubject: {
            cid: 21,
            noText: 'NO.021',
            name: '测试勇者',
            isMaster: false,
            lv: 18,
            atk: 52,
            def: 44,
            hp: 1200,
            maxHp: 1500,
            mp: 900,
            maxMp: 1000,
            loveTag: '爱慕',
            stateLabel: '城内待机',
            karma: -40,
            karmaLabel: '中立',
            faith: 35,
            markReb: 1,
            erosion: 20,
            erosionStage: 1,
            bustLabel: '巨乳',
            hairColor: '金色',
            eyeColor: '蓝色',
            skinColor: '白皙',
            bodyType: '标准',
            ageText: '19岁',
            csDaily: '无',
            csBattle: '无',
            retreat: { active: false },
          },
          statSteppers: [
            {
              idx: 2,
              label: '基础攻击 (+1/次)',
              cur: 50,
              cap: 90,
              buttons: [{ label: '+1', times: 1, cost: 5000, disabled: false, acc: 3022021 }],
            },
          ],
          activeRetreats: [],
          tabs: {
            appearance: [
              {
                id: 'eye_color',
                title: '魔导美瞳 · 瞳色改写',
                tag: 'NEW',
                current: '蓝色',
                costText: '5,000 G',
                desc: '自由改写 14 种瞳色',
                drawerType: 'options',
                options: [{ label: '紫晶色', active: false, disabled: false, acc: 3003007 }],
              },
              {
                id: 'bust_up',
                title: '丰胸改造 (+1 档)',
                current: '巨乳',
                costText: '50,000 G',
                desc: '提升胸围',
                acc: 2000000,
                disabled: false,
              },
            ],
            mind: [],
            vitality: [],
            bloodline: [],
            workshop: [],
          },
        },
      },
    });

    expect(wrapper.find('[data-labo-notice]').text()).toContain('改写瞳色');
    await wrapper.find('[data-labo-card="eye_color"]').trigger('click');
    expect(wrapper.find('[data-labo-drawer="eye_color"]').exists()).toBe(true);
    await wrapper.find('[data-labo-acc="3003007"]').trigger('click');
    await wrapper.find('[data-labo-card="bust_up"]').trigger('click');
    await wrapper.find('[data-labo-tab="vitality"]').trigger('click');
    await wrapper.find('[data-labo-acc="3022021"]').trigger('click');
    await wrapper.find('[data-labo-acc="999"]').trigger('click');

    const emitted = wrapper.emitted('trigger-action').map((e) => e[0]);
    expect(emitted).toEqual([3003007, 2000000, 3022021, 999]);
  });

  it('renders AchievementStage with dual tabs, two-tier ee_hero states, gray uncollected names, and quick actions', async () => {
    const wrapper = mount(AchievementStage, {
      props: {
        inputEnabled: true,
        achievement: {
          summary: {
            jade: 18,
            achievementsDone: 2,
            achievementsTotal: 61,
            codexDoneUnits: 12,
            codexTargetUnits: 573,
            codexRemainingUnits: 561,
            codexOverallPct: 2,
            chronicleUnlocked: true,
            codexOverview: [
              { id: 'ee_hero', label: '异闻勇者', lit: 1, total: 50, remaining: 49, pct: 2, seen: 2, secondaryLabel: '已遭遇 2/50', unit: '位' },
              { id: 'talents', label: '素质图鉴', lit: 5, total: 270, remaining: 265, pct: 2, catalogTotal: 339, secondaryLabel: '全库共 339 项', unit: '种' },
              { id: 'monsters', label: '魔物图鉴', lit: 2, total: 49, remaining: 47, pct: 4, unit: '种' },
              { id: 'commands', label: '指令图鉴', lit: 3, total: 147, remaining: 144, pct: 2, unit: '条' },
              { id: 'roster', label: '预设名鉴', lit: 1, total: 29, remaining: 28, pct: 3, unit: '人' },
              { id: 'ends', label: '结局图鉴', lit: 0, total: 28, remaining: 28, pct: 0, unit: '个' },
            ],
          },
          achievements: [
            { id: 0, tier: 1, tierName: '铜', title: '开张大吉', desc: '完成第一次调教。', done: true, day: 1, jade: 1, extraReward: '2,000 G', progress: '' },
            { id: 36, tier: 4, tierName: '虹', title: '素质大全', desc: '素质图鉴点亮 270 种。', done: false, day: 0, jade: 5, extraReward: '', progress: '5 / 270 种' },
          ],
          codex: {
            eeHeroes: [
              { key: 'ee:mordred', slug: 'mordred', group: 'myth', groupLabel: '神话童话重构', title: '[圆桌叛剑]', name: '莫德蕾德', status: 2, raceLabel: '人类', jobLabel: '剑圣', personalityLabel: '狂傲', enterLine: '「我只认手里这把剑。」' },
              { key: 'ee:ruby', slug: 'ruby', group: 'myth', groupLabel: '神话童话重构', title: '[红帽猎手]', name: '露比', status: 1, raceLabel: '人类', jobLabel: '猎手', personalityLabel: '狡黠', enterLine: '「今天换换口味。」' },
              { key: 'ee:nimue', slug: 'nimue', group: 'myth', groupLabel: '神话童话重构', title: '[湖中圣女]', name: '妮缪', status: 0, raceLabel: '精灵', jobLabel: '魔法师', personalityLabel: '温柔', enterLine: '' },
            ],
            talents: [
              { id: 0, name: '处女', category: 'gender', categoryLabel: '性历与性别', lit: true, help: '尚未经历插入。' },
              { id: 10, name: '胆怯', category: 'personality', categoryLabel: '性格与心性', lit: false, help: '性格怯懦。' },
            ],
            monsters: [
              { id: 100, name: '狗头人', lit: true, stock: 5, lvText: 'Lv.1', atk: 1, def: 2, spd: 0, raceLabel: '亚人', specialLabel: '无', magicLabel: '无', resistLabels: [] },
              { id: 190, name: '骷髅兵', lit: false, stock: 0, lvText: '动态等级', atk: 0, def: 0, spd: 0, raceLabel: '不死族', specialLabel: '迷宫默认守卫', magicLabel: '无', resistLabels: [] },
            ],
            commands: [
              { id: 0, name: '爱抚', category: 'caress', categoryLabel: '爱抚与侍奉', color: '#FFB6C1', lit: true },
              { id: 10, name: '跳蛋', category: 'tool', categoryLabel: '器具与道具', color: '#6495ED', lit: false },
            ],
            roster: [{ cid: 17, name: '玛奥', displayName: '玛奥', lit: true, loveLit: true, lustLit: false }],
            ends: [{ key: 'normal', title: '百日的魔王', group: 'main', groupLabel: '主线与四界归顺', lit: false }],
          },
          actions: { chronicleAcc: 902, returnAcc: 999 },
        },
      },
    });

    expect(wrapper.find('[data-ach-jade]').text()).toContain('18');
    expect(wrapper.find('[data-ach-wall]').exists()).toBe(true);
    await wrapper.find('[data-ach-domain="codex"]').trigger('click');
    expect(wrapper.find('[data-codex-panel="ee_hero"]').exists()).toBe(true);
    expect(wrapper.find('[data-ee-hero="mordred"]').classes()).toContain('is-recruited');
    expect(wrapper.find('[data-ee-hero="ruby"]').classes()).toContain('is-seen');
    expect(wrapper.find('[data-ee-hero="nimue"]').classes()).toContain('is-uncollected');
    expect(wrapper.find('[data-ee-hero="nimue"]').text()).toContain('妮缪');

    await wrapper.find('[data-codex-tab="talents"]').trigger('click');
    expect(wrapper.find('[data-talent-id="10"]').text()).toContain('胆怯');
    await wrapper.find('[data-codex-tab="monsters"]').trigger('click');
    expect(wrapper.find('[data-monster-id="190"]').text()).toContain('骷髅兵');
    await wrapper.find('[data-codex-tab="commands"]').trigger('click');
    expect(wrapper.find('[data-cmd-id="10"]').text()).toContain('跳蛋');

    await wrapper.find('[data-ach-acc="902"]').trigger('click');
    await wrapper.find('[data-ach-acc="999"]').trigger('click');
    const emitted = wrapper.emitted('trigger-action').map((e) => e[0]);
    expect(emitted).toEqual([902, 999]);
  });
});
