<script setup>
import { computed, ref, watch } from 'vue';

import GaugeBar from '@/renderer/shell/GaugeBar.vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  labo: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = ref('appearance');
const expandedCardId = ref('');
const subjectFilter = ref('all');

const TAB_ITEMS = [
  { id: 'appearance', label: '外观塑形' },
  { id: 'mind', label: '心智洗礼' },
  { id: 'vitality', label: '体质战力' },
  { id: 'bloodline', label: '禁忌血脉' },
  { id: 'workshop', label: '造物工坊' },
];

const subject = computed(() => props.labo?.activeSubject || {});
const subjects = computed(() => props.labo?.subjects || []);
const activeCards = computed(() => props.labo?.tabs?.[activeTab.value] || []);
const statSteppers = computed(() => props.labo?.statSteppers || []);
const activeRetreats = computed(() => props.labo?.activeRetreats || []);

const expandedCard = computed(() => {
  if (!expandedCardId.value) return null;
  return activeCards.value.find((c) => c.id === expandedCardId.value) || null;
});

const filteredSubjects = computed(() => {
  const list = subjects.value;
  if (subjectFilter.value === 'fav') {
    return list.filter((s) => s.isFavorite || s.isTarget || s.isAssi);
  }
  if (subjectFilter.value === 'standby') {
    return list.filter((s) => s.isMaster || s.stateCode === 0);
  }
  return list;
});

const quickSubjects = computed(() => {
  const list = subjects.value;
  const out = [];
  const target = list.find((s) => s.isTarget);
  const assi = list.find((s) => s.isAssi);
  const master = list.find((s) => s.isMaster);
  if (target) out.push({ label: `目标:${target.name}`, cid: target.cid, acc: target.acc });
  if (assi) out.push({ label: `助手:${assi.name}`, cid: assi.cid, acc: assi.acc });
  if (master) out.push({ label: `魔王:${master.name}`, cid: master.cid, acc: master.acc });
  return out;
});

watch(activeTab, () => {
  expandedCardId.value = '';
});

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled || acc === undefined || acc === null) {
    return;
  }
  emit('trigger-action', Number(acc));
}

function onSelectSubject(event) {
  const acc = Number(event?.target?.value);
  if (Number.isFinite(acc) && acc >= 1000000) {
    trigger(acc);
  }
}

function onCardClick(card) {
  if (!card) return;
  if (card.drawerType) {
    expandedCardId.value = expandedCardId.value === card.id ? '' : card.id;
    return;
  }
  trigger(card.acc, card.disabled);
}
</script>

