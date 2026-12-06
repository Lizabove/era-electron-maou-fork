<script setup>
import { computed } from 'vue';

import {
  getFacilityIcon,
  getSubpageBanner,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  dungeon: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const displayFlag = computed(() => Number(props.dungeon?.displayFlag || 0));
const floors = computed(() => props.dungeon?.floors || []);
const palette = computed(() => props.dungeon?.palette || []);
const confirmDialog = computed(() => props.dungeon?.confirmDialog || null);
const subordinateActions = computed(
  () => props.dungeon?.subordinateActions || [],
);

const tabs = [
  { acc: 900, flag: 0, label: '陷阱布设', title: '查看并批量布设地下城 1~9 层的陷阱阵图' },
  { acc: 901, flag: 1, label: '设施修建', title: '查看、修建或扩建地下城 1~9 层的领地设施' },
  { acc: 902, flag: 2, label: '魔导戒指', title: '查看并配备地下城 1~9 层驻防生效的魔导戒指' },
];

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-dungeon-stage
    class="dungeon-stage"
    aria-label="地下城布防总览"
    @click.stop
  >
    <header class="dg-top-bar has-banner">
      <div class="dg-banner-bg" aria-hidden="true">
        <img :src="getSubpageBanner('dungeon')" alt="" class="dg-banner-img" />
        <div class="dg-banner-scrim" />
      </div>
      <div class="dg-title-group">
        <span class="dg-badge-crown">地下城布防</span>
        <span class="dg-gold-chip">金币：{{ dungeon.gold || '0 G' }}</span>
        <div class="dg-tabs">
          <button
            v-for="tab in tabs"
            :key="`dg-tab-${tab.acc}`"
            type="button"
            class="dg-tab-btn maou-sheen-btn"
            :class="{ 'is-active': displayFlag === tab.flag }"
            :data-dungeon-acc="tab.acc"
            :disabled="!inputEnabled || displayFlag === tab.flag"
            :title="tab.title"
            @click="trigger(tab.acc, displayFlag === tab.flag)"
          >
            <span class="acc">[{{ tab.acc }}]</span>{{ tab.label }}
          </button>
        </div>
      </div>
      <button
        type="button"
        class="dg-btn is-exit"
        data-dungeon-acc="999"
        :disabled="!inputEnabled"
        @click="trigger(999)"
      >
        <span class="acc">[999]</span>返回据点
      </button>
    </header>

    <div v-if="dungeon.notice" class="dg-notice" data-dungeon-notice>
      {{ dungeon.notice }}
    </div>

    <section
      v-if="confirmDialog"
      class="dg-confirm-card"
      data-dungeon-confirm
    >
      <div class="dg-confirm-head">
        <h3 class="dg-confirm-title">
          确认在 {{ confirmDialog.floorCount }} 个阶层修建【{{ confirmDialog.targetName }}】
        </h3>
        <span class="dg-confirm-cost">合计花费：{{ confirmDialog.totalCostText }}</span>
      </div>
      <p v-if="confirmDialog.desc" class="dg-confirm-desc">
        {{ confirmDialog.desc }}
      </p>
      <div class="dg-confirm-actions">
        <button
          type="button"
          class="dg-btn is-accent maou-sheen-btn"
          data-dungeon-acc="0"
          :disabled="!inputEnabled"
          @click="trigger(0)"
        >
          <span class="acc">[0]</span>确定修建
        </button>
        <button
          type="button"
          class="dg-btn is-exit"
          data-dungeon-acc="1"
          :disabled="!inputEnabled"
          @click="trigger(1)"
        >
          <span class="acc">[1]</span>取消
        </button>
      </div>
    </section>

    <section class="dg-matrix-section" data-dungeon-matrix>
      <div class="dg-batch-bar">
        <template v-if="displayFlag === 0">
          <button
            type="button"
            class="dg-btn maou-sheen-btn"
            data-dungeon-acc="200"
            :disabled="!inputEnabled"
            title="同时勾选或取消勾选 1~9 层全部陷阱位点"
            @click="trigger(200)"
          >
            <span class="acc">[200]</span>全部陷阱
          </button>
          <button
            type="button"
            class="dg-btn maou-sheen-btn"
            data-dungeon-acc="201"
            :disabled="!inputEnabled"
            title="批量勾选或取消勾选陷阱 A 列"
            @click="trigger(201)"
          >
            <span class="acc">[201]</span>陷阱 A
          </button>
          <button
            type="button"
            class="dg-btn maou-sheen-btn"
            data-dungeon-acc="202"
            :disabled="!inputEnabled"
            title="批量勾选或取消勾选陷阱 B 列"
            @click="trigger(202)"
          >
            <span class="acc">[202]</span>陷阱 B
          </button>
          <button
            type="button"
            class="dg-btn maou-sheen-btn"
            data-dungeon-acc="203"
            :disabled="!inputEnabled"
            title="批量勾选或取消勾选陷阱 C 列"
            @click="trigger(203)"
          >
            <span class="acc">[203]</span>陷阱 C
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            class="dg-btn maou-sheen-btn"
            data-dungeon-acc="200"
            :disabled="!inputEnabled"
            title="批量勾选或取消勾选 1~9 全部阶层"
            @click="trigger(200)"
          >
            <span class="acc">[200]</span>全部阶层
          </button>
          <button
            v-if="displayFlag === 1"
            type="button"
            class="dg-btn is-accent maou-sheen-btn"
            data-dungeon-acc="210"
            :disabled="!inputEnabled"
            :title="`对已勾选且未满级的楼层执行设施扩建，每层消耗 ${dungeon.expandCost || 2000} G，最高 ${dungeon.expandMax || 3} 级`"
            @click="trigger(210)"
          >
            <span class="acc">[210]</span>扩建所选设施
            <span class="dg-sub-pill">
              {{ dungeon.expandCost || 2000 }}G/层 / 上限 {{ dungeon.expandMax || 3 }} 级
            </span>
          </button>
        </template>
      </div>

      <div class="dg-floor-grid">
        <div
          v-for="fl in floors"
          :key="`floor-${fl.floor}`"
          class="dg-floor-card"
          :class="{ 'is-selected': Boolean(fl.selected) }"
        >
          <button
            type="button"
            class="dg-floor-head"
            :data-dungeon-acc="fl.floorAcc"
            :disabled="!inputEnabled"
            :title="fl.tooltip || `${fl.floor}层`"
            @click="trigger(fl.floorAcc)"
          >
            <span class="dg-floor-num">
              <span class="acc">[{{ fl.floorAcc }}]</span>第 {{ fl.floor }} 层
            </span>
            <span v-if="displayFlag === 1 && fl.expandLv > 0" class="dg-lv-pill">
              扩建 Lv.{{ fl.expandLv }}
            </span>
          </button>

          <div v-if="displayFlag === 0" class="dg-trap-slots">
            <button
              v-for="slot in fl.slots || []"
              :key="`slot-${slot.acc}`"
              type="button"
              class="dg-trap-slot"
              :class="{
                'is-selected': Boolean(slot.selected),
                'is-installed': Boolean(slot.installed) && !slot.selected,
              }"
              :data-dungeon-acc="slot.acc"
              :disabled="!inputEnabled"
              :title="slot.tooltip || slot.label"
              @click="trigger(slot.acc)"
            >
              <span class="dg-slot-letter">{{ slot.letter }}</span>
              <span class="dg-slot-name">{{ slot.name || '无' }}</span>
            </button>
          </div>

          <button
            v-else
            type="button"
            class="dg-single-slot"
            :class="{
              'is-selected': Boolean(fl.selected),
              'is-installed': Boolean(fl.installed) && !fl.selected,
            }"
            :data-dungeon-acc="fl.floorAcc"
            :disabled="!inputEnabled"
            :title="fl.slotTooltip || fl.slotText"
            @click="trigger(fl.floorAcc)"
          >
            <img
              v-if="displayFlag === 1 && fl.facId && getFacilityIcon(fl.facId)"
              :src="getFacilityIcon(fl.facId)"
              alt=""
              class="dg-fac-icon"
            />
            <span class="dg-single-text">{{ fl.slotText }}</span>
          </button>
        </div>
      </div>
    </section>

    <section v-if="!confirmDialog" class="dg-palette-section" data-dungeon-palette>
      <div class="dg-section-head">
        <h3 class="dg-section-title">
          ▌{{
            displayFlag === 0
              ? '可用陷阱阵图'
              : displayFlag === 1
                ? '可修建地下城设施'
                : '可装备魔导戒指'
          }}
        </h3>
        <span class="dg-section-meta">
          {{
            dungeon.noneSelected
              ? '请先在上方勾选目标阶层或陷阱位点'
              : displayFlag === 0
                ? '布设仅登记阵图不预扣库存，触发时消耗 1 件'
                : displayFlag === 1
                  ? `新建费用 ${dungeon.buildCost || 10000} G/层，通路免费`
                  : '点击魔导戒指写入已勾选楼层'
          }}
        </span>
      </div>
      <div class="dg-palette-grid">
        <button
          v-for="item in palette"
          :key="`pal-${item.acc}`"
          type="button"
          class="dg-pal-card maou-sheen-btn"
          :class="{
            'is-dim': Boolean(dungeon.noneSelected),
            'is-clear-opt': item.acc === 0,
          }"
          :data-dungeon-acc="item.acc"
          :disabled="!inputEnabled"
          :title="item.tooltip || item.label"
          @click="trigger(item.acc)"
        >
          <img
            v-if="displayFlag === 1 && item.acc >= 500 && getFacilityIcon(item.acc)"
            :src="getFacilityIcon(item.acc)"
            alt=""
            class="dg-fac-icon"
          />
          <span class="dg-pal-label">
            <span class="acc">[{{ item.acc }}]</span>{{ item.label }}
          </span>
          <span v-if="item.count !== undefined" class="dg-qty-pill">
            x{{ item.count }}
          </span>
        </button>
      </div>
    </section>

    <footer class="dg-footer">
      <div class="dg-sub-row">
        <button
          v-for="sub in subordinateActions"
          :key="`sub-${sub.acc}`"
          type="button"
          class="dg-btn maou-sheen-btn"
          :data-dungeon-acc="sub.acc"
          :disabled="!inputEnabled"
          :title="sub.tooltip || sub.label"
          @click="trigger(sub.acc)"
        >
          <span class="acc">[{{ sub.acc }}]</span>{{ sub.label }}
        </button>
      </div>
      <div class="dg-ops-row">
        <button
          type="button"
          class="dg-btn maou-sheen-btn"
          data-dungeon-acc="100"
          :disabled="!inputEnabled"
          title="切换迷宫魔物迎击开关：开启时魔物主动拦截勇者，关闭时仅让迎击奴隶练兵"
          @click="trigger(100)"
        >
          <span class="acc">[100]</span>怪物迎击：{{
            dungeon.monsterInterceptEnabled ? '开启' : '关闭'
          }}
        </button>
        <button
          type="button"
          class="dg-btn maou-sheen-btn"
          data-dungeon-acc="903"
          :disabled="!inputEnabled"
          :title="dungeon.doctrineTooltip || '切换迎击防线教条'"
          @click="trigger(903)"
        >
          <span class="acc">[903]</span>防线教条：{{
            dungeon.doctrineLabel || '默认'
          }}
        </button>
        <button
          type="button"
          class="dg-btn is-accent maou-sheen-btn"
          data-dungeon-acc="904"
          :disabled="!inputEnabled"
          title="打开魔城领地炼金工坊与魔导采集园，不占时段"
          @click="trigger(904)"
        >
          <span class="acc">[904]</span>魔城炼金工坊与采集园
        </button>
      </div>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.dungeon-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px 24px;
  color: #efe5d4;
}

