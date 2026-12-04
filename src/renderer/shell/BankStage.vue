<script setup>
import { computed } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  bank: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const quick = computed(() => props.bank?.quick || {});
const ptjSummary = computed(() => props.bank?.ptjSummary || {});
const hasDebt = computed(() => Number(props.bank?.debt || 0) > 0);
const hasCash = computed(() => Number(props.bank?.cash || 0) > 0);
const hasDeposit = computed(() => Number(props.bank?.deposit || 0) > 0);
const hasAvailLoan = computed(() => Number(props.bank?.availLoan || 0) > 0);

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) return;
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-bank-stage
    class="bank-stage"
    aria-label="魔界银行资金总枢"
    @click.stop
  >
    <header class="bk-top-bar">
      <div class="bk-title-group">
        <span class="bk-title">▌魔界银行</span>
        <span class="bk-sub">活期日息 0.4%~0.8% · 借款利率 15%（30日还款期）</span>
      </div>

      <div class="bk-top-actions">
        <span class="bk-free-pill">不消耗半日</span>
        <button
          type="button"
          class="bk-action-btn is-link"
          data-bank-acc="990"
          :disabled="!inputEnabled"
          :title="`直达领地打工派遣（花名册 ${ptjSummary.rosterCount || 0} 人，当前可续派 ${ptjSummary.readyCount || 0} 人）`"
          @click="trigger(990)"
        >
          <span class="acc">[990]</span>领地打工
          <span v-if="(ptjSummary.readyCount || 0) > 0" class="bk-badge">
            可派 {{ ptjSummary.readyCount }}
          </span>
        </button>
        <button
          type="button"
          class="bk-action-btn is-exit"
          data-bank-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <div
      v-if="bank.lastNotice && bank.lastNotice.text"
      data-bank-notice
      class="bk-notice-bar"
      :class="`is-${bank.lastNotice.tone || 'info'}`"
    >
      <span class="bk-notice-tag">账务回执</span>
      <span class="bk-notice-text">{{ bank.lastNotice.text }}</span>
    </div>

    <section class="bk-kpi-grid" aria-label="魔界银行资产概览">
      <div class="bk-kpi-card">
        <span class="bk-kpi-label">所持现金</span>
        <span class="bk-kpi-val is-gold">{{ formatNum(bank.cash) }} G</span>
        <span class="bk-kpi-sub">随时可用于购物、建城与还款</span>
      </div>

      <div class="bk-kpi-card">
        <span class="bk-kpi-label">活期存款</span>
        <span class="bk-kpi-val is-emerald">
          {{ formatNum(bank.deposit) }} G
        </span>
        <span class="bk-kpi-sub">
          预计日息 +{{ formatNum(bank.dailyInterestMin) }} ~ +{{ formatNum(bank.dailyInterestMax) }} G
        </span>
      </div>

      <div class="bk-kpi-card" :class="{ 'is-alert': bank.deadlineWarning }">
        <span class="bk-kpi-label">当前欠款</span>
        <span
          class="bk-kpi-val"
          :class="hasDebt ? 'is-rose' : 'is-muted'"
        >
          {{ formatNum(bank.debt) }} G
        </span>
        <span class="bk-kpi-sub">
          {{ hasDebt ? `剩余期限 ${bank.deadline || 0} 天（逾期按 1.5 倍强征）` : '无欠款，信用良好' }}
        </span>
      </div>

      <div class="bk-kpi-card">
        <span class="bk-kpi-label">授信额度（威望 {{ bank.prestige || 0 }}）</span>
        <span class="bk-kpi-val is-cyan">
          可借 {{ formatNum(bank.availLoan) }} G
        </span>
        <span class="bk-kpi-sub">
          总额度上限 {{ formatNum(bank.maxLoan) }} G
        </span>
      </div>
    </section>

    <div class="bk-ops-grid">
      <section class="bk-panel" aria-label="活期存款">
        <div class="bk-panel-head">
          <span class="bk-panel-title">▌活期存款</span>
          <span class="bk-panel-sub">现金转入活期账户，按日计息</span>
        </div>
        <div class="bk-btn-grid">
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="101"
            :disabled="!inputEnabled || !hasCash"
            @click="trigger(101)"
          >
            <span class="bk-tier-label">存 25%</span>
            <span class="bk-tier-amt">{{ formatNum(quick.dep25) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="102"
            :disabled="!inputEnabled || !hasCash"
            @click="trigger(102)"
          >
            <span class="bk-tier-label">存 50%</span>
            <span class="bk-tier-amt">{{ formatNum(quick.dep50) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-accent"
            data-bank-acc="103"
            :disabled="!inputEnabled || !hasCash"
            @click="trigger(103)"
          >
            <span class="bk-tier-label">全部存入</span>
            <span class="bk-tier-amt">{{ formatNum(quick.dep100) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-custom"
            data-bank-acc="104"
            :disabled="!inputEnabled || !hasCash"
            @click="trigger(104)"
          >
            <span class="bk-tier-label">[1] 自定义存入</span>
            <span class="bk-tier-amt">手输金额</span>
          </button>
        </div>
      </section>

      <section class="bk-panel" aria-label="活期取款">
        <div class="bk-panel-head">
          <span class="bk-panel-title">▌活期取款</span>
          <span class="bk-panel-sub">活期存款随时免手续费提取</span>
        </div>
        <div class="bk-btn-grid">
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="201"
            :disabled="!inputEnabled || !hasDeposit"
            @click="trigger(201)"
          >
            <span class="bk-tier-label">取 25%</span>
            <span class="bk-tier-amt">{{ formatNum(quick.wd25) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="202"
            :disabled="!inputEnabled || !hasDeposit"
            @click="trigger(202)"
          >
            <span class="bk-tier-label">取 50%</span>
            <span class="bk-tier-amt">{{ formatNum(quick.wd50) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-accent"
            data-bank-acc="203"
            :disabled="!inputEnabled || !hasDeposit"
            @click="trigger(203)"
          >
            <span class="bk-tier-label">全部取出</span>
            <span class="bk-tier-amt">{{ formatNum(quick.wd100) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-custom"
            data-bank-acc="204"
            :disabled="!inputEnabled || !hasDeposit"
            @click="trigger(204)"
          >
            <span class="bk-tier-label">[2] 自定义取出</span>
            <span class="bk-tier-amt">手输金额</span>
          </button>
        </div>
      </section>

      <section class="bk-panel" aria-label="魔界借款">
        <div class="bk-panel-head">
          <span class="bk-panel-title">▌魔界借款</span>
          <span class="bk-panel-sub">按 1.15 倍计入欠款，须在 30 日内还清</span>
        </div>
        <div class="bk-btn-grid">
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="301"
            :disabled="!inputEnabled || !hasAvailLoan"
            @click="trigger(301)"
          >
            <span class="bk-tier-label">借 25% 额度</span>
            <span class="bk-tier-amt">{{ formatNum(quick.loan25) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="302"
            :disabled="!inputEnabled || !hasAvailLoan"
            @click="trigger(302)"
          >
            <span class="bk-tier-label">借 50% 额度</span>
            <span class="bk-tier-amt">{{ formatNum(quick.loan50) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-warn"
            data-bank-acc="303"
            :disabled="!inputEnabled || !hasAvailLoan"
            @click="trigger(303)"
          >
            <span class="bk-tier-label">拉满可借</span>
            <span class="bk-tier-amt">{{ formatNum(quick.loan100) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-custom"
            data-bank-acc="304"
            :disabled="!inputEnabled || !hasAvailLoan"
            @click="trigger(304)"
          >
            <span class="bk-tier-label">[3] 自定义借款</span>
            <span class="bk-tier-amt">手输金额</span>
          </button>
        </div>
      </section>

      <section class="bk-panel" aria-label="债务偿还">
        <div class="bk-panel-head">
          <span class="bk-panel-title">▌债务偿还</span>
          <span class="bk-panel-sub">支持部分还款或一键清账（超付自动转存活期）</span>
        </div>
        <div class="bk-btn-grid">
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="401"
            :disabled="!inputEnabled || !hasDebt || !hasCash"
            @click="trigger(401)"
          >
            <span class="bk-tier-label">还 25% 欠款</span>
            <span class="bk-tier-amt">{{ formatNum(quick.repay25) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn"
            data-bank-acc="402"
            :disabled="!inputEnabled || !hasDebt || !hasCash"
            @click="trigger(402)"
          >
            <span class="bk-tier-label">还 50% 欠款</span>
            <span class="bk-tier-amt">{{ formatNum(quick.repay50) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-emerald"
            data-bank-acc="403"
            :disabled="!inputEnabled || !hasDebt || !hasCash"
            @click="trigger(403)"
          >
            <span class="bk-tier-label">
              {{ quick.canRepayFull ? '一键结清' : '尽力全还' }}
            </span>
            <span class="bk-tier-amt">{{ formatNum(quick.repayAll) }} G</span>
          </button>
          <button
            type="button"
            class="bk-tier-btn is-custom"
            data-bank-acc="404"
            :disabled="!inputEnabled || !hasDebt || !hasCash"
            @click="trigger(404)"
          >
            <span class="bk-tier-label">[4] 自定义还款</span>
            <span class="bk-tier-amt">手输金额</span>
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped lang="scss">
.bank-stage {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 16px 16px;
  color: #efe7de;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
}

.bk-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-radius: 6px;
  background: rgba(18, 15, 25, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
}

.bk-title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.bk-title {
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f3d59b;
}

.bk-sub {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a69b93;
}

.bk-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bk-free-pill {
  padding: 3px 8px;
  border-radius: 99px;
  background: rgba(78, 201, 139, 0.14);
  border: 1px solid rgba(78, 201, 139, 0.35);
  color: #9be8be;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

.bk-action-btn {
  padding: 6px 12px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.38);
  background: rgba(31, 25, 42, 0.92);
  color: #f2e8dc;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all 0.13s;

  .acc {
    color: #cfa86b;
    font-family: Consolas, monospace;
    font-size: 0.92em;
  }

  &.is-link {
    border-color: rgba(109, 169, 232, 0.55);
    color: #cde7ff;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.45);
    color: #f6bec6;
  }

  &:hover:not(:disabled) {
    border-color: #f2cc84;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.44;
    cursor: not-allowed;
  }
}

.bk-badge {
  padding: 1px 6px;
  border-radius: 99px;
  background: rgba(240, 188, 92, 0.24);
  color: #ffe299;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
}

.bk-notice-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 5px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  border: 1px solid rgba(109, 169, 232, 0.4);
  background: rgba(24, 34, 48, 0.85);
  color: #d6ebff;

  &.is-ok {
    border-color: rgba(78, 201, 139, 0.48);
    background: rgba(19, 38, 31, 0.88);
    color: #c6f5db;
  }

  &.is-warn {
    border-color: rgba(240, 176, 92, 0.52);
    background: rgba(45, 31, 19, 0.88);
    color: #ffe2b3;
  }
}

.bk-notice-tag {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.12);
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  flex-shrink: 0;
}

.bk-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.bk-kpi-card {
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(20, 17, 28, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.22);
  display: flex;
  flex-direction: column;
  gap: 4px;

  &.is-alert {
    border-color: rgba(226, 92, 108, 0.65);
    background: rgba(44, 18, 25, 0.86);
  }
}

.bk-kpi-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.bk-kpi-val {
  font-family: Consolas, 'Noto Serif SC', monospace;
  font-size: calc(16px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;

  &.is-gold {
    color: #ffe299;
  }

  &.is-emerald {
    color: #9be8be;
  }

  &.is-cyan {
    color: #9bd6ff;
  }

  &.is-rose {
    color: #ff9eaa;
  }

  &.is-muted {
    color: #a89e97;
  }
}

.bk-kpi-sub {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9d938c;
}

.bk-ops-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px;
}

.bk-panel {
  padding: 12px 14px;
  border-radius: 6px;
  background: rgba(17, 14, 24, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.11);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bk-panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.bk-panel-title {
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.bk-panel-sub {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.bk-btn-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.bk-tier-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 5px;
  border: 1px solid rgba(207, 168, 107, 0.26);
  background: rgba(28, 23, 38, 0.9);
  color: #f1e8de;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.13s;

  &.is-accent {
    border-color: rgba(228, 185, 106, 0.58);
    background: rgba(58, 42, 22, 0.58);
  }

  &.is-emerald {
    border-color: rgba(78, 201, 139, 0.58);
    background: rgba(20, 48, 37, 0.62);
  }

  &.is-warn {
    border-color: rgba(240, 160, 82, 0.55);
    background: rgba(54, 33, 20, 0.58);
  }

  &.is-custom {
    border-style: dashed;
    border-color: rgba(255, 255, 255, 0.24);
    background: rgba(255, 255, 255, 0.03);
  }

  &:hover:not(:disabled) {
    border-color: #f2cc84;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.bk-tier-label {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f8efe4;
}

.bk-tier-amt {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #ffe299;
}

@media (max-width: 900px) {
  .bk-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bk-ops-grid {
    grid-template-columns: 1fr;
  }
}
</style>