<template>
  <section
    data-labo-stage
    class="labo-stage"
    aria-label="魔王城秘密实验室"
    @click.stop
  >
    <header class="lb-top-bar">
      <div class="lb-tabs" role="tablist" aria-label="实验室功能页签">
        <button
          v-for="tab in TAB_ITEMS"
          :key="tab.id"
          type="button"
          role="tab"
          class="lb-tab-btn"
          :class="{ 'is-active': activeTab === tab.id }"
          :data-labo-tab="tab.id"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="lb-meta-bar">
        <span class="lb-chip is-gold">金币：{{ labo.gold || '0 G' }}</span>
        <span class="lb-chip is-medal">勋章：{{ labo.medals || 0 }}</span>
        <span class="lb-chip is-essence">精粹：{{ labo.essence || 0 }}</span>
        <span class="lb-chip is-elixir">灵药：{{ labo.elixirCount || 0 }}</span>
        <button
          type="button"
          class="lb-exit-btn"
          data-labo-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <div
      v-if="labo.lastNotice?.text"
      class="lb-notice-bar"
      :class="`is-${labo.lastNotice.type || 'info'}`"
      data-labo-notice
    >
      <span class="lb-notice-tag">
        {{
          labo.lastNotice.type === 'ok'
            ? '已完成'
            : labo.lastNotice.type === 'warn'
              ? '提示'
              : '状态'
        }}
      </span>
      <span class="lb-notice-text">{{ labo.lastNotice.text }}</span>
    </div>

    <div class="lb-main-grid">
      <aside class="lb-workbench" aria-label="受试者工作台">
        <div class="lb-wb-head">
          <span class="lb-sec-title">▌受试者工作台</span>
          <div class="lb-filter-pills">
            <button
              type="button"
              class="lb-mini-pill"
              :class="{ 'is-active': subjectFilter === 'all' }"
              @click="subjectFilter = 'all'"
            >
              全部
            </button>
            <button
              type="button"
              class="lb-mini-pill"
              :class="{ 'is-active': subjectFilter === 'standby' }"
              @click="subjectFilter = 'standby'"
            >
              在城
            </button>
            <button
              type="button"
              class="lb-mini-pill"
              :class="{ 'is-active': subjectFilter === 'fav' }"
              @click="subjectFilter = 'fav'"
            >
              收藏
            </button>
          </div>
        </div>

        <select
          class="lb-subject-select"
          data-labo-subject-select
          :disabled="!inputEnabled"
          :value="1000000 + Number(subject.cid || 0)"
          aria-label="切换实验台受试者"
          @change="onSelectSubject"
        >
          <option
            v-for="s in filteredSubjects"
            :key="`sub-${s.cid}`"
            :value="s.acc"
          >
            {{ s.noText }} {{ s.name }} [{{ s.stateLabel }}] LV.{{ s.lv }}
          </option>
        </select>

        <div v-if="quickSubjects.length > 0" class="lb-quick-row">
          <button
            v-for="q in quickSubjects"
            :key="`qs-${q.cid}`"
            type="button"
            class="lb-quick-btn"
            :class="{ 'is-current': q.cid === subject.cid }"
            :disabled="!inputEnabled || q.cid === subject.cid"
            @click="trigger(q.acc)"
          >
            {{ q.label }}
          </button>
        </div>

        <div class="lb-subject-card" data-labo-active-subject>
          <div class="lb-sub-identity">
            <span class="lb-sub-no">{{ subject.noText }}</span>
            <span
              class="lb-sub-name"
              :style="subject.nameColor ? { color: subject.nameColor } : undefined"
            >
              {{ subject.name }}
            </span>
            <span v-if="subject.loveTag" class="lb-badge is-love">
              {{ subject.loveTag }}
            </span>
            <span class="lb-badge is-state">{{ subject.stateLabel }}</span>
          </div>

          <div class="lb-gauges">
            <GaugeBar
              label="体力"
              :current="subject.hp || 0"
              :max="subject.maxHp || 1"
              variant="hp"
              compact
            />
            <GaugeBar
              label="气力"
              :current="subject.mp || 0"
              :max="subject.maxMp || 1"
              variant="sp"
              compact
            />
          </div>

          <div class="lb-stat-pills">
            <span class="lb-pill">LV.{{ subject.lv || 0 }}</span>
            <span class="lb-pill">攻 {{ subject.atk || 0 }}</span>
            <span class="lb-pill">防 {{ subject.def || 0 }}</span>
            <span class="lb-pill">反抗 LV.{{ subject.markReb || 0 }}</span>
          </div>

          <div class="lb-align-row">
            <div class="lb-kv">
              <span class="k">善恶</span>
              <span class="v">{{ subject.karma }} · {{ subject.karmaLabel }}</span>
            </div>
            <div class="lb-kv">
              <span class="k">信仰</span>
              <span class="v">{{ subject.faith }}</span>
            </div>
          </div>

          <div v-if="!subject.isMaster" class="lb-erosion-box">
            <div class="lb-erosion-head">
              <span>洗脑侵蚀度</span>
              <span class="lb-erosion-val" :class="`stage-${subject.erosionStage || 0}`">
                {{ subject.erosion || 0 }}%
              </span>
            </div>
            <div class="lb-erosion-track">
              <div
                class="lb-erosion-fill"
                :class="`stage-${subject.erosionStage || 0}`"
                :style="{ width: `${Math.min(100, subject.erosion || 0)}%` }"
              />
              <span class="lb-tick" style="left: 15%" />
              <span class="lb-tick" style="left: 50%" />
              <span class="lb-tick" style="left: 85%" />
            </div>
            <div class="lb-erosion-sub">
              <span>15%日常</span>
              <span>50%战斗</span>
              <span>85%傀儡</span>
            </div>
          </div>

          <div class="lb-look-grid">
            <span>发色：{{ subject.hairColor }}</span>
            <span>瞳色：{{ subject.eyeColor }}</span>
            <span>肤色：{{ subject.skinColor }}</span>
            <span>体型：{{ subject.bodyType }}</span>
            <span>胸围：{{ subject.bustLabel }}</span>
            <span>年龄：{{ subject.ageText }}</span>
          </div>

          <div v-if="subject.csDaily !== '无' || subject.csBattle !== '无'" class="lb-cs-box">
            <div v-if="subject.csDaily !== '无'">日常常识：{{ subject.csDaily }}</div>
            <div v-if="subject.csBattle !== '无'">战斗常识：{{ subject.csBattle }}</div>
          </div>

          <div v-if="subject.retreat?.active" class="lb-retreat-tag">
            暗室闭关中 · 搭档 {{ subject.retreat.partnerName }} · 余
            {{ subject.retreat.shiftsLeft }} 半日
          </div>
        </div>
      </aside>

      <div class="lb-workspace">
        <section
          v-if="activeTab === 'vitality' && statSteppers.length > 0"
          class="lb-stepper-box"
          data-labo-steppers
        >
          <div class="lb-sec-head">
            <span class="lb-sec-title">▌基础战力批量强化（5,000 G / 次）</span>
            <span class="lb-sec-sub">受当前角色等级上限约束，点击即强化</span>
          </div>
          <div class="lb-stepper-grid">
            <div
              v-for="s in statSteppers"
              :key="`st-${s.idx}`"
              class="lb-stepper-row"
            >
              <div class="lb-stepper-info">
                <span class="lb-stepper-name">{{ s.label }}</span>
                <span class="lb-stepper-val">{{ s.cur }} / {{ s.cap }}</span>
              </div>
              <div class="lb-stepper-btns">
                <button
                  v-for="(btn, bIdx) in s.buttons"
                  :key="`stb-${s.idx}-${bIdx}`"
                  type="button"
                  class="lb-step-btn"
                  :data-labo-acc="btn.acc"
                  :disabled="!inputEnabled || btn.disabled"
                  :title="`${btn.label}（消耗 ${btn.cost.toLocaleString()} G）`"
                  @click="trigger(btn.acc, btn.disabled)"
                >
                  {{ btn.label }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section
          v-if="activeTab === 'workshop'"
          class="lb-retreat-panel"
          data-labo-retreats
        >
          <div class="lb-sec-head">
            <span class="lb-sec-title">▌当前暗室闭关队列</span>
            <span class="lb-sec-sub">进行中 {{ activeRetreats.length }} 组</span>
          </div>
          <div v-if="activeRetreats.length === 0" class="lb-retreat-empty">
            当前没有进行中的暗室闭关特训。可在下方为已锁定受试者指派导师开课。
          </div>
          <div v-else class="lb-retreat-list">
            <div
              v-for="r in activeRetreats"
              :key="`ret-${r.traineeId}`"
              class="lb-retreat-item"
            >
              <span class="lb-ret-names">{{ r.mentorName }} ➔ {{ r.traineeName }}</span>
              <span class="lb-ret-talent">【{{ r.talentName }}】</span>
              <span class="lb-ret-left">余 {{ r.shiftsLeft }} 半日（约 {{ r.daysLeft }} 天）</span>
            </div>
          </div>
        </section>

        <div class="lb-card-grid" :data-labo-grid="activeTab">
          <button
            v-for="card in activeCards"
            :key="card.id"
            type="button"
            class="lb-card"
            :class="{
              'is-expanded': expandedCardId === card.id,
              'is-disabled': !card.drawerType && card.disabled,
              'has-drawer': Boolean(card.drawerType),
            }"
            :data-labo-card="card.id"
            :data-labo-acc="card.acc"
            :disabled="!inputEnabled || (!card.drawerType && card.disabled)"
            :title="card.disabledReason || card.desc"
            @click="onCardClick(card)"
          >
            <div class="lb-card-top">
              <span class="lb-card-title">
                {{ card.title }}
                <span v-if="card.tag" class="lb-tag" :class="card.tag === 'NEW' ? 'is-new' : 'is-fused'">
                  {{ card.tag }}
                </span>
              </span>
              <span class="lb-card-cost">{{ card.costText }}</span>
            </div>
            <div class="lb-card-cur">
              <span>当前：{{ card.current }}</span>
              <span class="lb-card-action">
                {{
                  card.drawerType
                    ? expandedCardId === card.id
                      ? '收起参数'
                      : '展开选项'
                    : card.disabled
                      ? card.disabledReason || '条件不足'
                      : '立即施行'
                }}
              </span>
            </div>
            <p class="lb-card-desc">{{ card.desc }}</p>
          </button>
        </div>

        <section
          v-if="expandedCard"
          class="lb-drawer"
          :data-labo-drawer="expandedCard.id"
        >
          <div class="lb-drawer-head">
            <span class="lb-sec-title">▌{{ expandedCard.title }} · 参数选择</span>
            <button
              type="button"
              class="lb-mini-pill"
              @click="expandedCardId = ''"
            >
              收起
            </button>
          </div>

          <div v-if="expandedCard.drawerType === 'options'" class="lb-opt-grid">
            <button
              v-for="(opt, idx) in expandedCard.options"
              :key="`opt-${expandedCard.id}-${idx}`"
              type="button"
              class="lb-opt-btn"
              :class="{ 'is-active': opt.active }"
              :data-labo-acc="opt.acc"
              :disabled="!inputEnabled || opt.disabled"
              :title="opt.sub || opt.label"
              @click="trigger(opt.acc, opt.disabled)"
            >
              <span class="lb-opt-main">{{ opt.label }}</span>
              <span v-if="opt.sub" class="lb-opt-sub">{{ opt.sub }}</span>
            </button>
          </div>

          <div v-else-if="expandedCard.drawerType === 'groups'" class="lb-groups">
            <div
              v-for="(grp, gIdx) in expandedCard.groups"
              :key="`grp-${expandedCard.id}-${gIdx}`"
              class="lb-group-block"
            >
              <div class="lb-group-title">{{ grp.label }}</div>
              <div class="lb-opt-grid is-compact">
                <button
                  v-for="(opt, oIdx) in grp.options"
                  :key="`gopt-${gIdx}-${oIdx}`"
                  type="button"
                  class="lb-opt-btn"
                  :class="{ 'is-active': opt.active }"
                  :data-labo-acc="opt.acc"
                  :disabled="!inputEnabled || opt.disabled"
                  @click="trigger(opt.acc, opt.disabled)"
                >
                  <span class="lb-opt-main">{{ opt.label }}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.labo-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #efe6d5;
}

