<script setup>
import { computed } from 'vue';

import { getSubpageBanner } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  infra: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const bannerSrc = computed(() => getSubpageBanner('dungeon'));
const quickLinks = computed(() => props.infra?.quickLinks || []);
const facilityCards = computed(() => props.infra?.facilities || []);
const exhibits = computed(() => props.infra?.exhibits || []);
const guardCount = computed(() => Number(props.infra?.guardCount || 0));
const exhibitTotal = computed(() => Number(props.infra?.exhibitTotal || 0));
const farmCount = computed(() => Number(props.infra?.farmCount || 0));
const videoCount = computed(() => Number(props.infra?.videoCount || 0));

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-infrastructure-stage
    class="infra-stage"
    aria-label="地下城设施与设备"
    @click.stop
  >
    <div v-if="bannerSrc" class="inf-banner">
      <img :src="bannerSrc" alt="" class="inf-banner-img" />
      <div class="inf-banner-scrim" />
      <div class="inf-banner-overlay">
        <span class="inf-badge-crown">地下城设施与设备</span>
        <span class="inf-banner-sub">领地工坊 / 人类牧场 / 地下城博物馆 / 影像棚</span>
      </div>
    </div>

    <header class="inf-top-bar">
      <div class="inf-chip-group">
        <span class="inf-chip is-gold">金币：{{ infra.gold || '0 G' }}</span>
        <span class="inf-chip" :class="{ 'is-warn': guardCount === 0 }">
          待机护卫 {{ guardCount }} 人
        </span>
        <span class="inf-chip">馆藏展品 {{ exhibitTotal }} 件</span>
        <span class="inf-chip">肉便器 {{ farmCount }} 台</span>
        <span class="inf-chip">影像水晶球 {{ videoCount }} 部</span>
      </div>
      <button
        type="button"
        class="inf-btn is-exit"
        data-infra-acc="100"
        :disabled="!inputEnabled"
        title="离开设施与设备巡视菜单并返回魔王城据点。"
        @click="trigger(100)"
      >
        <span class="acc">[100]</span>返回据点
      </button>
    </header>

    <div v-if="guardCount === 0" class="inf-warn-strip">
      当前没有待机部下护卫，巡视人类牧场、博物馆或影像棚前需至少留 1 名待机部下。
    </div>

    <div class="inf-section">
      <div class="inf-section-head">
        <h3 class="inf-section-title">领地工坊与宝库</h3>
        <span class="inf-section-note">不占半日时段</span>
      </div>
      <div class="inf-two-col">
        <button
          v-for="item in quickLinks"
          :key="`ql-${item.acc}`"
          type="button"
          class="inf-card maou-sheen-btn tone-gold"
          :data-infra-acc="item.acc"
          :disabled="!inputEnabled"
          :title="item.tooltip || item.title"
          @click="trigger(item.acc)"
        >
          <div class="inf-card-top">
            <span class="inf-card-title">
              <span class="acc">[{{ item.acc }}]</span>{{ item.title }}
            </span>
            <span v-if="item.badge" class="inf-pill is-free">{{ item.badge }}</span>
          </div>
          <p class="inf-card-desc">{{ item.summary }}</p>
        </button>
      </div>
    </div>

    <div class="inf-section">
      <div class="inf-section-head">
        <h3 class="inf-section-title">人类牧场与影像棚</h3>
        <span class="inf-section-note">设施巡视与设定</span>
      </div>
      <div class="inf-two-col">
        <button
          v-for="item in facilityCards"
          :key="`fac-${item.acc}`"
          type="button"
          class="inf-card maou-sheen-btn"
          :class="[
            item.tone ? `tone-${item.tone}` : '',
            { 'is-empty': Number(item.count || 0) === 0 },
          ]"
          :data-infra-acc="item.acc"
          :disabled="!inputEnabled"
          :title="item.tooltip || item.title"
          @click="trigger(item.acc)"
        >
          <div class="inf-card-top">
            <span class="inf-card-title">
              <span class="acc">[{{ item.acc }}]</span>{{ item.title }}
            </span>
            <span v-if="item.badge" class="inf-pill">{{ item.badge }}</span>
          </div>
          <p class="inf-card-desc">{{ item.summary }}</p>
          <div v-if="item.meta" class="inf-card-meta">{{ item.meta }}</div>
        </button>
      </div>
    </div>

    <div class="inf-section">
      <div class="inf-section-head">
        <h3 class="inf-section-title">地下城博物馆</h3>
        <button
          type="button"
          class="inf-btn is-overview"
          data-infra-acc="50"
          :disabled="!inputEnabled"
          title="查看地下城博物馆所有已陈列展品的总览情况（需至少 1 名待机部下护卫）。"
          @click="trigger(50)"
        >
          <span class="acc">[50]</span>全部展品总览（{{ exhibitTotal }} 件）
        </button>
      </div>
      <div class="inf-exhibit-grid">
        <button
          v-for="ex in exhibits"
          :key="`ex-${ex.acc}`"
          type="button"
          class="inf-exhibit-card maou-sheen-btn"
          :class="{ 'is-empty': Number(ex.count || 0) === 0 }"
          :data-infra-acc="ex.acc"
          :disabled="!inputEnabled"
          :title="ex.tooltip || ex.name"
          @click="trigger(ex.acc)"
        >
          <span class="inf-exhibit-name">
            <span class="acc">[{{ ex.acc }}]</span>{{ ex.name }}
          </span>
          <span class="inf-exhibit-count">
            {{ ex.count }} {{ ex.unit || '件' }}
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.infra-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 20px 24px;
  color: #efe5d4;
}

