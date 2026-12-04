<script setup>
import { computed } from 'vue';

import BannerParticles from '@/renderer/shell/BannerParticles.vue';
import { TITLE_ASSETS } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  titleData: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
  motionLevel: { type: String, default: 'full' },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const actions = computed(() => props.titleData?.actions || []);

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-title-stage
    class="title-stage"
    aria-label="era_maou Redux 标题画面"
    @click.stop
  >
    <div class="ts-backdrop" aria-hidden="true">
      <img :src="TITLE_ASSETS.kv" alt="" class="ts-kv-img" />
      <div class="ts-scrim" />
      <BannerParticles
        v-if="motionLevel !== 'off'"
        preset="bloodmoon"
        :motion-level="motionLevel"
      />
    </div>

    <div class="ts-foreground">
      <div class="ts-brand-col">
        <div class="ts-logo-wrap">
          <img
            :src="TITLE_ASSETS.logo"
            alt="era_maou / Redux"
            class="ts-logo-img"
            data-title-logo
          />
        </div>

        <div class="ts-meta-row">
          <span v-if="titleData.versionText" class="ts-meta-pill is-ver">
            Ver {{ titleData.versionText }}
          </span>
          <span v-if="titleData.author" class="ts-meta-pill">
            {{ titleData.author }}
          </span>
          <span v-if="titleData.hasClearSave" class="ts-meta-pill is-ngp">
            已有一周目通关档
          </span>
        </div>

        <p v-if="titleData.info" class="ts-info-line">
          {{ titleData.info }}
        </p>

        <nav class="ts-menu" aria-label="标题主菜单">
          <button
            v-for="act in actions"
            :key="`title-act-${act.acc}`"
            type="button"
            class="ts-menu-btn maou-sheen-btn"
            :class="{
              'is-primary': Boolean(act.primary),
              'is-accent': Boolean(act.accent),
            }"
            :data-title-acc="act.acc"
            :disabled="!inputEnabled || Boolean(act.disabled)"
            :title="act.tooltip || act.label"
            @click="trigger(act.acc, Boolean(act.disabled))"
          >
            <span class="ts-btn-acc">[{{ act.acc }}]</span>
            <span class="ts-btn-label">{{ act.label }}</span>
            <span v-if="act.sub" class="ts-btn-sub">{{ act.sub }}</span>
          </button>
        </nav>

        <footer class="ts-credits">
          {{ titleData.credits || '音楽：魔王魂（森田交一） / maou.audio' }}
        </footer>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.title-stage {
  position: relative;
  flex: 1;
  min-height: 520px;
  display: flex;
  align-items: stretch;
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.34);
  background: #0b0810;
  color: #f2e8d6;
}

.ts-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.ts-kv-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 68% center;
  filter: contrast(1.04) saturate(1.05);
}

.ts-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(9, 7, 14, 0.92) 0%,
    rgba(11, 8, 17, 0.78) 42%,
    rgba(12, 8, 18, 0.24) 74%,
    rgba(9, 7, 14, 0.45) 100%
  );
}

.ts-foreground {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  align-items: center;
  padding: 36px 44px;

  @media (max-width: 780px) {
    padding: 24px 20px;
  }
}

.ts-brand-col {
  width: min(500px, 100%);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ts-logo-wrap {
  display: flex;
  align-items: center;
  margin-bottom: 2px;
}

.ts-logo-img {
  width: min(440px, 100%);
  height: auto;
  display: block;
  filter: drop-shadow(0 8px 22px rgba(0, 0, 0, 0.82))
    drop-shadow(0 0 18px rgba(196, 56, 56, 0.24));
}

.ts-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ts-meta-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #d7cab4;
  border: 1px solid rgba(212, 168, 83, 0.28);
  background: rgba(18, 14, 24, 0.76);

  &.is-ver {
    color: #f6d88d;
    border-color: rgba(243, 210, 133, 0.5);
  }

  &.is-ngp {
    color: #ffccd6;
    border-color: rgba(226, 98, 122, 0.52);
    background: rgba(98, 22, 38, 0.6);
  }
}

.ts-info-line {
  margin: 0;
  font-size: 13px;
  color: #bfb3c9;
  line-height: 1.5;
}

.ts-menu {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 6px;
}

.ts-menu-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(360px, 100%);
  padding: 12px 18px;
  border: 1px solid rgba(212, 168, 83, 0.36);
  border-radius: 9px;
  background: linear-gradient(
    90deg,
    rgba(28, 20, 34, 0.9),
    rgba(18, 14, 24, 0.76)
  );
  color: #f5ebd8;
  font-size: 15px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;

  &:hover:not(:disabled) {
    transform: translateX(4px);
    border-color: #f3d285;
    box-shadow: 0 4px 16px rgba(212, 168, 83, 0.2);
  }

  &.is-primary {
    border-color: rgba(243, 210, 133, 0.68);
    background: linear-gradient(
      90deg,
      rgba(132, 34, 46, 0.78),
      rgba(56, 26, 36, 0.82)
    );
    color: #fff3d6;
  }

  &.is-accent {
    border-color: rgba(166, 138, 232, 0.46);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.ts-btn-acc {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  color: #e2bd73;
}

.ts-btn-label {
  flex: 1;
}

.ts-btn-sub {
  font-size: 12px;
  font-weight: 500;
  color: #cabda8;
}

.ts-credits {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(210, 198, 182, 0.68);
}
</style>