.lb-top-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-radius: 5px;
  background: rgba(19, 15, 25, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.34);
}

.lb-tabs,
.lb-meta-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.lb-tab-btn {
  padding: 5px 11px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.28);
  background: rgba(31, 24, 41, 0.85);
  color: #d7ccb8;
  cursor: pointer;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  transition: all 0.14s ease;

  &:hover {
    border-color: rgba(207, 168, 107, 0.7);
    color: #fff6e5;
  }

  &.is-active {
    background: linear-gradient(135deg, rgba(114, 72, 168, 0.75), rgba(168, 122, 56, 0.45));
    border-color: #cfa86b;
    color: #fff8e6;
    font-weight: 600;
  }
}

.lb-chip {
  padding: 3px 8px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  background: rgba(28, 22, 38, 0.85);
  border: 1px solid rgba(207, 168, 107, 0.24);

  &.is-gold { color: #ffd787; }
  &.is-medal { color: #fca5a5; }
  &.is-essence { color: #d8b4fe; }
  &.is-elixir { color: #67e8f9; }
}

.lb-exit-btn {
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.45);
  background: rgba(54, 26, 36, 0.85);
  color: #ffe7d1;
  cursor: pointer;
  font-size: calc(12px * var(--era-ui-scale, 1));

  .acc {
    color: #cfa86b;
    margin-right: 4px;
    font-family: Consolas, monospace;
  }
}

.lb-notice-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  background: rgba(26, 22, 36, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.3);

  &.is-ok {
    border-color: rgba(110, 231, 183, 0.55);
    background: rgba(16, 42, 34, 0.88);
  }

  &.is-warn {
    border-color: rgba(252, 165, 165, 0.55);
    background: rgba(54, 22, 28, 0.88);
  }
}

.lb-notice-tag {
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.1);
}

.lb-main-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 10px;
}

