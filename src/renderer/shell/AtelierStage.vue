<script setup>
import { computed, ref } from 'vue';

import {
  getArrayIcon,
  getGardenIcon,
  getHubIcon,
  getMaterialIcon,
  stripShellEmoji,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  atelier: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = ref('all');

const materials = computed(() => props.atelier?.materials || []);
const facilities = computed(() => props.atelier?.facilities || []);
const recipes = computed(() => props.atelier?.recipes || []);

const showRecipes = computed(
  () => activeTab.value === 'all' || activeTab.value === 'recipes',
);
const showFacilities = computed(
  () => activeTab.value === 'all' || activeTab.value === 'facilities',
);

function resolveRecipeIcon(r) {
  const id = Number(r?.id || 0);
  if (id > 0) return getArrayIcon(id);
  const acc = Number(r?.acc || 0);
  return getArrayIcon(acc > 20 ? acc - 20 : acc);
}

function resolveFacilityIcon(f) {
  if (f?.isCore) return getHubIcon(111);
  return getGardenIcon(f?.id || f?.name) || getHubIcon(111);
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-atelier-stage
    class="atelier-stage"
    aria-label="魔城领地炼金工坊与采集园"
    @click.stop
  >
    <header class="at-top-bar">
      <div class="at-tabs" role="tablist" aria-label="炼金工坊视图切换">
        <button
          type="button"
          class="at-tab-btn"
          :class="{ 'is-active': activeTab === 'all' }"
          data-atelier-tab="all"
          @click="activeTab = 'all'"
        >
          工坊总览
        </button>
        <button
          type="button"
          class="at-tab-btn"
          :class="{ 'is-active': activeTab === 'recipes' }"
          data-atelier-tab="recipes"
          @click="activeTab = 'recipes'"
        >
          自动炼金配方
        </button>
        <button
          type="button"
          class="at-tab-btn"
          :class="{ 'is-active': activeTab === 'facilities' }"
          data-atelier-tab="facilities"
          @click="activeTab = 'facilities'"
        >
          大釜与采集园
        </button>
      </div>

      <div class="at-meta-bar">
        <span class="at-free-pill">不消耗半日</span>
        <span class="at-gold-chip">金币：{{ atelier.gold || '0 G' }}</span>
        <span class="at-essence-chip">精粹：{{ atelier.essence || 0 }} 枚</span>
        <button
          type="button"
          class="at-action-btn is-exit"
          data-atelier-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <section class="at-kpi-grid" aria-label="工坊运转概况">
      <div class="at-kpi-card">
        <span class="at-kpi-label">炼金大釜</span>
        <span class="at-kpi-val is-cyan">
          Lv.{{ atelier.coreLv || 1 }} / {{ atelier.maxLv || 5 }}
        </span>
        <span class="at-kpi-sub">每日自动 {{ atelier.batchCount || 1 }} 炉</span>
      </div>
      <div class="at-kpi-card">
        <span class="at-kpi-label">炼金熟练</span>
        <span class="at-kpi-val">Rank.{{ atelier.masteryRank || 0 }}</span>
        <span class="at-kpi-sub">经验 {{ atelier.masteryExp || 0 }}</span>
      </div>
      <div class="at-kpi-card">
        <span class="at-kpi-label">昨日日结</span>
        <span class="at-kpi-val is-gold">+{{ atelier.lastGold || 0 }} G</span>
        <span class="at-kpi-sub">
          魔导工坊 {{ atelier.workshopCount || 0 }} 座 (+{{
            (atelier.workshopCount || 0) * 15
          }}%)
        </span>
      </div>
      <button
        type="button"
        class="at-kpi-card is-interactive maou-sheen-btn"
        data-atelier-acc="40"
        :disabled="!inputEnabled"
        :title="`点击更换驻扎主管：当前 ${atelier.supervisor?.name || '默认'}（产出 +${atelier.supervisor?.yieldPct || 0}%，大成功 +${atelier.supervisor?.greatPct || 0}%）`"
        @click="trigger(40)"
      >
        <span class="at-kpi-label">驻扎主管 <span class="acc">[40]</span></span>
        <span class="at-kpi-val is-cyan">{{ atelier.supervisor?.name || '默认' }}</span>
        <span class="at-kpi-sub">
          产出 +{{ atelier.supervisor?.yieldPct || 0 }}% / 大成功 +{{
            atelier.supervisor?.greatPct || 0
          }}%
        </span>
      </button>
      <button
        type="button"
        class="at-kpi-card is-interactive maou-sheen-btn"
        data-atelier-acc="45"
        :disabled="!inputEnabled"
        :title="`点击编排采集园苦力：${atelier.gardenWorkerNames || '暂未排班'}`"
        @click="trigger(45)"
      >
        <span class="at-kpi-label">采集苦力 <span class="acc">[45]</span></span>
        <span class="at-kpi-val is-emerald">
          {{ atelier.gardenWorkerCount || 0 }} / {{ atelier.maxGardenWorkers || 4 }} 人
        </span>
        <span class="at-kpi-sub">
          +{{ (atelier.gardenWorkerCount || 0) * 35 }}% /
          {{ atelier.gardenWorkerNames || '暂未排班' }}
        </span>
      </button>
    </section>

    <section class="at-materials-box" aria-label="炼金素材库存">
      <div class="at-sec-head">
        <span class="at-sec-title">▌炼金素材库存</span>
        <span class="at-sec-sub">六类催化灵材实时储备与基础回收价</span>
      </div>
      <div class="at-mat-grid">
        <div
          v-for="m in materials"
          :key="`mat-${m.idx}`"
          class="at-mat-tile"
          :class="{
            'is-plenty': m.count >= 4,
            'is-low': m.count > 0 && m.count < 4,
            'is-empty': m.count <= 0,
          }"
        >
          <span class="at-mat-name">
            <img
              v-if="getMaterialIcon(m.idx, m.name)"
              :src="getMaterialIcon(m.idx, m.name)"
              alt=""
              class="at-mat-icon"
            />
            <span>{{ stripShellEmoji(m.name) }}</span>
          </span>
          <div class="at-mat-bottom">
            <span class="at-mat-count">{{ m.count }} 个</span>
            <span class="at-mat-price">{{ m.sellPrice }}G</span>
          </div>
        </div>
      </div>
    </section>

    <section v-if="showRecipes" class="at-section" data-atelier-recipes>
      <div class="at-sec-head">
        <h3 class="at-sec-title">
          ▌自动炼金配方（每日自动运转 {{ atelier.batchCount || 1 }} 炉）
        </h3>
        <span class="at-sec-sub">点击卡片即可切换主炼金阵，换日自动批量产出</span>
      </div>
      <div class="at-recipe-grid">
        <button
          v-for="r in recipes"
          :key="`recipe-${r.acc}`"
          type="button"
          class="at-recipe-card maou-sheen-btn"
          :class="{
            'is-active': r.active,
            'is-locked': r.locked,
            'is-ready': !r.active && !r.locked && r.affordAll,
          }"
          :data-atelier-acc="r.acc"
          :disabled="!inputEnabled || r.locked"
          :title="stripShellEmoji(r.tooltip || r.name)"
          @click="trigger(r.acc, r.locked)"
        >
          <div class="at-card-top">
            <span class="at-card-name">
              <img
                v-if="resolveRecipeIcon(r)"
                :src="resolveRecipeIcon(r)"
                alt=""
                class="at-card-icon"
              />
              <span class="acc">[{{ r.acc }}]</span> {{ stripShellEmoji(r.name) }}
            </span>
            <span
              class="at-status-pill"
              :class="{
                'is-active': r.active,
                'is-locked': r.locked,
                'is-ready': !r.active && !r.locked && r.affordAll,
                'is-partial': !r.active && !r.locked && !r.affordAll && r.affordOne,
              }"
            >
              {{ r.statusLabel }}
            </span>
          </div>
          <div class="at-recipe-cost">
            <span>每炉：{{ r.costPerBatch }}</span>
          </div>
          <p class="at-recipe-desc">{{ stripShellEmoji(r.desc) }}</p>
        </button>
      </div>
    </section>

    <section v-if="showFacilities" class="at-section" data-atelier-facilities>
      <div class="at-sec-head">
        <h3 class="at-sec-title">▌大釜与四大领地采集园扩建</h3>
        <span class="at-sec-sub">升级当场赠送匹配多炉运转的采集素材包</span>
      </div>
      <div class="at-facility-grid">
        <div
          v-for="f in facilities"
          :key="`fac-${f.acc}`"
          class="at-fac-card"
          :class="{ 'is-max': f.isMax, 'is-core': f.isCore }"
        >
          <div class="at-fac-head">
            <span class="at-fac-name">
              <img
                v-if="resolveFacilityIcon(f)"
                :src="resolveFacilityIcon(f)"
                alt=""
                class="at-fac-icon"
              />
              <span>{{ stripShellEmoji(f.name) }}</span>
            </span>
            <span class="at-fac-lv">Lv.{{ f.lv }} / {{ f.maxLv }}</span>
          </div>
          <div class="at-level-pips" aria-hidden="true">
            <span
              v-for="pip in f.maxLv"
              :key="`pip-${f.acc}-${pip}`"
              class="at-pip"
              :class="{ 'is-filled': pip <= f.lv }"
            />
          </div>
          <p class="at-fac-desc">{{ stripShellEmoji(f.desc) }}</p>
          <div class="at-fac-foot">
            <span class="at-fac-yield">{{ f.yieldNote }}</span>
            <button
              v-if="!f.isMax"
              type="button"
              class="at-upg-btn maou-sheen-btn"
              :class="{ 'is-short': !f.affordable }"
              :data-atelier-acc="f.acc"
              :disabled="!inputEnabled"
              :title="stripShellEmoji(f.tooltip || f.name)"
              @click="trigger(f.acc)"
            >
              <span class="acc">[{{ f.acc }}]</span>
              {{ f.actionWord }} {{ f.costText }}
            </button>
            <span v-else class="at-max-badge">已满级</span>
          </div>
        </div>
      </div>
    </section>

    <footer class="at-dock">
      <button
        type="button"
        class="at-action-btn maou-sheen-btn"
        data-atelier-acc="50"
        :disabled="!inputEnabled"
        title="将各炼金素材超出保留安全线的库存一键通过商会折算为金币，溢价 +20%"
        @click="trigger(50)"
      >
        <span class="acc">[50]</span>冗余素材折现
      </button>
      <button
        type="button"
        class="at-action-btn is-arcane maou-sheen-btn"
        data-atelier-acc="60"
        :disabled="!inputEnabled"
        title="每批消耗 50 份溢出素材 + 50,000 G，凝练淫魔精粹×3 与全套能力种子/手册"
        @click="trigger(60)"
      >
        <span class="acc">[60]</span>万象大釜 / 灵材百炼
      </button>
      <button
        type="button"
        class="at-action-btn maou-sheen-btn"
        data-atelier-acc="500"
        :disabled="!inputEnabled"
        title="打开魔城综合宝库：花费淫魔精粹、服用种子与总览军械库"
        @click="trigger(500)"
      >
        <span class="acc">[500]</span>综合宝库
      </button>
      <button
        type="button"
        class="at-action-btn is-exit"
        :disabled="!inputEnabled"
        @click="trigger(999)"
      >
        <span class="acc">[999]</span>返回上一页
      </button>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.atelier-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding-right: 4px;
}

