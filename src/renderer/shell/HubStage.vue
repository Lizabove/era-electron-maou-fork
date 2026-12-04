<script setup>
import { computed } from 'vue';

import BannerParticles from '@/renderer/shell/BannerParticles.vue';
import TimeCostIcon from '@/renderer/shell/TimeCostIcon.vue';
import {
  getBadgeIcon,
  getHubIcon,
  getThroneBannerKey,
  SHELL_BANNERS,
  stripShellEmoji,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  hub: { type: Object, required: true },
  sidebar: { type: Object, default: null },
  inputEnabled: { type: Boolean, default: false },
  motionLevel: { type: String, default: 'full' },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action', 'open-inspect']);

const allActions = computed(() => [
  ...(props.hub?.turnActions || []),
  ...(props.hub?.manageActions || []),
  ...(props.hub?.tradeActions || []),
  ...(props.hub?.inspect || []),
  ...(props.hub?.systemActions || []),
]);

const starAcc = computed(() => Number(props.hub?.starAcc || 0));

const adviceTarget = computed(() => {
  const acc = Number(props.hub?.advice?.acc || 0);
  if (!acc) return null;
  return (
    allActions.value.find((item) => Number(item.acc) === acc) || {
      acc,
      label: `指令 ${acc}`,
      available: true,
    }
  );
});

const adviceActionLabel = computed(
  () => adviceTarget.value?.displayLabel || adviceTarget.value?.label || '',
);

const worldSummary = computed(() => props.sidebar?.world || {});
const activeBannerKey = computed(() => getThroneBannerKey(worldSummary.value));
const bannerParticleVariant = computed(() => {
  if (activeBannerKey.value === 'throne_fullmoon') return 'moon';
  if (activeBannerKey.value === 'throne_pm') return 'dusk';
  return 'dawn';
});
const THRONE_BANNER_LAYERS = [
  { key: 'throne_am', src: SHELL_BANNERS.throne_am },
  { key: 'throne_pm', src: SHELL_BANNERS.throne_pm },
  { key: 'throne_fullmoon', src: SHELL_BANNERS.throne_fullmoon },
];
const targetSummary = computed(() => props.sidebar?.target || {});
const assistantSummary = computed(() => props.sidebar?.assistant || {});
const dungeonSummary = computed(() => props.sidebar?.dungeon || {});

const hallHeadline = computed(() => {
  const target = targetSummary.value;
  const assi = assistantSummary.value;
  if (!target || target.empty) {
    if (assi && !assi.empty) {
      return `尚未指定调教目标，助手 ${assi.name} 正在王座旁候命。`;
    }
    return '尚未指定调教目标，可前往 [496] 或能力显示指派人选。';
  }
  const assiClause =
    assi && !assi.empty
      ? `，助手 ${assi.name} 在侧候命`
      : '，当前由魔王亲自上阵';
  return `当前调教目标：${target.name}${target.role ? ` (${target.role})` : ''}${assiClause}。`;
});

function isStar(acc) {
  return starAcc.value > 0 && Number(acc) === starAcc.value;
}

function isInvasionAction(item) {
  return (
    Number(item?.acc) === 104 && Number(props.hub?.heroInvasionCount || 0) > 0
  );
}

function cleanDesc(desc) {
  if (!desc) return '';
  return String(desc).split('\n')[0].trim();
}

function cleanAdviceText(text) {
  if (!text) return '';
  return String(text)
    .replace(/^\s*★?\s*露露姆(?:推荐|紧急提醒|引导)[：:]\s*/u, '')
    .trim();
}

function onActionClick(item) {
  if (!item || !item.available || !props.inputEnabled) return;
  const isGuidedModal =
    Boolean(props.hub?.advice?.isGuide) &&
    Number(props.hub?.advice?.acc) === Number(item.acc);
  if (item.modalId && !isGuidedModal) {
    emit('open-inspect', item.modalId);
    return;
  }
  emit('trigger-action', Number(item.acc));
}
</script>

<template>
  <section data-hub-stage class="hub-stage" aria-label="魔王城王座厅">
    <div class="passage-box" :data-throne-banner="activeBannerKey">
      <div class="passage-banner-bg" aria-hidden="true">
        <img
          v-for="layer in THRONE_BANNER_LAYERS"
          :key="layer.key"
          :src="layer.src"
          alt=""
          class="maou-banner-layer"
          :class="{ 'is-visible': activeBannerKey === layer.key }"
        />
        <div
          class="passage-banner-light"
          :class="`is-${bannerParticleVariant}`"
        />
        <div
          class="passage-banner-glow"
          :class="`is-${bannerParticleVariant}`"
        />
        <div class="passage-banner-mist" />
        <div class="passage-banner-scrim" />
        <BannerParticles
          :variant="bannerParticleVariant"
          :enabled="motionLevel === 'full'"
          :count="42"
          intensity="vivid"
        />
      </div>
      <div class="passage-inner">
        <div class="passage-meta-row">
          <span class="passage-tag">魔王城王座厅</span>
          <span v-if="worldSummary.dateLabel" class="passage-date">
            {{ worldSummary.dateLabel }} {{ worldSummary.periodLabel }}
            <span v-if="worldSummary.moonNote" class="moon-chip">
              {{ worldSummary.moonNote }}
            </span>
          </span>
          <span
            class="defense-chip"
            :class="{ alert: Boolean(dungeonSummary.alert) }"
          >
            <img
              v-if="dungeonSummary.alert && getBadgeIcon('alert')"
              :src="getBadgeIcon('alert')"
              alt=""
              class="defense-alert-icon"
            />
            <span>{{ stripShellEmoji(dungeonSummary.status) || '迷宫防线巡检中' }}</span>
          </span>
        </div>
        <p class="passage-line">
          幽暗的高窗之下，王座厅的烛火微微摇曳。{{ hallHeadline }}
        </p>
      </div>
    </div>

    <div
      v-if="hub?.advice?.text"
      class="advisor-strip"
      :class="{
        'is-urgent': Boolean(hub.advice.urgent),
        'is-guide': Boolean(hub.advice.isGuide),
      }"
    >
      <div class="advisor-body">
        <span class="advisor-star">★</span>
        <span class="advisor-label">
          {{
            hub.advice.isGuide
              ? '露露姆引导：'
              : hub.advice.urgent
                ? '露露姆紧急提醒：'
                : '露露姆推荐：'
          }}
        </span>
        <span class="advisor-text">{{ cleanAdviceText(hub.advice.text) }}</span>
      </div>
      <button
        v-if="adviceTarget"
        type="button"
        class="adv-jump-btn"
        :disabled="!inputEnabled || !adviceTarget.available"
        @click="onActionClick(adviceTarget)"
      >
        <span class="acc">[{{ adviceTarget.acc }}]</span>
        前往{{ adviceActionLabel }}
      </button>
    </div>

    <div class="actions-wrap">
      <section class="action-group" data-hub-group="inspect">
        <h2 class="sec-title">
          <span class="sec-dot is-inspect" />
          情报与城务卷宗
        </h2>
        <div class="inspect-grid">
          <button
            v-for="item in hub.inspect || []"
            :key="`inspect-${item.acc}`"
            type="button"
            class="cmd-btn is-inspect is-compact maou-sheen-btn"
            :data-inspect-acc="item.acc"
            :class="{
              'is-star': isStar(item.acc),
              'is-disabled': !item.available,
            }"
            :disabled="!inputEnabled || !item.available"
            :title="item.desc || item.displayLabel || item.label"
            @click="onActionClick(item)"
          >
            <span class="cmd-top">
              <span class="cmd-inner">
                <img
                  v-if="getHubIcon(item.acc)"
                  :src="getHubIcon(item.acc)"
                  alt=""
                  class="hub-btn-icon is-sm"
                />
                <span class="acc">[{{ item.acc }}]</span>
                <span class="cmd-name">
                  {{ item.displayLabel || item.label }}
                </span>
              </span>
              <span v-if="isStar(item.acc)" class="mini-star">★</span>
              <span v-else-if="item.badge" class="inspect-badge">
                {{ item.badge }}
              </span>
            </span>
          </button>
        </div>
      </section>

      <section class="action-group" data-hub-group="turn">
        <h2 class="sec-title">
          <span class="sec-dot is-turn" />
          <span>主要行动</span>
          <TimeCostIcon data-tooltip-only="true" tooltip="消耗半日时段" />
        </h2>
        <div class="turn-grid">
          <button
            v-for="item in hub.turnActions || []"
            :key="`turn-${item.acc}`"
            type="button"
            class="rpg-card maou-sheen-btn"
            :class="{
              'is-star': isStar(item.acc),
              'is-disabled': !item.available,
            }"
            :disabled="!inputEnabled || !item.available"
            :title="item.desc || item.label"
            @click="onActionClick(item)"
          >
            <img
              v-if="getHubIcon(item.acc)"
              :src="getHubIcon(item.acc)"
              alt=""
              class="hub-btn-icon is-lg"
            />
            <span class="rpg-body">
              <span class="rpg-top">
                <span class="cmd-title">
                  <span class="acc">[{{ item.acc }}]</span>
                  {{ item.label }}
                </span>
                <span class="rpg-badges">
                  <span v-if="isStar(item.acc)" class="badge-star">★</span>
                  <TimeCostIcon tooltip="消耗一个半日时段" />
                </span>
              </span>
              <span v-if="item.desc" class="cmd-desc">
                {{ cleanDesc(item.desc) }}
              </span>
            </span>
          </button>
        </div>
      </section>

      <div class="sub-groups">
        <section class="action-group" data-hub-group="manage">
          <h2 class="sec-title">
            <span class="sec-dot is-manage" />
            部下与俘虏整备
          </h2>
          <div class="cmd-grid">
            <button
              v-for="item in hub.manageActions || []"
              :key="`manage-${item.acc}`"
              type="button"
              class="cmd-btn is-manage is-compact maou-sheen-btn"
              :class="{
                'is-star': isStar(item.acc),
                'is-invasion': isInvasionAction(item),
                'is-disabled': !item.available,
              }"
              :disabled="!inputEnabled || !item.available"
              :title="item.desc || item.label"
              @click="onActionClick(item)"
            >
              <span class="cmd-top">
                <span class="cmd-inner">
                  <img
                    v-if="getHubIcon(item.acc)"
                    :src="getHubIcon(item.acc)"
                    alt=""
                    class="hub-btn-icon is-md"
                  />
                  <span class="acc">[{{ item.acc }}]</span>
                  <span class="cmd-name">{{ item.label }}</span>
                </span>
                <span v-if="isInvasionAction(item)" class="badge-alert">
                  入侵 {{ hub.heroInvasionCount }}
                </span>
                <span v-else-if="isStar(item.acc)" class="mini-star">★</span>
              </span>
            </button>
          </div>
        </section>

        <section class="action-group" data-hub-group="trade">
          <h2 class="sec-title">
            <span class="sec-dot is-trade" />
            商贸与领地经营
          </h2>
          <div class="cmd-grid">
            <button
              v-for="item in hub.tradeActions || []"
              :key="`trade-${item.acc}`"
              type="button"
              class="cmd-btn is-trade is-compact maou-sheen-btn"
              :class="{
                'is-star': isStar(item.acc),
                'is-disabled': !item.available,
              }"
              :disabled="!inputEnabled || !item.available"
              :title="item.desc || item.label"
              @click="onActionClick(item)"
            >
              <span class="cmd-top">
                <span class="cmd-inner">
                  <img
                    v-if="getHubIcon(item.acc)"
                    :src="getHubIcon(item.acc)"
                    alt=""
                    class="hub-btn-icon is-md"
                  />
                  <span class="acc">[{{ item.acc }}]</span>
                  <span class="cmd-name">{{ item.label }}</span>
                </span>
                <span v-if="isStar(item.acc)" class="mini-star">★</span>
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.hub-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: clamp(10px, 1.4vh, 16px);
}

