<script setup>
import { computed, ref } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  sovereign: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
  embedded: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeView = ref('tree');

const branches = computed(() => props.sovereign?.branches || []);
const awakenings = computed(() => props.sovereign?.awakenings || []);
const awakenedCount = computed(
  () => awakenings.value.filter((a) => a.owned).length,
);

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}

function onNodeClick(node) {
  if (props.embedded) {
    trigger(24);
    return;
  }
  if (!node.canClick) {
    return;
  }
  trigger(node.acc);
}
</script>

<template>
  <section
    data-sovereign-stage
    class="sovereign-stage"
    :class="{ 'is-embedded': embedded }"
    aria-label="魔王霸权天赋树与固有权能"
    @click.stop
  >
    <header class="sv-header">
      <div class="sv-summary-left">
        <div class="sv-points-pill" :class="{ 'has-pts': (sovereign.available || 0) > 0 }">
          <span class="sv-pts-label">可用霸权点</span>
          <span class="sv-pts-num">{{ sovereign.available || 0 }}</span>
        </div>
        <div class="sv-meta-stack">
          <div class="sv-meta-line">
            <span>已投入 {{ sovereign.spent || 0 }} / 总计 {{ sovereign.total || 0 }} 点</span>
            <span v-if="sovereign.breakdown" class="sv-breakdown">
              {{ sovereign.breakdown }}
            </span>
          </div>
          <div class="sv-rule-line">
            每系按第I阶(1点) ➔ 第II阶(1点) ➔ 第III阶(2点)递进；同阶 A/B 二选一互斥锁定，选定后需花 {{ sovereign.respecCost || 5000 }}G 洗点重置
          </div>
        </div>
      </div>

      <div class="sv-header-actions">
        <div v-if="awakenings.length > 0" class="sv-view-tabs">
          <button
            type="button"
            class="sv-tab-btn"
            :class="{ 'is-active': activeView === 'tree' }"
            data-sv-tab="tree"
            @click="activeView = 'tree'"
          >
            霸权天赋树
          </button>
          <button
            type="button"
            class="sv-tab-btn"
            :class="{ 'is-active': activeView === 'awakenings' }"
            data-sv-tab="awakenings"
            @click="activeView = 'awakenings'"
          >
            固有权能 ({{ awakenedCount }}/{{ awakenings.length }})
          </button>
        </div>

        <button
          v-if="embedded"
          type="button"
          class="sv-btn is-primary maou-sheen-btn"
          data-sv-acc="24"
          :disabled="!inputEnabled"
          @click="trigger(24)"
        >
          <span class="acc">[24]</span>天赋加点与重置
        </button>

        <template v-else>
          <button
            type="button"
            class="sv-btn is-warn maou-sheen-btn"
            data-sv-acc="90"
            :disabled="!inputEnabled || !sovereign.canRespec"
            :title="`消耗 ${sovereign.respecCost || 0} G 归还全部已投入霸权点数`"
            @click="trigger(90, !sovereign.canRespec)"
          >
            <span class="acc">[90]</span>重置天赋 ({{ sovereign.respecCost || 0 }}G)
          </button>
          <button
            type="button"
            class="sv-btn is-exit"
            data-sv-acc="999"
            :disabled="!inputEnabled"
            @click="trigger(999)"
          >
            <span class="acc">[999]</span>返回档案
          </button>
        </template>
      </div>
    </header>

    <div
      v-if="
        Array.isArray(sovereign.newlyAwakened) &&
        sovereign.newlyAwakened.length > 0
      "
      class="sv-awaken-banner"
    >
      ★ 霸业达成共鸣：已自动觉醒魔王固有权能 {{ sovereign.newlyAwakened.join(' ') }}
    </div>

    <div v-if="activeView === 'tree'" class="sv-branches-grid" data-sv-tree>
      <section
        v-for="branch in branches"
        :key="`branch-${branch.key}`"
        class="sv-branch-col"
        :class="`is-${branch.key}`"
      >
        <div class="sv-branch-head">
          <div>
            <h3 class="sv-branch-title">{{ branch.title }}</h3>
            <span class="sv-branch-sub">{{ branch.subtitle }}</span>
          </div>
          <span class="sv-tier-count">{{ branch.progCount || 0 }}/3 阶</span>
        </div>

        <div class="sv-tiers-stack">
          <div
            v-for="tier in branch.tiers"
            :key="`tier-${branch.key}-${tier.tier}`"
            class="sv-tier-block"
            :class="{ 'is-locked': !tier.prevOk }"
          >
            <div class="sv-tier-label">
              <span>第 {{ tier.roman }} 阶</span>
              <span class="sv-tier-cost">{{ tier.cost }} 点</span>
            </div>

            <div class="sv-pair-grid">
              <button
                v-for="node in tier.nodes"
                :key="`node-${node.acc}`"
                type="button"
                class="sv-node-card maou-sheen-btn"
                :class="{
                  'is-active': node.active,
                  'is-swappable': node.sibActive && node.canClick,
                  'is-unlockable': !node.active && !node.sibActive && node.canClick,
                  'is-locked': !node.active && !node.canClick,
                }"
                :data-sv-node="node.acc"
                :disabled="!inputEnabled || (!embedded && !node.canClick)"
                :title="node.tooltip || node.desc"
                @click="onNodeClick(node)"
              >
                <div class="sv-node-top">
                  <span class="sv-node-code">{{ node.code }}</span>
                  <span class="sv-node-status">{{ node.statusLabel }}</span>
                </div>
                <div class="sv-node-name">{{ node.name }}</div>
                <span v-if="node.styleTag" class="sv-style-tag">{{ node.styleTag }}</span>
                <p class="sv-node-desc">{{ node.short || node.desc }}</p>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="sv-awaken-grid" data-sv-awakenings>
      <article
        v-for="item in awakenings"
        :key="`awk-${item.label}`"
        class="sv-awk-card"
        :class="{ 'is-owned': item.owned }"
      >
        <div class="sv-awk-head">
          <h4 class="sv-awk-title">{{ item.label }}</h4>
          <span class="sv-awk-badge">
            {{ item.owned ? '★ 已觉醒' : '未觉醒' }}
          </span>
        </div>
        <div v-if="!item.owned" class="sv-cond-list">
          <span
            v-for="c in item.conds"
            :key="`cond-${item.label}-${c.text}`"
            class="sv-cond-pill"
            :class="{ 'is-ok': c.ok }"
          >
            {{ c.ok ? '✓' : '○' }} {{ c.text }}
          </span>
        </div>
        <p v-else class="sv-awk-owned-note">已永久觉醒该项魔王固有权能与霸主尊号</p>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.sovereign-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding-right: 4px;

  &.is-embedded {
    overflow: visible;
    padding-right: 0;
  }
}