.inf-banner {
  flex: none;
  position: relative;
  height: 112px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(212, 168, 83, 0.36);
}

.inf-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 45%;
  display: block;
}

.inf-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(12, 9, 18, 0.88) 0%,
    rgba(12, 9, 18, 0.56) 55%,
    rgba(12, 9, 18, 0.25) 100%
  );
}

.inf-banner-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 14px 20px;
}

.inf-badge-crown {
  align-self: flex-start;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  color: #1c130a;
  background: linear-gradient(135deg, #f3d285, #c89236);
}

.inf-banner-sub {
  font-size: 13px;
  color: #d9cbb6;
}

.inf-top-bar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border: 1px solid rgba(212, 168, 83, 0.32);
  border-radius: 10px;
  background: linear-gradient(
    135deg,
    rgba(30, 18, 30, 0.94),
    rgba(16, 12, 22, 0.96)
  );
}

.inf-chip-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.inf-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #e6dac6;

  &.is-gold {
    color: #ffd787;
    border-color: rgba(243, 210, 133, 0.4);
  }

  &.is-warn {
    color: #ffb4a2;
    border-color: rgba(235, 110, 110, 0.5);
    background: rgba(120, 28, 34, 0.35);
  }
}

.inf-warn-strip {
  padding: 9px 14px;
  border: 1px solid rgba(243, 182, 92, 0.42);
  border-radius: 8px;
  background: rgba(74, 44, 18, 0.42);
  font-size: 13px;
  color: #ffd596;
}

.inf-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.inf-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inf-section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #f3d285;
}

.inf-section-note {
  font-size: 12px;
  color: #b7a8c2;
}

.inf-two-col {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 12px;
}

.inf-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  text-align: left;
  border: 1px solid rgba(212, 168, 83, 0.32);
  border-radius: 10px;
  background: linear-gradient(
    160deg,
    rgba(36, 24, 40, 0.92),
    rgba(20, 15, 26, 0.95)
  );
  color: #f4ebd8;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    border-color: #f3d285;
  }

  &.tone-gold {
    border-color: rgba(243, 206, 110, 0.5);
  }

  &.tone-crimson {
    border-color: rgba(220, 102, 118, 0.44);
  }

  &.tone-arcane {
    border-color: rgba(146, 174, 248, 0.44);
  }

  &.is-empty {
    opacity: 0.78;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.inf-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inf-card-title {
  font-size: 15px;
  font-weight: 700;
  color: #f6ebd6;
}

.inf-card-desc {
  margin: 0;
  font-size: 13px;
  color: #cbbcd5;
  line-height: 1.5;
}

.inf-card-meta {
  font-size: 12px;
  color: #f0c97a;
}

.inf-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #f4dfad;
  background: rgba(212, 168, 83, 0.18);
  border: 1px solid rgba(212, 168, 83, 0.34);

  &.is-free {
    color: #9ee8ff;
    background: rgba(44, 112, 156, 0.28);
    border-color: rgba(136, 212, 255, 0.36);
  }
}

.inf-exhibit-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 10px;
}

.inf-exhibit-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  border-radius: 9px;
  background: rgba(28, 19, 34, 0.9);
  color: #f2e7d2;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    border-color: #f3d285;
  }

  &.is-empty {
    opacity: 0.72;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.inf-exhibit-name {
  font-weight: 600;
}

.inf-exhibit-count {
  font-size: 12px;
  color: #e6c67c;
  white-space: nowrap;
}

.inf-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.42);
  background: rgba(44, 30, 50, 0.9);
  color: #f5e9d3;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;

  &:hover:not(:disabled) {
    border-color: #f3d285;
    background: rgba(66, 44, 72, 0.95);
  }

  &.is-exit {
    border-color: rgba(226, 134, 146, 0.48);
    background: rgba(74, 26, 36, 0.75);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.acc {
  margin-right: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: #f0c97a;
}
</style>