.dg-top-bar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid rgba(212, 168, 83, 0.36);
  border-radius: 10px;
  background: linear-gradient(
    135deg,
    rgba(24, 20, 32, 0.94),
    rgba(14, 13, 20, 0.96)
  );
}

.dg-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.dg-badge-crown {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  color: #1c130a;
  background: linear-gradient(135deg, #f3d285, #c89236);
}

.dg-gold-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 13px;
  color: #ffd787;
  border: 1px solid rgba(243, 210, 133, 0.4);
  background: rgba(255, 215, 135, 0.08);
}

.dg-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dg-tab-btn {
  padding: 6px 12px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  border-radius: 7px;
  background: rgba(28, 22, 36, 0.86);
  color: #d7cab4;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &.is-active {
    border-color: #e6ba62;
    background: linear-gradient(
      135deg,
      rgba(166, 118, 42, 0.38),
      rgba(72, 48, 24, 0.72)
    );
    color: #ffe8b0;
  }

  &:disabled:not(.is-active) {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.dg-notice {
  padding: 9px 14px;
  border: 1px solid rgba(136, 232, 168, 0.42);
  border-radius: 8px;
  background: rgba(28, 56, 38, 0.72);
  color: #b8f7cb;
  font-size: 13px;
  font-weight: 600;
}

.dg-confirm-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  border: 1px solid rgba(245, 198, 96, 0.6);
  border-radius: 10px;
  background: rgba(58, 40, 18, 0.85);
}

