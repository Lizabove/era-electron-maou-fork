<script setup>
import { computed } from 'vue';

import { getTrainTabIcon } from '@/renderer/shell/shell-assets';
import { setActiveTrainTab, shellState } from '@/renderer/shell/shell-store';

// eslint-disable-next-line no-undef
const props = defineProps({
  train: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const TRAIN_TABS = [
  { id: 'all', label: '全部', color: '#cfa86b' },
  { id: 'caress', label: '爱抚', color: '#FFB6C1' },
  { id: 'service', label: '侍奉', color: '#F4A460' },
  { id: 'tool', label: '器具', color: '#6495ED' },
  { id: 'v_sex', label: 'V系', color: '#FFA500' },
  { id: 'a_sex', label: 'A系', color: '#DB7093' },
  { id: 'sm', label: 'SM重口', color: '#FF6347' },
  { id: 'special', label: '特殊', color: '#A78BFA' },
  { id: 'aux', label: '场景/药剂', color: '#E8E2DC' },
];

const CATEGORY_ACCENT = {
  caress: '#FFB6C1',
  service: '#F4A460',
  tool: '#6495ED',
  v_sex: '#FFA500',
  a_sex: '#DB7093',
  sm: '#FF6347',
  special: '#A78BFA',
  aux: '#D8CFC8',
};

const activeTab = computed({
  get: () => shellState.activeTrainTab || 'all',
  set: (val) => setActiveTrainTab(val),
});

const commands = computed(() => props.train?.commands || []);
const recentItems = computed(() => props.train?.recentItems || []);
const subMenus = computed(() => props.train?.subMenus || []);
const allFilters = computed(() => props.train?.filters || []);

const showAllFilter = computed(
  () =>
    allFilters.value.find((f) => f.isShowAll || Number(f.acc) === 909) || null,
);

const categoryFilters = computed(() =>
  allFilters.value.filter((f) => !f.isShowAll && Number(f.acc) !== 909),
);

const VALID_TAB_KEYS = new Set([
  'caress',
  'service',
  'tool',
  'v_sex',
  'a_sex',
  'sm',
  'special',
  'aux',
]);

function normalizeCategory(cat) {
  return VALID_TAB_KEYS.has(cat) ? cat : 'aux';
}

const tabCounts = computed(() => {
  const counts = {
    all: commands.value.length,
    caress: 0,
    service: 0,
    tool: 0,
    v_sex: 0,
    a_sex: 0,
    sm: 0,
    special: 0,
    aux: 0,
  };
  for (const cmd of commands.value) {
    const key = normalizeCategory(cmd.category);
    counts[key] += 1;
  }
  return counts;
});

const filteredCommands = computed(() => {
  if (activeTab.value === 'all') {
    return commands.value;
  }
  return commands.value.filter(
    (cmd) => normalizeCategory(cmd.category) === activeTab.value,
  );
});

function commandAccentStyle(cmd) {
  if (cmd.blocked) {
    return {};
  }
  if (cmd.fresh) {
    return { '--cmd-accent': '#7CFC00' };
  }
  if (cmd.active) {
    return { '--cmd-accent': '#C586FF' };
  }
  if (cmd.ascended) {
    return { '--cmd-accent': '#FF69B4' };
  }
  return { '--cmd-accent': CATEGORY_ACCENT[cmd.category] || '#D8CFC8' };
}

function trigger(acc) {
  if (!props.inputEnabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section data-train-command-dock class="train-command-dock" @click.stop>
    <div class="dock-top-bar">
      <div class="dock-tabs" role="tablist" aria-label="调教指令分类">
        <button
          v-for="tab in TRAIN_TABS"
          :key="tab.id"
          type="button"
          role="tab"
          class="dock-tab maou-sheen-btn"
          :data-train-tab="tab.id"
          :aria-selected="activeTab === tab.id"
          :class="{ 'is-active': activeTab === tab.id }"
          :style="{ '--tab-color': tab.color }"
          @click="activeTab = tab.id"
        >
          <img
            v-if="getTrainTabIcon(tab.id)"
            :src="getTrainTabIcon(tab.id)"
            alt=""
            class="tab-icon"
          />
          <span v-else class="tab-dot" />
          <span>{{ tab.label }}</span>
          <span class="tab-count">{{ tabCounts[tab.id] || 0 }}</span>
        </button>
      </div>

      <div class="dock-filter-tools">
        <button
          v-if="showAllFilter"
          type="button"
          class="tool-pill is-show-all"
          :class="{ 'is-on': showAllFilter.enabled }"
          :disabled="!inputEnabled"
          :title="showAllFilter.tooltip || showAllFilter.label"
          @click="trigger(showAllFilter.acc)"
        >
          <span class="acc">[{{ showAllFilter.acc }}]</span>
          显示进阶：{{ showAllFilter.enabled ? '开' : '关' }}
        </button>
        <button
          v-for="flt in categoryFilters"
          :key="`flt-${flt.acc}`"
          type="button"
          class="tool-pill is-cat-filter"
          :class="{ 'is-muted': flt.enabled }"
          :style="
            !flt.enabled && flt.color ? { '--flt-color': flt.color } : undefined
          "
          :disabled="!inputEnabled"
          :title="flt.tooltip || flt.label"
          @click="trigger(flt.acc)"
        >
          <span class="acc">[{{ flt.acc }}]</span>
          {{ flt.label.replace('过滤', '') }}
        </button>
      </div>
    </div>

    <div v-if="recentItems.length > 0" class="dock-recent-bar">
      <span class="recent-label">最近执行</span>
      <div class="recent-pills">
        <button
          v-for="item in recentItems"
          :key="`recent-${item.acc}`"
          type="button"
          class="recent-btn"
          :class="{
            'is-blocked': item.blocked,
            'is-ascended': !item.blocked && item.ascended,
            'is-active': !item.blocked && item.active,
          }"
          :disabled="!inputEnabled"
          :title="item.tooltip || item.label"
          @click="trigger(item.acc)"
        >
          <span class="acc">[{{ item.acc }}]</span>
          <span>{{ item.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="train.emptyNearMissNote" class="dock-empty-note">
      {{ train.emptyNearMissNote }}
    </div>

    <div class="dock-cmd-scroll">
      <div v-if="filteredCommands.length === 0" class="dock-no-cmds">
        当前分类下暂无可用指令。
      </div>
      <div v-else class="dock-cmd-grid">
        <button
          v-for="cmd in filteredCommands"
          :key="`cmd-${cmd.acc}-${cmd.comId}`"
          type="button"
          class="train-cmd-btn maou-sheen-btn"
          :data-cmd-acc="cmd.acc"
          :data-cmd-id="cmd.comId"
          :data-cmd-category="cmd.category"
          :class="{
            'is-blocked': cmd.blocked,
            'is-fresh': !cmd.blocked && cmd.fresh,
            'is-ascended': !cmd.blocked && cmd.ascended,
            'is-active': !cmd.blocked && cmd.active,
          }"
          :style="commandAccentStyle(cmd)"
          :disabled="!inputEnabled"
          :title="cmd.tooltip || cmd.label"
          @click="trigger(cmd.acc)"
        >
          <span class="acc">[{{ cmd.acc }}]</span>
          <span class="cmd-label">{{ cmd.label }}</span>
        </button>
      </div>
    </div>

    <div v-if="subMenus.length > 0" class="dock-submenu-bar">
      <button
        v-for="sub in subMenus"
        :key="`sub-${sub.acc}`"
        type="button"
        class="sub-btn maou-sheen-btn"
        :class="{ 'is-exit': Number(sub.acc) === 999 }"
        :disabled="!inputEnabled"
        :title="sub.tooltip || sub.label"
        @click="trigger(sub.acc)"
      >
        <span class="acc">[{{ sub.acc }}]</span>
        <span>{{ sub.label }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.train-command-dock {
  flex: none;
  margin-top: 8px;
  padding: 9px 11px;
  border-radius: 5px;
  background: rgba(14, 11, 19, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 52vh;
}

.dock-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.dock-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.dock-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #c8bdb4;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  transition: all 0.12s;

  &:hover {
    border-color: var(--tab-color, #cfa86b);
    color: #fff2dc;
  }

  &.is-active {
    background: rgba(207, 168, 107, 0.16);
    border-color: var(--tab-color, #cfa86b);
    color: #fff6e6;
    font-weight: 600;
  }
}

.tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tab-color, #cfa86b);
}

.tab-icon {
  width: 20px;
  height: 20px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.tab-count {
  font-family: Consolas, monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  opacity: 0.8;
}

.dock-filter-tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.tool-pill {
  padding: 2px 7px;
  border-radius: 3px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--flt-color, #d8cfc8);
  cursor: pointer;
  transition: all 0.12s;

  &.is-show-all.is-on {
    border-color: rgba(255, 215, 0, 0.72);
    background: rgba(255, 215, 0, 0.14);
    color: #ffd700;
    font-weight: 600;
  }

  &.is-muted {
    color: #7f7f7f;
    border-color: rgba(127, 127, 127, 0.36);
    text-decoration: line-through;
    opacity: 0.75;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.dock-recent-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 4px 7px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.07);
  border: 1px solid rgba(207, 168, 107, 0.18);
}

.recent-label {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  flex: none;
}

.recent-pills {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.recent-btn {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(30, 24, 38, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.36);
  color: #f0e6de;
  cursor: pointer;

  &.is-blocked {
    border-style: dashed;
    border-color: rgba(127, 127, 127, 0.55);
    color: #999;
  }

  &.is-ascended {
    border-color: rgba(255, 105, 180, 0.65);
    color: #ffb8dc;
  }

  &.is-active {
    border-color: rgba(197, 134, 255, 0.7);
    color: #e6c6ff;
  }

  &:hover:not(:disabled) {
    background: rgba(46, 36, 58, 0.96);
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.dock-empty-note {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffd75e;
  padding: 2px 4px;
}

.dock-cmd-scroll {
  overflow-y: auto;
  min-height: 64px;
  max-height: clamp(210px, 28vh, 340px);
  padding-right: 2px;
}

.dock-no-cmds {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e938d;
  padding: 8px 4px;
}

.dock-cmd-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.train-cmd-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(24, 20, 31, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-left: 3px solid var(--cmd-accent, #d8cfc8);
  color: #ece5df;
  cursor: pointer;
  transition: all 0.12s;
  min-width: 0;

  &:hover:not(:disabled) {
    background: rgba(38, 31, 49, 0.96);
    border-color: var(--cmd-accent, #cfa86b);
  }

  &.is-fresh {
    border-color: rgba(124, 252, 0, 0.62);
    border-left-color: #7cfc00;
    color: #c8ff94;
    background: rgba(24, 38, 22, 0.86);
  }

  &.is-ascended {
    border-color: rgba(255, 105, 180, 0.52);
    border-left-color: #ff69b4;
    color: #ffc2e0;
  }

  &.is-active {
    border-color: rgba(197, 134, 255, 0.65);
    border-left-color: #c586ff;
    background: rgba(42, 26, 56, 0.88);
    color: #ebd4ff;
  }

  &.is-blocked {
    border-style: dashed;
    border-color: rgba(127, 127, 127, 0.55);
    border-left: 3px dashed #7f7f7f;
    background: rgba(20, 18, 24, 0.62);
    color: #8f8b88;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.cmd-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acc {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  flex: none;
}

.dock-submenu-bar {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px solid rgba(207, 168, 107, 0.2);
}

.sub-btn {
  padding: 3px 8px;
  border-radius: 3px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(22, 18, 28, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.3);
  color: #e4d8ce;
  cursor: pointer;
  transition: all 0.12s;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
    color: #fff2d6;
  }

  &.is-exit {
    margin-left: auto;
    border-color: rgba(226, 92, 108, 0.52);
    background: rgba(68, 24, 32, 0.82);
    color: #ffd0d7;

    &:hover:not(:disabled) {
      border-color: #ff6e84;
      background: rgba(112, 34, 46, 0.9);
      color: #ffffff;
    }
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

@media (max-width: 1200px) {
  .dock-cmd-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 780px) {
  .dock-cmd-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