.passage-box {
  position: relative;
  overflow: hidden;
  background: rgba(16, 13, 22, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.42);
  border-left: 3px solid #cfa86b;
  border-radius: 7px;
  padding: 18px 22px;
  min-height: 150px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.46);
}

.passage-box .maou-banner-layer {
  object-position: center 36%;
}

.passage-banner-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.passage-banner-light {
  position: absolute;
  inset: -24% -18%;
  z-index: 1;
  pointer-events: none;
  opacity: 0.48;
  mix-blend-mode: screen;
  background: linear-gradient(
    114deg,
    transparent 10%,
    rgba(248, 214, 146, 0.24) 24%,
    transparent 38%,
    rgba(241, 205, 134, 0.16) 54%,
    transparent 68%,
    rgba(255, 226, 164, 0.2) 82%,
    transparent 94%
  );
  will-change: transform, opacity;

  &.is-dusk {
    background: linear-gradient(
      114deg,
      transparent 10%,
      rgba(255, 166, 92, 0.26) 24%,
      transparent 38%,
      rgba(236, 108, 68, 0.2) 56%,
      transparent 70%,
      rgba(255, 198, 122, 0.22) 84%,
      transparent 95%
    );
  }

  &.is-moon {
    background: linear-gradient(
      114deg,
      transparent 10%,
      rgba(196, 174, 255, 0.28) 25%,
      transparent 40%,
      rgba(142, 126, 232, 0.2) 56%,
      transparent 72%,
      rgba(232, 218, 255, 0.22) 85%,
      transparent 95%
    );
  }
}