.dg-confirm-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dg-confirm-title {
  margin: 0;
  font-size: 15px;
  color: #ffe7ad;
}

.dg-confirm-cost {
  font-size: 14px;
  font-weight: 700;
  color: #ffd06b;
}

.dg-confirm-desc {
  margin: 0;
  font-size: 13px;
  color: #e6d7bd;
}

.dg-confirm-actions {
  display: flex;
  gap: 10px;
}

.dg-matrix-section,
.dg-palette-section,
.dg-footer {
  padding: 13px 15px;
  border: 1px solid rgba(212, 168, 83, 0.24);
  border-radius: 10px;
  background: rgba(18, 15, 24, 0.84);
}

.dg-batch-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.dg-floor-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 960px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.dg-floor-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(26, 22, 34, 0.88);

  &.is-selected {
    border-color: rgba(246, 206, 102, 0.78);
    box-shadow: 0 0 10px rgba(246, 206, 102, 0.16);
  }
}

.dg-floor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  color: #f4e6cf;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: rgba(243, 210, 133, 0.55);
  }
}

.dg-lv-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  color: #ffd787;
  background: rgba(186, 134, 42, 0.28);
}

.dg-trap-slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.dg-trap-slot {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 5px 6px;
  border: 1px solid rgba(114, 152, 226, 0.35);
  border-radius: 6px;
  background: rgba(24, 32, 52, 0.65);
  color: #b7cef7;
  font-size: 11px;
  text-align: left;
  cursor: pointer;

  &.is-installed {
    border-color: rgba(98, 214, 140, 0.5);
    background: rgba(22, 48, 34, 0.76);
    color: #a9f0c2;
  }

  &.is-selected {
    border-color: #ffd36b;
    background: rgba(124, 92, 24, 0.62);
    color: #fff0c2;
  }
}