.sv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 13px;
  border-radius: 6px;
  background: rgba(19, 15, 27, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.38);
}

.sv-summary-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.sv-points-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5px 12px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.16);
  min-width: 82px;

  &.has-pts {
    background: rgba(78, 201, 139, 0.16);
    border-color: rgba(78, 201, 139, 0.52);

    .sv-pts-num {
      color: #98f5c4;
    }
  }
}

.sv-pts-label {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #b5aba3;
}

.sv-pts-num {
  font-family: Consolas, monospace;
  font-size: calc(18px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #ffe299;
  line-height: 1.15;
}

.sv-meta-stack {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sv-meta-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f0e6de;
}

.sv-breakdown {
  font-weight: 400;
  color: #b5aba3;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.sv-rule-line {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9bcdf5;
}

.sv-header-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.sv-view-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
}

.sv-tab-btn {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #d6ccc4;
  cursor: pointer;

  &.is-active {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
  }
}

.sv-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.36);
  color: #eee5de;
  cursor: pointer;

  &.is-primary {
    border-color: rgba(240, 190, 103, 0.65);
    background: rgba(207, 168, 107, 0.22);
    color: #fff3d1;
    font-weight: 700;
  }

  &.is-warn {
    border-color: rgba(240, 176, 92, 0.5);
    background: rgba(46, 30, 24, 0.88);
    color: #ffd8a6;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.24);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.sv-awaken-banner {
  padding: 8px 12px;
  border-radius: 5px;
  background: rgba(26, 48, 38, 0.86);
  border: 1px solid rgba(78, 201, 139, 0.52);
  color: #a3f5c8;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
}

