<script setup>
import { computed } from 'vue';

import { getSanctumCardArt } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  sanctum: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const cards = computed(() => props.sanctum?.cards || []);

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-inner-sanctum-stage
    class="sanctum-stage"
    aria-label="审讯与内殿总枢"
    @click.stop
  >
    <header class="is-top-bar">
      <div class="is-title-group">
        <span class="is-badge-crown">审讯与内殿总枢</span>
        <span class="is-chip is-gold">金币：{{ sanctum.gold || '0 G' }}</span>
        <span class="is-chip">
          魔王体力 {{ sanctum.maouHp || '0/0' }}
        </span>
        <span class="is-chip">
          魔王气力 {{ sanctum.maouMp || '0/0' }}
        </span>
      </div>
      <button
        type="button"
        class="is-btn is-exit"
        data-sanctum-acc="999"
        :disabled="!inputEnabled"
        @click="trigger(999)"
      >
        <span class="acc">[999]</span>返回据点
      </button>
    </header>

    <div class="is-rule-strip">
      本页集中列出消耗 1 个半日时段的专项行动，浏览与取消不占时段。
    </div>

    <div class="is-card-grid">
      <button
        v-for="card in cards"
        :key="`sanctum-${card.acc}`"
        type="button"
        class="is-card maou-sheen-btn"
        :class="[
          card.tone ? `tone-${card.tone}` : '',
          { 'is-empty-count': card.count === 0 },
        ]"
        :data-sanctum-acc="card.acc"
        :disabled="!inputEnabled || Boolean(card.disabled)"
        :title="card.tooltip || card.title"
        @click="trigger(card.acc, Boolean(card.disabled))"
      >
        <div v-if="getSanctumCardArt(card.acc)" class="is-card-art">
          <img
            :src="getSanctumCardArt(card.acc)"
            alt=""
            class="is-card-art-img"
            loading="lazy"
          />
          <div class="is-card-art-scrim" />
          <div class="is-card-art-badges">
            <span class="is-cost-tag" :class="{ 'is-free': !card.costsTurn }">
              {{ card.costsTurn ? '耗 1 半日' : '不占时段' }}
            </span>
            <span v-if="card.badge" class="is-count-pill">
              {{ card.badge }}
            </span>
          </div>
        </div>
        <div v-else class="is-card-top">
          <span class="is-cost-tag" :class="{ 'is-free': !card.costsTurn }">
            {{ card.costsTurn ? '耗 1 半日' : '不占时段' }}
          </span>
          <span v-if="card.badge" class="is-count-pill">
            {{ card.badge }}
          </span>
        </div>

        <div class="is-card-body">
          <h3 class="is-card-title">
            <span class="acc">[{{ card.acc }}]</span>{{ card.title }}
          </h3>
          <p class="is-card-desc">{{ card.summary }}</p>
        </div>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.sanctum-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 20px 24px;
  color: #efe5d4;
}

.is-top-bar {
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
    rgba(30, 18, 30, 0.94),
    rgba(16, 12, 22, 0.96)
  );
}

.is-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.is-badge-crown {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  color: #1c130a;
  background: linear-gradient(135deg, #f3d285, #c89236);
}

.is-chip {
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
}

.is-rule-strip {
  flex: none;
  padding: 9px 14px;
  border: 1px solid rgba(212, 168, 83, 0.24);
  border-radius: 8px;
  background: rgba(22, 17, 28, 0.78);
  font-size: 13px;
  color: #c6b9cf;
}

.is-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.is-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  overflow: hidden;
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

  &.tone-crimson {
    border-color: rgba(220, 102, 118, 0.44);
  }

  &.tone-rose {
    border-color: rgba(235, 132, 198, 0.44);
  }

  &.tone-gold {
    border-color: rgba(243, 206, 110, 0.56);
  }

  &.tone-arcane {
    border-color: rgba(146, 174, 248, 0.44);
  }

  &.is-empty-count {
    opacity: 0.78;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.is-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.is-cost-tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #ffd089;
  background: rgba(176, 112, 34, 0.28);
  border: 1px solid rgba(243, 196, 102, 0.36);

  &.is-free {
    color: #9ee8ff;
    background: rgba(44, 112, 156, 0.28);
    border-color: rgba(136, 212, 255, 0.36);
  }
}

.is-count-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #f6e7c6;
  background: rgba(255, 255, 255, 0.09);
}

.is-card-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #fff3d8;
}

.is-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: #b8acc4;
}

.is-btn {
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

  &.is-exit {
    border-color: rgba(214, 108, 108, 0.45);
    color: #ffd3d3;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.acc {
  margin-right: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #d8b26a;
}

.is-card-art {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #120d18;
}

.is-card-art-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.25s ease;
}

.is-card:hover:not(:disabled) .is-card-art-img {
  transform: scale(1.04);
}

.is-card-art-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(12, 9, 18, 0.12) 0%,
    rgba(16, 12, 22, 0.35) 55%,
    rgba(20, 15, 26, 0.94) 100%
  );
}

.is-card-art-badges {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.is-card-top {
  padding: 14px 16px 0;
}

.is-card-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 16px 15px;
}
</style>