.dg-slot-letter {
  font-weight: 700;
  font-size: 10px;
  opacity: 0.8;
}

.dg-slot-name {
  font-weight: 600;
  line-height: 1.25;
  word-break: break-all;
}

.dg-single-slot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(114, 152, 226, 0.35);
  border-radius: 6px;
  background: rgba(24, 32, 52, 0.65);
  color: #bfd4fa;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  &.is-installed {
    border-color: rgba(98, 214, 140, 0.5);
    background: rgba(22, 48, 34, 0.76);
    color: #b3f5ca;
  }

  &.is-selected {
    border-color: #ffd36b;
    background: rgba(124, 92, 24, 0.62);
    color: #fff2c8;
  }
}

.dg-fac-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
  flex-shrink: 0;
}

.dg-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.dg-section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #f4d28b;
}

.dg-section-meta {
  font-size: 12px;
  color: #a99db4;
}

.dg-palette-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 8px;
}

.dg-pal-card {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid rgba(212, 168, 83, 0.32);
  border-radius: 7px;
  background: rgba(32, 25, 40, 0.9);
  color: #f1e6d2;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #f3d285;
  }

  &.is-dim {
    opacity: 0.66;
  }

  &.is-clear-opt {
    border-color: rgba(214, 128, 128, 0.4);
    color: #f4c6c6;
  }
}

.dg-pal-label {
  flex: 1;
}

.dg-qty-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  color: #b4f5c7;
  background: rgba(42, 114, 68, 0.35);
}

.dg-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dg-sub-row,
.dg-ops-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dg-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  border: 1px solid rgba(212, 168, 83, 0.35);
  border-radius: 7px;
  background: rgba(34, 27, 42, 0.9);
  color: #f1e4cd;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #f3d285;
  }

  &.is-accent {
    border-color: rgba(243, 210, 133, 0.62);
    background: linear-gradient(
      135deg,
      rgba(168, 120, 44, 0.4),
      rgba(84, 54, 22, 0.72)
    );
    color: #ffe9b5;
  }

  &.is-exit {
    border-color: rgba(214, 108, 108, 0.45);
    color: #ffd3d3;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.dg-sub-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(0, 0, 0, 0.35);
  color: #ffd787;
}

.acc {
  margin-right: 3px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #d8b26a;
}

.dg-top-bar.has-banner {
  position: relative;
  overflow: hidden;
  min-height: 78px;
}

.dg-banner-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.dg-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 45%;
  opacity: 0.56;
}

.dg-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(14, 11, 20, 0.88) 0%,
    rgba(16, 12, 22, 0.52) 55%,
    rgba(14, 11, 20, 0.84) 100%
  );
}

.dg-title-group,
.dg-top-bar > .dg-btn {
  position: relative;
  z-index: 1;
}
</style>