.at-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 6px;
  background: rgba(18, 14, 24, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
}

.at-tabs,
.at-meta-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.at-tab-btn {
  padding: 4px 11px;
  border-radius: 4px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #d8cec6;
  cursor: pointer;
  transition: all 0.12s;

  &.is-active {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
  }

  &:hover:not(.is-active) {
    border-color: rgba(207, 168, 107, 0.65);
    color: #f6ead6;
  }
}

.at-free-pill {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(78, 201, 139, 0.14);
  border: 1px solid rgba(78, 201, 139, 0.36);
  color: #a5f2c8;
}

.at-gold-chip {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 3px;
  background: rgba(240, 190, 103, 0.16);
  border: 1px solid rgba(240, 190, 103, 0.45);
  color: #ffe399;
}

.at-essence-chip {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 3px;
  background: rgba(196, 128, 255, 0.16);
  border: 1px solid rgba(196, 128, 255, 0.44);
  color: #e6c2ff;
}

.at-kpi-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.at-kpi-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 10px;
  border-radius: 5px;
  text-align: left;
  font-family: inherit;
  background: rgba(20, 16, 28, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.11);
  color: #ece5df;

  &.is-interactive {
    cursor: pointer;
    border-color: rgba(126, 200, 255, 0.3);
    transition: all 0.12s;

    &:hover:not(:disabled) {
      border-color: #cfa86b;
      background: rgba(34, 27, 46, 0.96);
    }

    &:disabled {
      opacity: 0.46;
      cursor: not-allowed;
    }
  }
}