.passage-banner-glow {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  mix-blend-mode: screen;
  background:
    radial-gradient(
      ellipse 34% 78% at 14% 72%,
      rgba(246, 186, 98, 0.28) 0%,
      transparent 72%
    ),
    radial-gradient(
      ellipse 38% 82% at 86% 64%,
      rgba(240, 176, 88, 0.34) 0%,
      transparent 74%
    );
  will-change: opacity, transform;

  &.is-dusk {
    background:
      radial-gradient(
        ellipse 36% 82% at 14% 74%,
        rgba(255, 138, 72, 0.34) 0%,
        transparent 72%
      ),
      radial-gradient(
        ellipse 40% 85% at 86% 64%,
        rgba(246, 114, 62, 0.38) 0%,
        transparent 74%
      );
  }

  &.is-moon {
    background:
      radial-gradient(
        ellipse 36% 80% at 16% 68%,
        rgba(182, 158, 255, 0.3) 0%,
        transparent 72%
      ),
      radial-gradient(
        ellipse 42% 86% at 84% 58%,
        rgba(206, 184, 255, 0.34) 0%,
        transparent 74%
      );
  }
}

.passage-banner-mist {
  position: absolute;
  left: -12%;
  right: -12%;
  bottom: -14%;
  height: 58%;
  z-index: 2;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse 42% 64% at 28% 86%,
      rgba(218, 198, 176, 0.14) 0%,
      transparent 70%
    ),
    radial-gradient(
      ellipse 48% 68% at 74% 88%,
      rgba(176, 156, 214, 0.14) 0%,
      transparent 72%
    );
  will-change: transform, opacity;
}