.lb-workbench {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 5px;
  background: rgba(19, 15, 25, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.3);
  overflow-y: auto;
}

.lb-wb-head,
.lb-sec-head,
.lb-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.lb-sec-title {
  color: #ffd787;
  font-weight: 600;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
}

.lb-sec-sub {
  color: #a89bb5;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

.lb-filter-pills,
.lb-quick-row {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.lb-mini-pill,
.lb-quick-btn {
  padding: 2px 7px;
  border-radius: 3px;
  border: 1px solid rgba(207, 168, 107, 0.25);
  background: rgba(34, 27, 46, 0.85);
  color: #d7ccb8;
  cursor: pointer;
  font-size: calc(11px * var(--era-ui-scale, 1));

  &.is-active,
  &.is-current {
    border-color: #cfa86b;
    color: #ffd787;
    background: rgba(94, 62, 138, 0.45);
  }
}

.lb-subject-select {
  width: 100%;
  padding: 6px 8px;
  border-radius: 4px;
  background: #171220;
  color: #f3ead8;
  border: 1px solid rgba(207, 168, 107, 0.4);
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.lb-subject-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px;
  border-radius: 4px;
  background: rgba(28, 22, 38, 0.78);
  border: 1px solid rgba(207, 168, 107, 0.22);
}

.lb-sub-identity {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.lb-sub-no {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.lb-sub-name {
  font-weight: 700;
  font-size: calc(14px * var(--era-ui-scale, 1));
}

.lb-badge {
  padding: 1px 5px;
  border-radius: 3px;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  background: rgba(255, 255, 255, 0.08);

  &.is-love { color: #f9a8d4; border: 1px solid rgba(249, 168, 212, 0.35); }
  &.is-state { color: #93c5fd; }
}

.lb-gauges {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lb-stat-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.lb-pill {
  padding: 2px 6px;
  border-radius: 3px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  background: rgba(16, 12, 22, 0.8);
  border: 1px solid rgba(207, 168, 107, 0.2);
}

.lb-align-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.lb-kv {
  display: flex;
  justify-content: space-between;
  .k { color: #a89bb5; }
  .v { color: #f3ead8; }
}

.lb-erosion-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

.lb-erosion-head,
.lb-erosion-sub {
  display: flex;
  justify-content: space-between;
  color: #b7aac4;
}

.lb-erosion-val {
  font-weight: 700;
  &.stage-0 { color: #6ee7b7; }
  &.stage-1 { color: #fcd34d; }
  &.stage-2 { color: #fb923c; }
  &.stage-3 { color: #f87171; }
}

.lb-erosion-track {
  position: relative;
  height: 7px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.lb-erosion-fill {
  height: 100%;
  transition: width 0.2s ease;
  &.stage-0 { background: #34d399; }
  &.stage-1 { background: #fbbf24; }
  &.stage-2 { background: #f97316; }
  &.stage-3 { background: #ef4444; }
}

.lb-tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.45);
}

.lb-look-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cbbdd8;
}

.lb-cs-box {
  padding: 5px 7px;
  border-radius: 4px;
  background: rgba(88, 28, 135, 0.28);
  border: 1px solid rgba(192, 132, 252, 0.35);
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #e9d5ff;
}

.lb-retreat-tag {
  padding: 5px 7px;
  border-radius: 4px;
  background: rgba(30, 58, 138, 0.35);
  border: 1px solid rgba(147, 197, 253, 0.4);
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #bfdbfe;
}

.lb-workspace {
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-right: 2px;
}

.lb-stepper-box,
.lb-retreat-panel,
.lb-drawer {
  padding: 10px 12px;
  border-radius: 5px;
  background: rgba(22, 17, 30, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.3);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lb-stepper-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.lb-stepper-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 4px;
  background: rgba(32, 25, 44, 0.85);
  border: 1px solid rgba(207, 168, 107, 0.2);
}

.lb-stepper-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.lb-stepper-name {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 600;
}

.lb-stepper-val {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #ffd787;
  font-family: Consolas, monospace;
}

.lb-stepper-btns {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.lb-step-btn {
  padding: 4px 7px;
  border-radius: 3px;
  border: 1px solid rgba(207, 168, 107, 0.35);
  background: rgba(58, 42, 82, 0.85);
  color: #fff6e5;
  cursor: pointer;
  font-size: calc(11px * var(--era-ui-scale, 1));

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.lb-retreat-empty {
  color: #a89bb5;
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.lb-retreat-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.lb-retreat-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 9px;
  border-radius: 4px;
  background: rgba(35, 28, 50, 0.85);
  font-size: calc(12px * var(--era-ui-scale, 1));

  .lb-ret-talent { color: #d8b4fe; }
  .lb-ret-left { color: #67e8f9; }
}

.lb-card-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.lb-card {
  text-align: left;
  padding: 9px 11px;
  border-radius: 5px;
  background: rgba(24, 19, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #efe6d5;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: all 0.14s ease;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(38, 29, 54, 0.95);
  }

  &.is-expanded {
    border-color: #67e8f9;
    background: rgba(32, 34, 58, 0.95);
  }

  &.is-disabled {
    opacity: 0.52;
    cursor: not-allowed;
  }
}

.lb-card-top,
.lb-card-cur {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.lb-card-title {
  font-weight: 600;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  display: flex;
  align-items: center;
  gap: 5px;
}

.lb-tag {
  padding: 1px 5px;
  border-radius: 3px;
  font-size: calc(10px * var(--era-ui-scale, 1));
  font-weight: 700;

  &.is-new {
    background: rgba(14, 116, 144, 0.45);
    color: #67e8f9;
    border: 1px solid rgba(103, 232, 249, 0.45);
  }

  &.is-fused {
    background: rgba(107, 33, 168, 0.45);
    color: #e9d5ff;
    border: 1px solid rgba(216, 180, 254, 0.45);
  }
}

.lb-card-cost {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffd787;
  white-space: nowrap;
}

.lb-card-cur {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cbbdd8;
}

.lb-card-action {
  color: #67e8f9;
  font-weight: 600;
}

.lb-card-desc {
  margin: 0;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9e90ac;
  line-height: 1.4;
}

.lb-opt-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;

  &.is-compact {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.lb-opt-btn {
  text-align: left;
  padding: 6px 8px;
  border-radius: 4px;
  border: 1px solid rgba(207, 168, 107, 0.28);
  background: rgba(34, 26, 48, 0.9);
  color: #efe6d5;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(54, 39, 78, 0.95);
  }

  &.is-active {
    border-color: #6ee7b7;
    background: rgba(16, 56, 44, 0.78);
  }

  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
}

.lb-opt-main {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
}

.lb-opt-sub {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #a89bb5;
  line-height: 1.3;
}

.lb-groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lb-group-title {
  margin-bottom: 5px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffd787;
  font-weight: 600;
}
</style>