.sv-branches-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.sv-branch-col {
  padding: 11px;
  border-radius: 7px;
  background: rgba(20, 16, 28, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.26);
  display: flex;
  flex-direction: column;
  gap: 9px;

  &.is-dominion {
    border-top: 3px solid #e06c9f;
  }

  &.is-governance {
    border-top: 3px solid #f0be67;
  }

  &.is-warfare {
    border-top: 3px solid #6da9e8;
  }
}

.sv-branch-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
}

.sv-branch-title {
  margin: 0;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(14.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.sv-branch-sub {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #a69c95;
}

.sv-tier-count {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  color: #f1d399;
  flex: none;
}

.sv-tiers-stack {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.sv-tier-block {
  display: flex;
  flex-direction: column;
  gap: 5px;

  &.is-locked {
    opacity: 0.72;
  }
}

.sv-tier-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #b7dcff;
}

.sv-tier-cost {
  font-family: Consolas, monospace;
  color: #e8c78a;
}

.sv-pair-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.sv-node-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 9px;
  border-radius: 5px;
  text-align: left;
  font-family: inherit;
  background: rgba(28, 23, 38, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #ece5df;
  cursor: pointer;
  transition: all 0.13s;

  &.is-active {
    background: rgba(22, 42, 34, 0.92);
    border-color: rgba(78, 201, 139, 0.72);
    box-shadow: 0 0 10px rgba(78, 201, 139, 0.16);

    .sv-node-status {
      color: #98f5c4;
    }
  }

  &.is-swappable {
    background: rgba(42, 30, 24, 0.88);
    border-color: rgba(240, 176, 92, 0.56);

    .sv-node-status {
      color: #ffd79e;
    }
  }

  &.is-unlockable {
    border-color: rgba(109, 169, 232, 0.55);

    .sv-node-status {
      color: #a6d8ff;
    }
  }

  &.is-locked {
    opacity: 0.62;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    transform: translateY(-1px);
  }

  &:disabled {
    cursor: default;
    transform: none;
  }
}

.sv-node-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.sv-node-code {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #cfa86b;
}

.sv-node-status {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #b7aca4;
}

.sv-node-name {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f8eee2;
}

.sv-style-tag {
  align-self: flex-start;
  font-size: calc(10px * var(--era-ui-scale, 1));
  padding: 0 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  color: #d6cbc2;
}

.sv-node-desc {
  margin: 0;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b7ada6;
  line-height: 1.4;
}

.sv-awaken-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.sv-awk-card {
  padding: 11px 13px;
  border-radius: 6px;
  background: rgba(20, 16, 28, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.13);
  display: flex;
  flex-direction: column;
  gap: 7px;

  &.is-owned {
    border-color: rgba(78, 201, 139, 0.55);
    background: rgba(20, 36, 30, 0.88);
  }
}

.sv-awk-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sv-awk-title {
  margin: 0;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.sv-awk-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.07);
  color: #b7aca4;

  .is-owned & {
    background: rgba(78, 201, 139, 0.2);
    color: #9df5c6;
  }
}

.sv-cond-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.sv-cond-pill {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #a69c95;

  &.is-ok {
    background: rgba(78, 201, 139, 0.14);
    border-color: rgba(78, 201, 139, 0.4);
    color: #a3f5c8;
  }
}

.sv-awk-owned-note {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9be8be;
}

.acc {
  font-family: Consolas, monospace;
  color: #cfa86b;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

@media (max-width: 1120px) {
  .sv-branches-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 780px) {
  .sv-awaken-grid {
    grid-template-columns: 1fr;
  }
}
</style>