.passage-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(13, 10, 18, 0.82) 0%,
    rgba(14, 11, 20, 0.44) 56%,
    rgba(13, 10, 18, 0.2) 100%
  );
  z-index: 2;
}

.passage-inner {
  position: relative;
  z-index: 4;
}

.cmd-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.hub-btn-icon {
  flex: none;
  border-radius: 4px;
  object-fit: cover;
  border: 1px solid rgba(207, 168, 107, 0.58);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
  pointer-events: none;

  &.is-lg {
    width: 40px;
    height: 40px;
    border-radius: 5px;
    border-color: rgba(241, 211, 153, 0.65);
  }

  &.is-md {
    width: 26px;
    height: 26px;
    margin-right: 7px;
  }

  &.is-sm {
    width: 22px;
    height: 22px;
    margin-right: 6px;
  }
}

.rpg-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.passage-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 8px;
}

.passage-tag {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
  letter-spacing: 0.8px;
}

.passage-date {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.moon-chip {
  color: #ffe680;
  margin-left: 4px;
}

.defense-chip {
  margin-left: auto;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(140, 227, 184, 0.08);
  border: 1px solid rgba(140, 227, 184, 0.2);
  color: #a7d9be;

  &.alert {
    background: rgba(184, 66, 82, 0.2);
    border-color: rgba(226, 92, 108, 0.5);
    color: #ffc2c8;
  }
}

.passage-line {
  margin: 0;
  font-size: calc(14.5px * var(--era-ui-scale, 1));
  line-height: 1.72;
  color: #ece5df;
}

.advisor-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px;
  border-radius: 5px;
  background: rgba(34, 25, 22, 0.84);
  border: 1px solid rgba(228, 178, 92, 0.36);
  border-left: 3px solid #f0be67;

  &.is-urgent {
    background: rgba(46, 22, 24, 0.86);
    border-color: rgba(242, 136, 92, 0.52);
    border-left-color: #ff9c6e;
  }
}

.advisor-body {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px;
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.55;
  color: #f3e8d6;
  min-width: 0;
}

.advisor-star {
  color: #ffe285;
  font-weight: 700;
}

.advisor-label {
  color: #f1d399;
  font-weight: 600;
}

.advisor-text {
  color: #e8ded3;
}

.adv-jump-btn {
  flex: none;
  background: rgba(207, 168, 107, 0.14);
  border: 1px solid rgba(207, 168, 107, 0.5);
  border-radius: 4px;
  padding: 5px 11px;
  color: #f5dcb0;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.25);
    border-color: rgba(241, 211, 153, 0.8);
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.actions-wrap {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 18px;
}

.action-group {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.sec-title {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  letter-spacing: 0.5px;
  color: #c8bdb4;
}

.sec-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;

  &.is-turn {
    background: #e38b4f;
  }

  &.is-manage {
    background: #4ec98b;
  }

  &.is-trade {
    background: #6da9e8;
  }

  &.is-inspect {
    background: #c59bff;
  }
}

.turn-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 11px;
}

