<script setup>
import { computed, ref, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  ptj: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = ref('all');
const localSelectedCid = ref(Number(props.ptj?.selectedCid || 0));

const workers = computed(() => props.ptj?.workers || []);
const kpi = computed(() => props.ptj?.kpi || {});
const policy = computed(() => props.ptj?.policy || {});

watch(
  () => [props.ptj?.selectedCid, workers.value.length],
  () => {
    const incoming = Number(props.ptj?.selectedCid || 0);
    if (
      incoming > 0 &&
      workers.value.some((w) => Number(w.cid) === incoming)
    ) {
      localSelectedCid.value = incoming;
    } else if (
      !workers.value.some((w) => Number(w.cid) === localSelectedCid.value)
    ) {
      localSelectedCid.value = workers.value[0]?.cid || 0;
    }
  },
  { immediate: true },
);

const filteredWorkers = computed(() => {
  const list = workers.value;
  if (activeTab.value === 'roster') {
    return list.filter((w) => w.rosterEnabled);
  }
  if (activeTab.value === 'working') {
    return list.filter((w) => w.dispatchActive);
  }
  if (activeTab.value === 'ready') {
    return list.filter((w) => w.status === 'ready');
  }
  return list;
});

const selectedWorker = computed(() => {
  const found = workers.value.find(
    (w) => Number(w.cid) === Number(localSelectedCid.value),
  );
  return found || filteredWorkers.value[0] || workers.value[0] || null;
});

const DILIGENCE_OPTIONS = [
  { lv: 0, label: '无' },
  { lv: 1, label: '普通' },
  { lv: 2, label: '2级' },
  { lv: 3, label: '3级', req: '需顺从Lv2且反抗<3' },
  { lv: 4, label: '4级', req: '需顺从Lv3且反抗<3' },
  { lv: 5, label: '5级', req: '需顺从Lv5或已陷落' },
];

const DAY_OPTIONS = [
  { d: 0, label: '跟随全局' },
  { d: 1, label: '1天' },
  { d: 3, label: '3天' },
  { d: 7, label: '7天' },
];

function statusLabel(w) {
  if (w.dispatchActive) {
    return w.dispatchShiftsLeft <= 1
      ? '打工中·剩1班'
      : `打工中·剩${w.dispatchDaysLeft}天`;
  }
  if (w.status === 'ready') return '待续派';
  if (w.status === 'recovering') return '体力休整';
  if (w.status === 'protected') return '保护跳过';
  if (w.status === 'busy') return '城务占用';
  if (w.status === 'ineligible') return '不可派';
  return '未编入';
}

function statusClass(w) {
  if (w.dispatchActive) return 'is-working';
  if (w.status === 'ready') return 'is-ready';
  if (w.status === 'recovering') return 'is-recovering';
  if (w.status === 'protected' || w.status === 'busy') return 'is-protected';
  return 'is-unassigned';
}

function aptClass(apt) {
  if (Number(apt) >= 2.0) return 'is-ace';
  if (Number(apt) >= 1.5) return 'is-good';
  if (Number(apt) < 1.0) return 'is-weak';
  return 'is-normal';
}

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function selectWorker(cid) {
  localSelectedCid.value = Number(cid);
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) return;
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-ptj-stage
    class="ptj-stage"
    aria-label="领地打工派遣调度中心"
    @click.stop
  >
    <header class="ptj-top-bar">
      <div class="ptj-tabs" role="tablist" aria-label="打工人员筛选">
        <button
          type="button"
          class="ptj-tab-btn"
          :class="{ 'is-active': activeTab === 'all' }"
          data-ptj-tab="all"
          @click="activeTab = 'all'"
        >
          全部 ({{ kpi.totalCandidates || 0 }})
        </button>
        <button
          type="button"
          class="ptj-tab-btn"
          :class="{ 'is-active': activeTab === 'roster' }"
          data-ptj-tab="roster"
          @click="activeTab = 'roster'"
        >
          已编入 ({{ kpi.rosterCount || 0 }})
        </button>
        <button
          type="button"
          class="ptj-tab-btn"
          :class="{ 'is-active': activeTab === 'working' }"
          data-ptj-tab="working"
          @click="activeTab = 'working'"
        >
          派遣中 ({{ kpi.workingCount || 0 }})
        </button>
        <button
          type="button"
          class="ptj-tab-btn"
          :class="{ 'is-active': activeTab === 'ready' }"
          data-ptj-tab="ready"
          @click="activeTab = 'ready'"
        >
          待续派 ({{ kpi.readyCount || 0 }})
        </button>
      </div>

      <div class="ptj-top-actions">
        <span class="ptj-free-pill">不消耗半日</span>
        <span class="ptj-gold-chip">金币：{{ ptj.gold || '0 G' }}</span>
        <button
          type="button"
          class="ptj-action-btn is-primary maou-sheen-btn"
          data-ptj-acc="888"
          :disabled="!inputEnabled"
          :title="`仅续派已编入花名册且体力充足的人员（当前可派 ${kpi.readyCount || 0} 人，预计本轮 +${formatNum(kpi.readyCycleIncome)} G）`"
          @click="trigger(888)"
        >
          <span class="acc">[888]</span>一键续派全员 ({{ kpi.readyCount || 0 }}人)
        </button>
        <button
          type="button"
          class="ptj-action-btn"
          data-ptj-acc="890"
          :disabled="!inputEnabled"
          title="将所有在城空闲且非保护角色编入打工花名册，并按王牌适正自动配岗"
          @click="trigger(890)"
        >
          <span class="acc">[890]</span>导入空闲
        </button>
        <button
          type="button"
          class="ptj-action-btn"
          data-ptj-acc="889"
          :disabled="!inputEnabled || (kpi.workingCount || 0) <= 0"
          title="召回全部外派打工人员并就地结算已赚工资"
          @click="trigger(889)"
        >
          <span class="acc">[889]</span>全部召回
        </button>
        <button
          type="button"
          class="ptj-action-btn"
          data-ptj-acc="990"
          :disabled="!inputEnabled"
          title="直达魔界银行办理存取款与借还款"
          @click="trigger(990)"
        >
          <span class="acc">[990]</span>魔界银行
        </button>
        <button
          type="button"
          class="ptj-action-btn is-exit"
          data-ptj-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <div class="ptj-policy-bar" aria-label="自动机派遣策略">
      <div class="ptj-policy-group">
        <span class="ptj-policy-label">默认周期</span>
        <button
          v-for="d in [1, 3, 7]"
          :key="`day-${d}`"
          type="button"
          class="ptj-chip-btn"
          :class="{ 'is-on': Number(ptj.defaultDays || 3) === d }"
          :data-ptj-acc="9000 + d"
          :disabled="!inputEnabled"
          @click="trigger(9000 + d)"
        >
          {{ d }}天 ({{ d * 2 }}班)
        </button>
      </div>

      <div class="ptj-policy-group">
        <span class="ptj-policy-label">自动机策略</span>
        <button
          type="button"
          class="ptj-chip-btn"
          :class="{ 'is-on': policy.autoDiligence }"
          data-ptj-acc="9010"
          :disabled="!inputEnabled"
          title="续派时自动将指定工种积极性升至该角色当前顺从上限"
          @click="trigger(9010)"
        >
          {{ policy.autoDiligence ? '[开]' : '[关]' }} 自动拉满积极性
        </button>
        <button
          type="button"
          class="ptj-chip-btn"
          :class="{ 'is-on': policy.protectKeyRoles }"
          data-ptj-acc="9011"
          :disabled="!inputEnabled"
          title="自动跳过当前调教对象与助手，避免一键续派把主力派走"
          @click="trigger(9011)"
        >
          {{ policy.protectKeyRoles ? '[开]' : '[关]' }} 保护调教与助手
        </button>
        <button
          type="button"
          class="ptj-chip-btn is-auto"
          :class="{ 'is-on': policy.autoRenew }"
          data-ptj-acc="9012"
          :disabled="!inputEnabled"
          title="派遣满班回城结算时，若仍在花名册且体力足够则自动无缝续派下一轮"
          @click="trigger(9012)"
        >
          {{ policy.autoRenew ? '[开]' : '[关]' }} 到期自动续派
        </button>
      </div>

      <button
        type="button"
        class="ptj-chip-btn is-subtle"
        data-ptj-acc="891"
        :disabled="!inputEnabled || (kpi.rosterCount || 0) <= 0"
        title="清空所有角色的花名册勾选（保留各自曾设定的指定工种）"
        @click="trigger(891)"
      >
        清空花名册
      </button>
    </div>

    <div
      v-if="ptj.lastNotice && ptj.lastNotice.text"
      data-ptj-notice
      class="ptj-notice-bar"
      :class="`is-${ptj.lastNotice.tone || 'info'}`"
    >
      <span class="ptj-notice-tag">调度回执</span>
      <span class="ptj-notice-text">{{ ptj.lastNotice.text }}</span>
    </div>

    <section class="ptj-kpi-grid" aria-label="打工总览指标">
      <div class="ptj-kpi-card">
        <span class="ptj-kpi-label">打工编制</span>
        <span class="ptj-kpi-val is-cyan">
          已编入 {{ kpi.rosterCount || 0 }} / {{ kpi.totalCandidates || 0 }} 人
        </span>
        <span class="ptj-kpi-sub">
          待续派 {{ kpi.readyCount || 0 }} · 休整 {{ kpi.recoveringCount || 0 }} · 保护 {{ kpi.protectedCount || 0 }}
        </span>
      </div>
      <div class="ptj-kpi-card">
        <span class="ptj-kpi-label">在岗与待入账</span>
        <span class="ptj-kpi-val is-gold">
          +{{ formatNum(kpi.totalPending) }} G
        </span>
        <span class="ptj-kpi-sub">
          在岗 {{ kpi.workingCount || 0 }} 人 · 待派预计 +{{ formatNum(kpi.readyCycleIncome) }} G
        </span>
      </div>
      <div class="ptj-kpi-card">
        <span class="ptj-kpi-label">研究知识折扣</span>
        <span class="ptj-kpi-val is-emerald">
          熟练 {{ kpi.bestResearchMastery || 0 }} / 100
        </span>
        <span class="ptj-kpi-sub">
          知识类道具现享 -{{ kpi.researchDiscountPct || 0 }}% 折扣
        </span>
      </div>
      <div class="ptj-kpi-card">
        <span class="ptj-kpi-label">今日敌情密函</span>
        <span
          class="ptj-kpi-val"
          :class="kpi.intelDroppedToday ? 'is-muted' : 'is-gold'"
        >
          {{ kpi.intelDroppedToday ? '今日已截获' : '今日可截获' }}
        </span>
        <span class="ptj-kpi-sub">
          {{ kpi.intelDroppedToday ? '已存入魔城宝库（每日限 1 份）' : '任一人外派完成 1 班结算必得 1 份' }}
        </span>
      </div>
    </section>

    <div class="ptj-workspace">
      <section class="ptj-roster-pane" aria-label="人员花名册列表">
        <div class="ptj-pane-head">
          <span class="ptj-pane-title">▌打工花名册</span>
          <span class="ptj-pane-sub">勾选即编入【一键续派全员】名单，点卡片右侧精调工种</span>
        </div>

        <div v-if="filteredWorkers.length === 0" class="ptj-empty">
          当前筛选下暂无人员。
        </div>

        <div v-else class="ptj-worker-list">
          <div
            v-for="w in filteredWorkers"
            :key="`worker-${w.cid}`"
            class="ptj-worker-row"
            :data-ptj-worker="w.cid"
            :class="{
              'is-selected': selectedWorker && selectedWorker.cid === w.cid,
              'is-enrolled': w.rosterEnabled,
              'is-working': w.dispatchActive,
            }"
            @click="selectWorker(w.cid)"
          >
            <button
              type="button"
              class="ptj-check-btn"
              :class="{ 'is-checked': w.rosterEnabled }"
              :data-ptj-roster="w.cid"
              :disabled="!inputEnabled"
              :title="w.rosterEnabled ? '点击移出打工花名册' : '点击编入打工花名册'"
              @click.stop="trigger(w.accToggleRoster)"
            >
              {{ w.rosterEnabled ? '✓' : '' }}
            </button>

            <div class="ptj-worker-main">
              <div class="ptj-worker-line1">
                <span
                  class="ptj-worker-name"
                  :style="w.nameColor ? { color: w.nameColor } : null"
                >
                  {{ w.name }}
                </span>
                <span class="ptj-worker-lv">Lv.{{ w.lv }}</span>
                <span v-if="w.roleTag" class="ptj-role-badge">
                  {{ w.roleTag }}
                </span>
                <span class="ptj-status-pill" :class="statusClass(w)">
                  {{ statusLabel(w) }}
                </span>
              </div>

              <div class="ptj-worker-line2">
                <div class="ptj-stamina-wrap" :title="`体力 ${w.stamina}/${w.maxStamina}（单班耗 ${ptj.staminaCost || 500}）`">
                  <div class="ptj-stamina-track">
                    <div
                      class="ptj-stamina-fill"
                      :class="w.canWorkStamina ? 'is-ok' : 'is-low'"
                      :style="{ width: `${w.staminaPct}%` }"
                    />
                    <span
                      class="ptj-stamina-mark"
                      :style="{ left: `${w.staminaMinPct}%` }"
                    />
                  </div>
                  <span class="ptj-stamina-num">
                    {{ w.stamina }}/{{ w.maxStamina }}
                  </span>
                </div>

                <span class="ptj-job-summary">
                  <span class="ptj-job-name">
                    {{ w.dispatchActive ? w.dispatchJobName : w.effectiveJobName }}
                  </span>
                  <span class="ptj-apt-mini" :class="aptClass(w.effectiveApt)">
                    {{ w.effectiveAptTag }}
                  </span>
                  <span class="ptj-job-pay">
                    {{ w.dispatchActive ? `待入账 ${formatNum(w.dispatchPending)}G` : `约 ${formatNum(w.expectedShift)}G/班` }}
                  </span>
                </span>
              </div>
            </div>

            <div class="ptj-row-actions">
              <button
                v-if="w.dispatchActive"
                type="button"
                class="ptj-mini-btn is-recall"
                :data-ptj-acc="w.accRecall"
                :disabled="!inputEnabled"
                @click.stop="trigger(w.accRecall)"
              >
                召回
              </button>
              <template v-else>
                <button
                  type="button"
                  class="ptj-mini-btn is-dispatch"
                  :data-ptj-acc="w.accDispatch"
                  :disabled="!inputEnabled || !w.canWorkStamina"
                  :title="`立即按「${w.effectiveJobName}」派遣 ${w.effectiveDays} 天`"
                  @click.stop="trigger(w.accDispatch)"
                >
                  派{{ w.effectiveDays }}天
                </button>
                <button
                  type="button"
                  class="ptj-mini-btn"
                  :data-ptj-acc="w.accShift"
                  :disabled="!inputEnabled || !w.canWorkStamina"
                  title="派 1 班（半日进入打工中，下个半日回城入账并恢复待机）"
                  @click.stop="trigger(w.accShift)"
                >
                  派1班
                </button>
              </template>
            </div>
          </div>
        </div>
      </section>

      <aside
        v-if="selectedWorker"
        data-ptj-inspector
        class="ptj-inspector-pane"
        aria-label="单人岗位精调"
      >
        <div class="ptj-ins-head">
          <div class="ptj-ins-title-wrap">
            <span
              class="ptj-ins-name"
              :style="selectedWorker.nameColor ? { color: selectedWorker.nameColor } : null"
            >
              {{ selectedWorker.name }}
            </span>
            <span class="ptj-ins-meta">
              Lv.{{ selectedWorker.lv }} · 基数 {{ formatNum(selectedWorker.baseIncome) }} G · 上限 {{ selectedWorker.maxDiligence }}级
            </span>
          </div>
          <div class="ptj-ins-head-btns">
            <button
              type="button"
              class="ptj-chip-btn"
              :class="{ 'is-on': selectedWorker.rosterEnabled }"
              :data-ptj-acc="selectedWorker.accToggleRoster"
              :disabled="!inputEnabled"
              @click="trigger(selectedWorker.accToggleRoster)"
            >
              {{ selectedWorker.rosterEnabled ? '已在编' : '编入名册' }}
            </button>
            <button
              type="button"
              class="ptj-chip-btn"
              :class="{ 'is-on': selectedWorker.rosterJob === 0 }"
              :data-ptj-acc="selectedWorker.accResetJob"
              :disabled="!inputEnabled"
              title="切回自动选择该角色收益最高的合法工种"
              @click="trigger(selectedWorker.accResetJob)"
            >
              自动最优
            </button>
          </div>
        </div>

        <div class="ptj-ins-spec">
          专长：{{ selectedWorker.specialtySummary }}
        </div>

        <div class="ptj-sec-label">
          ▌点击直选指定工种（记住供【一键续派全员】使用）
        </div>
        <div class="ptj-job-grid">
          <button
            v-for="j in selectedWorker.jobs"
            :key="`job-${selectedWorker.cid}-${j.job}`"
            type="button"
            class="ptj-job-card"
            :data-ptj-job="`${selectedWorker.cid}-${j.job}`"
            :class="{
              'is-picked': j.isSelected,
              'is-effective': !j.isSelected && j.isEffective,
              'is-working': j.isWorking,
              'is-locked': !j.allowed,
            }"
            :disabled="!inputEnabled || !j.allowed"
            @click="trigger(j.accSelect)"
          >
            <div class="ptj-job-top">
              <span class="ptj-jc-name">{{ j.name }}</span>
              <span class="ptj-apt-mini" :class="aptClass(j.apt)">
                {{ j.aptTag }}
              </span>
            </div>
            <div class="ptj-job-mid">
              <span class="ptj-jc-pay">
                {{ j.allowed ? `${formatNum(j.expectedShift)} G/班` : '不可承担' }}
              </span>
              <span class="ptj-jc-mas">熟练 {{ j.mastery }}/100</span>
            </div>
            <div class="ptj-job-foot">
              <span class="ptj-jc-extra">{{ j.extraDesc }}</span>
              <span v-if="j.isWorking" class="ptj-jc-tag is-work">在岗</span>
              <span v-else-if="j.isSelected" class="ptj-jc-tag is-fix">已锁定</span>
              <span v-else-if="j.isEffective" class="ptj-jc-tag is-auto">最优</span>
            </div>
          </button>
        </div>

        <div class="ptj-ins-controls">
          <div class="ptj-ctrl-row">
            <span class="ptj-ctrl-label">
              当前工种积极性（{{ selectedWorker.effectiveJobName }}）
            </span>
            <div class="ptj-seg-group">
              <button
                v-for="opt in DILIGENCE_OPTIONS"
                :key="`dil-${opt.lv}`"
                type="button"
                class="ptj-seg-btn"
                :class="{
                  'is-active': selectedWorker.effectiveDiligence === opt.lv,
                  'is-locked': opt.lv > selectedWorker.maxDiligence,
                }"
                :data-ptj-acc="selectedWorker.accDiligenceBase + opt.lv"
                :disabled="!inputEnabled || opt.lv > selectedWorker.maxDiligence"
                :title="opt.lv > selectedWorker.maxDiligence ? opt.req : `设为${opt.label}`"
                @click="trigger(selectedWorker.accDiligenceBase + opt.lv)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div class="ptj-ctrl-row">
            <span class="ptj-ctrl-label">单人派遣天数覆盖</span>
            <div class="ptj-seg-group">
              <button
                v-for="opt in DAY_OPTIONS"
                :key="`dopt-${opt.d}`"
                type="button"
                class="ptj-seg-btn"
                :class="{ 'is-active': selectedWorker.rosterDays === opt.d }"
                :data-ptj-acc="selectedWorker.accDaysBase + opt.d"
                :disabled="!inputEnabled"
                @click="trigger(selectedWorker.accDaysBase + opt.d)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="ptj-ins-footer">
          <button
            v-if="selectedWorker.dispatchActive"
            type="button"
            class="ptj-footer-btn is-recall"
            :data-ptj-acc="selectedWorker.accRecall"
            :disabled="!inputEnabled"
            @click="trigger(selectedWorker.accRecall)"
          >
            召回并结算（已做 {{ selectedWorker.dispatchDone }} 班 · 待入账 {{ formatNum(selectedWorker.dispatchPending) }} G）
          </button>
          <template v-else>
            <button
              type="button"
              class="ptj-footer-btn is-primary"
              :data-ptj-acc="selectedWorker.accDispatch"
              :disabled="!inputEnabled || !selectedWorker.canWorkStamina"
              @click="trigger(selectedWorker.accDispatch)"
            >
              立即派遣 {{ selectedWorker.effectiveDays }} 天（预计 +{{ formatNum(selectedWorker.expectedCycle) }} G）
            </button>
            <button
              type="button"
              class="ptj-footer-btn"
              :data-ptj-acc="selectedWorker.accShift"
              :disabled="!inputEnabled || !selectedWorker.canWorkStamina"
              title="派 1 班（半日进入打工中，下个半日回城入账并恢复待机）"
              @click="trigger(selectedWorker.accShift)"
            >
              派 1 班（半日 · 预计 +{{ formatNum(selectedWorker.expectedShift) }} G）
            </button>
          </template>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped lang="scss">
