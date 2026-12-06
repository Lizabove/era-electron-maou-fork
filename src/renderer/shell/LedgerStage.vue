<script setup>
import { computed } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  ledger: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = computed(() => props.ledger?.activeTab || 'daily');
const kpi = computed(() => props.ledger?.kpi7d || {
  income: 0,
  expense: 0,
  net: 0,
  avgNet: 0,
  daysCovered: 1,
});
const dailyGroups = computed(() => props.ledger?.dailyGroups || []);
const weekBars = computed(() => props.ledger?.weekBars || []);
const incomes = computed(() => props.ledger?.categoryStats?.incomes || []);
const expenses = computed(() => props.ledger?.categoryStats?.expenses || []);
const tabs = computed(() => props.ledger?.tabs || [
  { id: 'daily', acc: 1, label: '每日流水明细' },
  { id: 'week', acc: 2, label: '近7日收支对比' },
  { id: 'category', acc: 3, label: '分类占比排行' },
]);

function fmtGold(v, signed = false) {
  const n = Math.round(Number(v) || 0);
  const abs = Math.abs(n).toLocaleString('en-US');
  if (!signed) return `${abs} G`;
  if (n > 0) return `+${abs} G`;
  if (n < 0) return `-${abs} G`;
  return '0 G';
}

function trigger(acc) {
  if (!props.inputEnabled) return;
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-ledger-stage
    class="ledger-stage"
    aria-label="露露姆的账本"
    @click.stop
  >
    <header class="lg-top-bar">
      <div class="lg-title-group">
        <span class="lg-badge-crown">露露姆的账本</span>
        <span class="lg-chip is-gold">当前金库：{{ ledger.goldText || '0 G' }}</span>
        <span class="lg-chip">
          第 {{ ledger.day || 0 }} 日 {{ ledger.periodLabel || '上午' }}
        </span>
      </div>
      <button
        type="button"
        class="lg-btn is-exit"
        data-ledger-acc="999"
        :disabled="!inputEnabled"
        @click="trigger(999)"
      >
        <span class="acc">[999]</span>返回据点
      </button>
    </header>

    <div v-if="ledger.lulumComment" class="lg-lulum-bar">
      <span class="lg-lulum-tag">总管财报</span>
      <span class="lg-lulum-text">{{ ledger.lulumComment }}</span>
    </div>

    <div class="lg-kpi-row">
      <div class="lg-kpi-card is-inc">
        <span class="lg-kpi-label">近 {{ kpi.daysCovered }} 日总收入</span>
        <strong class="lg-kpi-val">+{{ fmtGold(kpi.income) }}</strong>
      </div>
      <div class="lg-kpi-card is-exp">
        <span class="lg-kpi-label">近 {{ kpi.daysCovered }} 日总支出</span>
        <strong class="lg-kpi-val">-{{ fmtGold(kpi.expense) }}</strong>
      </div>
      <div
        class="lg-kpi-card"
        :class="kpi.net >= 0 ? 'is-net-pos' : 'is-net-neg'"
      >
        <span class="lg-kpi-label">近 {{ kpi.daysCovered }} 日净盈亏</span>
        <strong class="lg-kpi-val">{{ fmtGold(kpi.net, true) }}</strong>
      </div>
      <div class="lg-kpi-card">
        <span class="lg-kpi-label">日均净利</span>
        <strong class="lg-kpi-val">{{ fmtGold(kpi.avgNet, true) }}</strong>
      </div>
    </div>

    <div class="lg-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="lg-tab-btn maou-sheen-btn"
        :class="{ 'is-active': activeTab === tab.id }"
        :data-ledger-acc="tab.acc"
        :disabled="!inputEnabled"
        @click="trigger(tab.acc)"
      >
        <span class="acc">[{{ tab.acc }}]</span>{{ tab.label }}
      </button>
    </div>

    <div v-if="activeTab === 'daily'" class="lg-panel">
      <div v-if="dailyGroups.length === 0" class="lg-empty">
        暂无收支流水记录。完成任意收入或花销后，露露姆会自动为您登记。
      </div>
      <div
        v-for="group in dailyGroups"
        :key="`dg-${group.day}-${group.period}`"
        class="lg-day-card"
      >
        <div class="lg-day-head">
          <span class="lg-day-title">
            第 {{ group.day }} 日 {{ group.periodLabel }}
          </span>
          <div class="lg-day-summary">
            <span class="is-inc">收 +{{ fmtGold(group.income) }}</span>
            <span class="is-exp">支 -{{ fmtGold(group.expense) }}</span>
            <span :class="group.net >= 0 ? 'is-inc' : 'is-exp'">
              净 {{ fmtGold(group.net, true) }}
            </span>
          </div>
        </div>
        <div class="lg-item-list">
          <div
            v-for="(item, idx) in group.items"
            :key="`it-${group.day}-${group.period}-${idx}`"
            class="lg-item-row"
          >
            <div class="lg-item-left">
              <span class="lg-cat-pill" :class="`tone-${item.tone || 'neutral'}`">
                {{ item.catLabel }}
              </span>
              <span class="lg-item-note">
                {{ item.note }}
                <em v-if="item.count > 1" class="lg-item-count">×{{ item.count }}</em>
              </span>
            </div>
            <span
              class="lg-item-amount"
              :class="item.delta >= 0 ? 'is-inc' : 'is-exp'"
            >
              {{ item.deltaText }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'week'" class="lg-panel">
      <div class="lg-week-list">
        <div v-for="row in weekBars" :key="`wk-${row.day}`" class="lg-week-row">
          <div class="lg-week-head">
            <span class="lg-week-day">{{ row.label }}</span>
            <span
              class="lg-week-net"
              :class="row.net >= 0 ? 'is-inc' : 'is-exp'"
            >
              净变 {{ fmtGold(row.net, true) }}
            </span>
          </div>
          <div class="lg-bar-track-row">
            <span class="lg-bar-lbl is-inc">收入</span>
            <div class="lg-bar-track">
              <div
                class="lg-bar-fill is-inc"
                :style="{ width: `${row.incomePct}%` }"
              />
            </div>
            <span class="lg-bar-num is-inc">+{{ fmtGold(row.income) }}</span>
          </div>
          <div class="lg-bar-track-row">
            <span class="lg-bar-lbl is-exp">支出</span>
            <div class="lg-bar-track">
              <div
                class="lg-bar-fill is-exp"
                :style="{ width: `${row.expensePct}%` }"
              />
            </div>
            <span class="lg-bar-num is-exp">-{{ fmtGold(row.expense) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="lg-panel lg-cat-grid">
      <div class="lg-cat-col">
        <h3 class="lg-col-title is-inc">近 7 日收入来源排行</h3>
        <div v-if="incomes.length === 0" class="lg-empty">暂无收入记录</div>
        <div
          v-for="row in incomes"
          :key="`inc-${row.cat}`"
          class="lg-cat-row"
        >
          <div class="lg-cat-row-head">
            <span>{{ row.label }}</span>
            <span class="is-inc">
              +{{ fmtGold(row.amount) }} ({{ row.pct }}%)
            </span>
          </div>
          <div class="lg-bar-track">
            <div
              class="lg-bar-fill is-inc"
              :style="{ width: `${row.pct}%` }"
            />
          </div>
        </div>
      </div>

      <div class="lg-cat-col">
        <h3 class="lg-col-title is-exp">近 7 日支出科目排行</h3>
        <div v-if="expenses.length === 0" class="lg-empty">暂无支出记录</div>
        <div
          v-for="row in expenses"
          :key="`exp-${row.cat}`"
          class="lg-cat-row"
        >
          <div class="lg-cat-row-head">
            <span>{{ row.label }}</span>
            <span class="is-exp">
              -{{ fmtGold(row.amount) }} ({{ row.pct }}%)
            </span>
          </div>
          <div class="lg-bar-track">
            <div
              class="lg-bar-fill is-exp"
              :style="{ width: `${row.pct}%` }"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.ledger-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 18px 22px;
  color: #efe5d4;
}

.lg-top-bar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 15px;
  border: 1px solid rgba(212, 168, 83, 0.36);
  border-radius: 10px;
  background: linear-gradient(
    135deg,
    rgba(30, 20, 32, 0.94),
    rgba(16, 12, 22, 0.96)
  );
}

.lg-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.lg-badge-crown {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #1c130a;
  background: linear-gradient(135deg, #f3d285, #c89236);
}

.lg-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #e6dac6;

  &.is-gold {
    color: #ffd787;
    border-color: rgba(243, 210, 133, 0.4);
  }
}

.lg-btn {
  padding: 5px 12px;
  border-radius: 6px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  border: 1px solid rgba(212, 168, 83, 0.4);
  background: rgba(26, 20, 34, 0.9);
  color: #f4ebd8;

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.85);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #f3d285;
    background: rgba(207, 168, 107, 0.22);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, monospace;
  color: #cfa86b;
  margin-right: 4px;
}

.lg-lulum-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  background: rgba(24, 18, 32, 0.84);
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.5;
}