.rpg-card {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 11px;
  min-height: 82px;
  padding: 11px 14px;
  text-align: left;
  font-family: inherit;
  border-radius: 5px;
  background: rgba(23, 19, 29, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-left: 3px solid #e38b4f;
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover:not(:disabled) {
    background: rgba(34, 27, 42, 0.94);
    border-color: rgba(227, 139, 79, 0.55);
    transform: translateY(-1px);
  }

  &.is-star {
    border-color: rgba(241, 211, 153, 0.45);
    border-left-color: #f0be67;
    background: rgba(38, 28, 26, 0.88);
  }

  &.is-disabled,
  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
    transform: none;
  }
}

.rpg-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.rpg-badges {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
}

.cmd-title {
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f4ece5;
}

.badge-star {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 0 5px;
  border-radius: 3px;
  background: rgba(240, 190, 103, 0.2);
  border: 1px solid rgba(240, 190, 103, 0.55);
  color: #ffe399;
}

.cmd-desc {
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.5;
  color: #b4a79d;
}

.sub-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.cmd-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.inspect-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;

  .cmd-btn {
    min-height: 44px;
  }
}

.cmd-btn {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 6px;
  min-height: 44px;
  padding: 9px 12px;
  text-align: left;
  font-family: inherit;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  border-radius: 4px;
  background: rgba(21, 18, 27, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.14s ease;

  &.is-manage {
    border-left: 3px solid #4ec98b;
  }

  &.is-trade {
    border-left: 3px solid #6da9e8;
  }

  &.is-inspect {
    border-left: 3px solid #c59bff;
  }

  &.is-star {
    border-color: rgba(241, 211, 153, 0.5);
    background: rgba(37, 29, 26, 0.86);
  }

  &.is-invasion {
    border-color: rgba(226, 92, 108, 0.65);
    border-left-color: #ff6e84;
    background: rgba(58, 22, 30, 0.86);
    color: #ffdce2;
  }

  &:hover:not(:disabled) {
    background: rgba(34, 29, 43, 0.94);
    border-color: rgba(207, 168, 107, 0.48);
  }

  &.is-disabled,
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.cmd-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.cmd-sub {
  font-size: calc(12px * var(--era-ui-scale, 1));
  line-height: 1.45;
  color: #a99d96;
  white-space: normal;
  overflow-wrap: anywhere;
}

.inspect-badge {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  padding: 0 5px;
  border-radius: 3px;
  background: rgba(197, 155, 255, 0.12);
  border: 1px solid rgba(197, 155, 255, 0.3);
  color: #dfc6ff;
  flex: none;
}

.cmd-inner {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.cmd-name {
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.acc {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 4px;
  flex: none;
}

.mini-star {
  color: #ffe285;
  font-size: calc(12px * var(--era-ui-scale, 1));
  flex: none;
}

.badge-alert {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(226, 92, 108, 0.25);
  border: 1px solid rgba(226, 92, 108, 0.6);
  color: #ffd0d7;
  flex: none;
}

@media (max-width: 1320px) {
  .turn-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sub-groups {
    grid-template-columns: 1fr;
  }

  .inspect-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-height: 800px) {
  .hub-stage {
    gap: 10px;
    padding: 4px 2px 6px;
  }

  .actions-wrap {
    gap: 11px;
  }

  .action-group {
    gap: 6px;
  }

  .rpg-card {
    min-height: 0;
    padding: 10px 12px;
    gap: 5px;
  }

  .cmd-btn {
    min-height: 0;
    padding: 8px 10px;
    gap: 4px;
  }

  .inspect-grid .cmd-btn {
    min-height: 0;
  }
}

@media (max-width: 720px) {
  .turn-grid,
  .cmd-grid,
  .inspect-grid {
    grid-template-columns: 1fr;
  }

  .advisor-strip {
    flex-direction: column;
    align-items: flex-start;
  }
}

.defense-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.defense-alert-icon {
  width: 15px;
  height: 15px;
  border-radius: 2px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.inspect-grid .cmd-btn {
  padding: 8px 9px;
}

.inspect-grid .cmd-name {
  white-space: nowrap;
}

.passage-line {
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.92);
}

@media (max-height: 800px) {
  .passage-box {
    min-height: 118px;
    padding: 13px 16px;
  }
}
</style>