.ptj-stage {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 14px 14px;
  color: #efe7de;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
}

.ptj-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-radius: 6px;
  background: rgba(18, 15, 25, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
}

.ptj-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.ptj-tab-btn {
  padding: 5px 11px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #d6ccc2;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  cursor: pointer;
  transition: all 0.13s;

  &.is-active {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
    color: #ffe4ad;
    font-weight: 700;
  }

  &:hover:not(.is-active) {
    border-color: rgba(207, 168, 107, 0.45);
    color: #fff3dc;
  }
}

.ptj-top-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.ptj-free-pill {
  padding: 3px 8px;
  border-radius: 99px;
  background: rgba(78, 201, 139, 0.14);
  border: 1px solid rgba(78, 201, 139, 0.35);
  color: #9be8be;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

.ptj-gold-chip {
  padding: 3px 9px;
  border-radius: 4px;
  background: rgba(240, 188, 92, 0.12);
  border: 1px solid rgba(240, 188, 92, 0.32);
  color: #ffe299;
  font-family: Consolas, 'Noto Serif SC', monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
}

.ptj-action-btn {
  padding: 6px 11px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.36);
  background: rgba(31, 25, 42, 0.92);
  color: #f2e8dc;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  cursor: pointer;
  transition: all 0.13s;

  .acc {
    color: #cfa86b;
    margin-right: 4px;
    font-family: Consolas, monospace;
    font-size: 0.92em;
  }

  &.is-primary {
    border-color: #e4b96a;
    background: linear-gradient(135deg, rgba(168, 118, 42, 0.85), rgba(114, 74, 28, 0.92));
    color: #fff8e6;
    font-weight: 700;

    .acc {
      color: #ffe8a8;
    }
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

.ptj-policy-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 7px 12px;
  border-radius: 6px;
  background: rgba(16, 13, 22, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.ptj-policy-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.ptj-policy-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a89e97;
  margin-right: 2px;
}

.ptj-chip-btn {
  padding: 4px 9px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #cbc1b8;
  font-family: inherit;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  cursor: pointer;
  transition: all 0.12s;

  &.is-on {
    border-color: rgba(109, 169, 232, 0.72);
    background: rgba(52, 98, 152, 0.34);
    color: #cde7ff;
    font-weight: 600;
  }

  &.is-auto.is-on {
    border-color: rgba(78, 201, 139, 0.72);
    background: rgba(34, 112, 74, 0.34);
    color: #aef0cc;
  }

  &.is-subtle {
    color: #b4a9a0;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    color: #fff3dd;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.ptj-notice-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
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

.ptj-notice-tag {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.12);
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  flex-shrink: 0;
}

.ptj-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.ptj-kpi-card {
  padding: 8px 11px;
  border-radius: 6px;
  background: rgba(20, 17, 28, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.22);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ptj-kpi-label {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.ptj-kpi-val {
  font-family: Consolas, 'Noto Serif SC', monospace;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;

  &.is-cyan {
    color: #9bd6ff;
  }

  &.is-gold {
    color: #ffe299;
  }

  &.is-emerald {
    color: #9be8be;
  }

  &.is-muted {
    color: #a89e97;
  }
}

.ptj-kpi-sub {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9d938c;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ptj-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(320px, 1fr);
  gap: 10px;
  min-height: 0;
  flex: 1;
}

.ptj-roster-pane,
.ptj-inspector-pane {
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(17, 14, 24, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.11);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.ptj-pane-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.ptj-pane-title {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.ptj-pane-sub {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.ptj-empty {
  padding: 24px 12px;
  text-align: center;
  color: #9e938d;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.ptj-worker-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  max-height: 520px;
  padding-right: 2px;
}

.ptj-worker-row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 5px;
  background: rgba(25, 21, 34, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-left: 3px solid #6c6478;
  cursor: pointer;
  transition: all 0.12s;

  &.is-enrolled {
    border-left-color: #cfa86b;
  }

  &.is-working {
    border-left-color: #4ec98b;
    background: rgba(20, 32, 29, 0.84);
  }

  &.is-selected {
    border-color: #cfa86b;
    background: rgba(38, 30, 50, 0.96);
  }

  &:hover {
    border-color: rgba(207, 168, 107, 0.65);
  }
}

.ptj-check-btn {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.45);
  background: rgba(0, 0, 0, 0.35);
  color: #1a1410;
  font-size: 13px;
  font-weight: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &.is-checked {
    background: #e4b96a;
    border-color: #ffe299;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.ptj-worker-main {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.ptj-worker-line1,
.ptj-worker-line2 {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.ptj-worker-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ede2;
}

.ptj-worker-lv {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.ptj-role-badge {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(226, 92, 108, 0.2);
  border: 1px solid rgba(226, 92, 108, 0.42);
  color: #ffb8c0;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
}

.ptj-status-pill {
  padding: 1px 6px;
  border-radius: 3px;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 600;

  &.is-working {
    background: rgba(78, 201, 139, 0.18);
    color: #9be8be;
  }

  &.is-ready {
    background: rgba(240, 188, 92, 0.2);
    color: #ffe299;
  }

  &.is-recovering {
    background: rgba(226, 92, 108, 0.18);
    color: #f6adb6;
  }

  &.is-protected {
    background: rgba(109, 169, 232, 0.2);
    color: #a9d6ff;
  }

  &.is-unassigned {
    background: rgba(255, 255, 255, 0.08);
    color: #a89e97;
  }
}

.ptj-stamina-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ptj-stamina-track {
  position: relative;
  width: 74px;
  height: 7px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.ptj-stamina-fill {
  height: 100%;
  border-radius: 99px;

  &.is-ok {
    background: linear-gradient(90deg, #3da873, #66e09e);
  }

  &.is-low {
    background: linear-gradient(90deg, #b84252, #e86b7a);
  }
}

.ptj-stamina-mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.7);
}

.ptj-stamina-num {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b4aaa2;
}

.ptj-job-summary {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.ptj-job-name {
  color: #f1d399;
  font-weight: 600;
}

.ptj-apt-mini {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;

  &.is-ace {
    color: #ffd978;
  }

  &.is-good {
    color: #9bd6ff;
  }

  &.is-normal {
    color: #a89e97;
  }

  &.is-weak {
    color: #e58e98;
  }
}

.ptj-job-pay {
  font-family: Consolas, monospace;
  color: #c8bfb6;
}

.ptj-row-actions {
  display: flex;
  gap: 5px;
}

.ptj-mini-btn {
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e9dfd4;
  font-family: inherit;
  font-size: calc(11px * var(--era-ui-scale, 1));
  cursor: pointer;
  white-space: nowrap;

  &.is-dispatch {
    border-color: rgba(207, 168, 107, 0.55);
    color: #ffe299;
  }

  &.is-recall {
    border-color: rgba(78, 201, 139, 0.55);
    color: #9be8be;
  }

  &:hover:not(:disabled) {
    border-color: #f0c97e;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
}

.ptj-ins-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.ptj-ins-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ptj-ins-name {
  font-size: calc(16px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #ffe8b8;
}

.ptj-ins-meta {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.ptj-ins-head-btns {
  display: flex;
  gap: 6px;
}

.ptj-ins-spec {
  padding: 5px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.04);
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #d6ccc2;
}

.ptj-sec-label {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.ptj-job-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.ptj-job-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 9px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(24, 20, 34, 0.9);
  color: #efe7de;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.12s;

  &.is-picked {
    border-color: #e4b96a;
    background: rgba(68, 49, 24, 0.45);
  }

  &.is-effective {
    border-color: rgba(109, 169, 232, 0.65);
    background: rgba(24, 38, 58, 0.55);
  }

  &.is-working {
    border-color: #4ec98b;
  }

  &.is-locked {
    opacity: 0.42;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: #f2cc84;
    transform: translateY(-1px);
  }
}

.ptj-job-top,
.ptj-job-mid,
.ptj-job-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.ptj-jc-name {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f7ede0;
}

.ptj-jc-pay {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffe299;
}

.ptj-jc-mas {
  font-family: Consolas, monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #a89e97;
}

.ptj-jc-extra {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #9eb3c8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ptj-jc-tag {
  padding: 1px 5px;
  border-radius: 3px;
  font-size: calc(10px * var(--era-ui-scale, 1));
  font-weight: 700;
  flex-shrink: 0;

  &.is-fix {
    background: rgba(228, 185, 106, 0.25);
    color: #ffe299;
  }

  &.is-auto {
    background: rgba(109, 169, 232, 0.24);
    color: #b5dcff;
  }

  &.is-work {
    background: rgba(78, 201, 139, 0.25);
    color: #9be8be;
  }
}

.ptj-ins-controls {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.ptj-ctrl-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ptj-ctrl-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b8aea6;
}

.ptj-seg-group {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.ptj-seg-btn {
  padding: 4px 9px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: #d6ccc2;
  font-family: inherit;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  cursor: pointer;

  &.is-active {
    border-color: #e4b96a;
    background: rgba(228, 185, 106, 0.22);
    color: #ffe6aa;
    font-weight: 700;
  }

  &.is-locked {
    opacity: 0.36;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
  }
}

.ptj-ins-footer {
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding-top: 6px;
}

.ptj-footer-btn {
  flex: 1;
  padding: 8px 10px;
  border-radius: 5px;
  border: 1px solid rgba(207, 168, 107, 0.36);
  background: rgba(31, 25, 42, 0.92);
  color: #f3eae0;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  cursor: pointer;

  &.is-primary {
    border-color: #e4b96a;
    background: linear-gradient(135deg, rgba(168, 118, 42, 0.85), rgba(114, 74, 28, 0.92));
    color: #fff8e6;
  }

  &.is-recall {
    border-color: rgba(78, 201, 139, 0.6);
    background: rgba(24, 58, 44, 0.85);
    color: #b4f5d1;
  }

  &:hover:not(:disabled) {
    border-color: #f2cc84;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

@media (max-width: 960px) {
  .ptj-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ptj-workspace {
    grid-template-columns: 1fr;
  }
}
</style>