.at-kpi-label {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.at-kpi-val {
  font-family: Consolas, 'Noto Serif SC', monospace;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.is-cyan {
    color: #9bd6ff;
  }

  &.is-gold {
    color: #ffe299;
  }

  &.is-emerald {
    color: #9be8be;
  }
}

.at-kpi-sub {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9d938c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.at-materials-box {
  padding: 9px 12px;
  border-radius: 6px;
  background: rgba(17, 14, 24, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.11);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.at-sec-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.at-sec-title {
  margin: 0;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.at-sec-sub {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.at-mat-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 7px;
}

.at-mat-tile {
  padding: 6px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-left: 3px solid #6da9e8;
  display: flex;
  flex-direction: column;
  gap: 3px;

  &.is-plenty {
    border-left-color: #4ec98b;
  }

  &.is-low {
    border-left-color: #f0b05c;
  }

  &.is-empty {
    border-left-color: #e25c6c;
    opacity: 0.78;
  }
}

.at-mat-name {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #b7dcff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.at-mat-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
}

.at-mat-count {
  font-family: Consolas, monospace;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f2ebe4;
}

.at-mat-price {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #a69c95;
}

.at-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.at-recipe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.at-recipe-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 6px;
  text-align: left;
  font-family: inherit;
  background: rgba(23, 19, 31, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.24);
  border-left: 3px solid #8a7f96;
  color: #ece5df;
  cursor: pointer;
  transition: all 0.13s;

  &.is-active {
    border-color: rgba(78, 201, 139, 0.65);
    border-left-color: #5ee6a0;
    background: rgba(20, 34, 30, 0.88);
  }

  &.is-ready {
    border-left-color: #6da9e8;
  }

  &.is-locked {
    opacity: 0.56;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(36, 29, 48, 0.96);
    transform: translateY(-1px);
  }
}

.at-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.at-card-name {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.at-status-pill {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  color: #cfc5be;
  flex: none;

  &.is-active {
    background: rgba(78, 201, 139, 0.22);
    border: 1px solid rgba(78, 201, 139, 0.5);
    color: #9df5c6;
  }

  &.is-ready {
    background: rgba(109, 169, 232, 0.2);
    color: #b4dcff;
  }

  &.is-partial {
    background: rgba(240, 176, 92, 0.2);
    color: #ffd79e;
  }

  &.is-locked {
    background: rgba(180, 180, 180, 0.14);
    color: #a6a09c;
  }
}

.at-recipe-cost {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffd79e;
  background: rgba(0, 0, 0, 0.26);
  padding: 3px 7px;
  border-radius: 3px;
}

.at-recipe-desc {
  margin: 0;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #bab0a8;
  line-height: 1.45;
}

.at-facility-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.at-fac-card {
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(22, 18, 30, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.24);
  display: flex;
  flex-direction: column;
  gap: 6px;

  &.is-core {
    border-color: rgba(240, 190, 103, 0.48);
    background: rgba(31, 23, 38, 0.92);
  }

  &.is-max {
    border-color: rgba(78, 201, 139, 0.42);
  }
}

.at-fac-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.at-fac-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.at-fac-lv {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.at-level-pips {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
}

.at-pip {
  height: 5px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.12);

  &.is-filled {
    background: linear-gradient(90deg, #cfa86b, #f5d896);
  }
}

.at-fac-desc {
  margin: 0;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b7ada6;
  line-height: 1.45;
  flex: 1;
}

.at-fac-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-top: 4px;
  border-top: 1px dashed rgba(255, 255, 255, 0.08);
}

.at-fac-yield {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9be8be;
}

.at-upg-btn {
  padding: 4px 9px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(109, 169, 232, 0.18);
  border: 1px solid rgba(109, 169, 232, 0.48);
  color: #d8eeff;
  cursor: pointer;

  &.is-short {
    background: rgba(240, 176, 92, 0.12);
    border-color: rgba(240, 176, 92, 0.4);
    color: #ffd399;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.24);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.at-max-badge {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #9be8be;
}

.at-dock {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 6px;
  background: rgba(17, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.26);
}

.at-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #eee5de;
  cursor: pointer;
  transition: all 0.12s;

  &.is-arcane {
    border-color: rgba(214, 136, 255, 0.48);
    background: rgba(46, 24, 58, 0.86);
    color: #f0c8ff;
  }

  &.is-exit {
    margin-left: auto;
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.2);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, monospace;
  color: #cfa86b;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

@media (max-width: 1080px) {
  .at-kpi-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .at-mat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .at-recipe-grid,
  .at-facility-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .at-kpi-grid,
  .at-recipe-grid,
  .at-facility-grid {
    grid-template-columns: 1fr;
  }
}

.at-mat-name,
.at-card-name,
.at-fac-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.at-mat-icon {
  width: 18px;
  height: 18px;
  object-fit: contain;
  flex-shrink: 0;
}

.at-card-icon,
.at-fac-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  flex-shrink: 0;
}
</style>