.lg-lulum-tag {
  flex: none;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f3d285;
  background: rgba(212, 168, 83, 0.16);
  border: 1px solid rgba(212, 168, 83, 0.36);
}

.lg-lulum-text {
  color: #e6dac6;
}

.lg-kpi-row {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.lg-kpi-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 13px;
  border-radius: 8px;
  background: rgba(20, 16, 28, 0.9);
  border: 1px solid rgba(212, 168, 83, 0.24);

  &.is-inc .lg-kpi-val,
  &.is-net-pos .lg-kpi-val {
    color: #8ce99a;
  }

  &.is-exp .lg-kpi-val,
  &.is-net-neg .lg-kpi-val {
    color: #ff9a9e;
  }
}

.lg-kpi-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a89d96;
}

.lg-kpi-val {
  font-size: calc(16px * var(--era-ui-scale, 1));
  font-variant-numeric: tabular-nums;
  color: #f3d285;
}

.lg-tabs {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.lg-tab-btn {
  flex: none;
  padding: 7px 14px;
  border-radius: 7px;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  background: rgba(22, 18, 30, 0.88);
  border: 1px solid rgba(212, 168, 83, 0.28);
  color: #d9cbb6;

  &.is-active {
    background: rgba(212, 168, 83, 0.22);
    border-color: #f3d285;
    color: #fff6e0;
    font-weight: 700;
  }

  &:hover:not(:disabled) {
    border-color: #f3d285;
  }
}

.lg-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lg-empty {
  padding: 20px;
  text-align: center;
  border-radius: 8px;
  border: 1px dashed rgba(255, 255, 255, 0.16);
  background: rgba(18, 15, 24, 0.6);
  color: #9e938d;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.lg-day-card,
.lg-week-row,
.lg-cat-col {
  padding: 11px 14px;
  border-radius: 8px;
  background: rgba(19, 15, 26, 0.9);
  border: 1px solid rgba(212, 168, 83, 0.22);
}

.lg-day-head,
.lg-week-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 7px;
  margin-bottom: 7px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.lg-day-title,
.lg-week-day {
  font-weight: 700;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  color: #f3d285;
}

.lg-day-summary {
  display: flex;
  gap: 12px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-variant-numeric: tabular-nums;
}

.lg-item-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lg-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
}

.lg-item-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.lg-cat-pill {
  flex: none;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #dfd4c7;

  &.tone-gold {
    border-color: rgba(243, 210, 133, 0.45);
    color: #ffd787;
  }

  &.tone-emerald {
    border-color: rgba(140, 233, 154, 0.45);
    color: #8ce99a;
  }

  &.tone-crimson {
    border-color: rgba(255, 154, 158, 0.45);
    color: #ff9a9e;
  }

  &.tone-arcane {
    border-color: rgba(146, 174, 248, 0.45);
    color: #b7ccff;
  }
}

.lg-item-note {
  color: #d9cbb6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lg-item-count {
  font-style: normal;
  color: #a89d96;
  margin-left: 4px;
}

.lg-item-amount,
.lg-week-net {
  flex: none;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.is-inc {
  color: #8ce99a;
}

.is-exp {
  color: #ff9a9e;
}

.lg-week-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.lg-bar-track-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 110px;
  align-items: center;
  gap: 8px;
  margin-top: 5px;
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.lg-bar-track {
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.lg-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;

  &.is-inc {
    background: linear-gradient(90deg, #43b581, #8ce99a);
  }

  &.is-exp {
    background: linear-gradient(90deg, #c94a58, #ff9a9e);
  }
}

.lg-bar-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.lg-cat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.lg-col-title {
  margin: 0 0 10px;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
}

.lg-cat-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 10px;
}

.lg-cat-row-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
}

@media (max-width: 960px) {
  .lg-kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .lg-cat-grid {
    grid-template-columns: 1fr;
  }
}
</style>
