<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

import BannerParticles from '@/renderer/shell/BannerParticles.vue';
import GaugeBar from '@/renderer/shell/GaugeBar.vue';
import {
  getBadgeIcon,
  getBattleIcon,
  getExpeditionBanner,
  SHELL_BANNERS,
  stripShellEmoji,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  battle: { type: Object, required: true },
  motionLevel: { type: String, default: 'full' },
  expeditionStage: { type: Number, default: 0 },
  canSkip: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['skip-battle']);

const battleBgSrc = computed(
  () =>
    getExpeditionBanner(props.expeditionStage) ||
    SHELL_BANNERS.battle_bloodmoon,
);
const strikeIcon = getBattleIcon('strike');
const shieldIcon = getBattleIcon('shield');
const actBadgeIcon = getBadgeIcon('act');
const hitBadgeIcon = getBadgeIcon('hit');

function formatTagLabel(tag) {
  return stripShellEmoji(tag);
}

const isShaking = ref(false);
const isVignetteFlash = ref(false);
let shakeTimer = null;
let vignetteTimer = null;

function hasHitSignal(b) {
  if (!b) return false;
  if (b.left?.isHit || Number(b.left?.hpDelta || 0) < 0) return true;
  if (b.right?.isHit || Number(b.right?.hpDelta || 0) < 0) return true;
  if (Array.isArray(b.monsters)) {
    return b.monsters.some((m) => Number(m?.hpDelta || 0) < 0);
  }
  return false;
}

function triggerHitFx() {
  if (props.motionLevel === 'off') return;
  if (shakeTimer) clearTimeout(shakeTimer);
  if (vignetteTimer) clearTimeout(vignetteTimer);
  isShaking.value = true;
  isVignetteFlash.value = true;
  shakeTimer = setTimeout(() => {
    shakeTimer = null;
    isShaking.value = false;
  }, 180);
  vignetteTimer = setTimeout(() => {
    vignetteTimer = null;
    isVignetteFlash.value = false;
  }, 340);
}

watch(
  () => props.battle,
  (nextBattle) => {
    if (hasHitSignal(nextBattle)) {
      triggerHitFx();
    }
  },
  { deep: true },
);

onBeforeUnmount(() => {
  if (shakeTimer) clearTimeout(shakeTimer);
  if (vignetteTimer) clearTimeout(vignetteTimer);
});

const left = computed(() => props.battle?.left || null);
const right = computed(() => props.battle?.right || null);
const monsters = computed(() => props.battle?.monsters || []);
const isParty = computed(() => props.battle?.kind === 'party');
const highlightEvent = computed(() => props.battle?.highlightEvent || null);
function resolveBattleIcon(key) {
  return key ? getBattleIcon(key) : '';
}
const turnLabel = computed(() => {
  const turn = props.battle?.turn;
  const maxTurn = props.battle?.maxTurn;
  if (props.battle?.isFinal) {
    return turn !== null && turn !== undefined
      ? `第 ${turn} 轮（完结）`
      : '交战完结';
  }
  if (turn !== null && turn !== undefined) {
    return maxTurn ? `第 ${turn} / ${maxTurn} 轮` : `第 ${turn} 轮`;
  }
  return '';
});

function formatDelta(val, prefix = '') {
  const n = Number(val || 0);
  if (!n) return '';
  return `${prefix}${n > 0 ? '+' : ''}${n}`;
}
</script>

<template>
  <section
    data-battle-hud-banner
    class="battle-hud-banner"
    :class="{
      'is-final': Boolean(battle.isFinal),
      'is-shaking': isShaking,
      'is-skippable': canSkip,
    }"
    aria-label="战斗状态栏"
    @click.left="canSkip && emit('skip-battle')"
  >
    <div class="battle-banner-bg" aria-hidden="true">
      <img
        :src="battleBgSrc"
        alt=""
        data-battle-bg
        class="battle-banner-img"
      />
      <div class="battle-banner-scrim" />
      <BannerParticles
        variant="blood"
        :enabled="motionLevel === 'full'"
        :count="16"
      />
      <div
        v-if="isVignetteFlash"
        data-battle-vignette
        class="battle-vignette-flash"
      />
    </div>
    <div v-if="left" class="fighter-col is-left">
      <div class="fighter-head">
        <span class="side-tag is-ally">{{ left.sideLabel || '己方' }}</span>
        <img
          v-if="resolveBattleIcon(left.classIcon)"
          :src="resolveBattleIcon(left.classIcon)"
          alt=""
          class="battle-emblem-icon"
        />
        <span class="fighter-name">{{ left.name }}</span>
        <span class="fighter-lv">Lv.{{ left.lv }}</span>
        <span v-if="left.stance" class="stance-chip">
          <img
            v-if="resolveBattleIcon(left.stanceIcon)"
            :src="resolveBattleIcon(left.stanceIcon)"
            alt=""
            class="battle-stance-icon"
          />
          <span>{{ left.stance }}</span>
        </span>
        <span
          v-if="left.actionBadge"
          class="action-badge"
          :class="{ 'is-hit': left.isHit, 'is-act': left.isActing }"
        >
          <img
            v-if="left.isHit ? hitBadgeIcon : left.isActing ? actBadgeIcon : ''"
            :src="left.isHit ? hitBadgeIcon : actBadgeIcon"
            alt=""
            class="battle-badge-icon"
          />
          <span>{{ stripShellEmoji(left.actionBadge) }}</span>
        </span>
      </div>
      <GaugeBar
        label="体力"
        :current="left.hp"
        :max="left.maxHp"
        variant="hp"
        :suffix="formatDelta(left.hpDelta)"
        compact
        ghost
      />
      <GaugeBar
        label="气力"
        :current="left.mp"
        :max="left.maxMp"
        variant="sp"
        :suffix="formatDelta(left.mpDelta)"
        compact
      />
      <div class="fighter-foot">
        <span class="fighter-stats">
          <img v-if="strikeIcon" :src="strikeIcon" alt="" class="battle-stat-icon" />
          <span>攻 {{ left.atk }}</span>
          <span class="stat-sep">/</span>
          <img v-if="shieldIcon" :src="shieldIcon" alt="" class="battle-stat-icon" />
          <span>防 {{ left.def }}</span>
        </span>
        <span v-if="left.tags?.length" class="fighter-tags">
          {{ left.tags.map(formatTagLabel).join(' / ') }}
        </span>
      </div>
    </div>

    <div class="vs-col">
      <div class="vs-divider">VS</div>
      <div v-if="turnLabel" class="vs-turn">{{ turnLabel }}</div>
      <div
        v-if="highlightEvent && highlightEvent.label"
        :key="`hl-${highlightEvent.seq || 0}`"
        class="highlight-ticker"
        :class="`is-${highlightEvent.tone || 'gold'}`"
      >
        <img
          v-if="resolveBattleIcon(highlightEvent.iconKey)"
          :src="resolveBattleIcon(highlightEvent.iconKey)"
          alt=""
          class="battle-event-icon"
        />
        <span>{{ stripShellEmoji(highlightEvent.label) }}</span>
      </div>
      <button
        v-if="canSkip"
        type="button"
        class="battle-skip-btn"
        data-battle-skip
        title="立即快进跳过本场战斗播报（也可按空格、左键正文或长按右键）"
        @click.stop="emit('skip-battle')"
      >
        快进跳过
      </button>
    </div>

    <div v-if="!isParty && right" class="fighter-col is-right">
      <div class="fighter-head">
        <span class="side-tag is-enemy">{{ right.sideLabel || '敌方' }}</span>
        <img
          v-if="resolveBattleIcon(right.classIcon)"
          :src="resolveBattleIcon(right.classIcon)"
          alt=""
          class="battle-emblem-icon"
        />
        <span class="fighter-name">{{ right.name }}</span>
        <span class="fighter-lv">Lv.{{ right.lv }}</span>
        <span
          v-if="right.actionBadge"
          class="action-badge"
          :class="{ 'is-hit': right.isHit, 'is-act': right.isActing }"
        >
          <img
            v-if="right.isHit ? hitBadgeIcon : right.isActing ? actBadgeIcon : ''"
            :src="right.isHit ? hitBadgeIcon : actBadgeIcon"
            alt=""
            class="battle-badge-icon"
          />
          <span>{{ stripShellEmoji(right.actionBadge) }}</span>
        </span>
      </div>
      <GaugeBar
        label="体力"
        :current="right.hp"
        :max="right.maxHp"
        variant="hp"
        :suffix="formatDelta(right.hpDelta)"
        compact
        ghost
      />
      <GaugeBar
        label="气力"
        :current="right.mp"
        :max="right.maxMp"
        variant="sp"
        :suffix="formatDelta(right.mpDelta)"
        compact
      />
      <div class="fighter-foot">
        <span class="fighter-stats">
          <img v-if="strikeIcon" :src="strikeIcon" alt="" class="battle-stat-icon" />
          <span>攻 {{ right.atk }}</span>
          <span class="stat-sep">/</span>
          <img v-if="shieldIcon" :src="shieldIcon" alt="" class="battle-stat-icon" />
          <span>防 {{ right.def }}</span>
        </span>
        <span v-if="right.tags?.length" class="fighter-tags">
          {{ right.tags.map(formatTagLabel).join(' / ') }}
        </span>
      </div>
    </div>

    <div v-else class="fighter-col is-right">
      <div class="fighter-head">
        <span class="side-tag is-enemy">地下城驻防魔物阵列</span>
      </div>
      <div v-if="monsters.length === 0" class="monster-empty">
        魔物阵列整备中
      </div>
      <div
        v-for="m in monsters"
        :key="`mon-${m.col}`"
        class="monster-gauge-row"
      >
        <img
          v-if="resolveBattleIcon(m.raceIcon)"
          :src="resolveBattleIcon(m.raceIcon)"
          alt=""
          class="battle-race-icon"
        />
        <GaugeBar
          class="monster-gauge-bar"
          :label="m.label"
          :current="m.curHp"
          :max="m.maxHp"
          variant="hp"
          :suffix="
            [m.suffix, m.actionBadge, formatDelta(m.hpDelta, 'HP')]
              .filter(Boolean)
              .join(' ')
          "
          compact
          ghost
        />
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.battle-hud-banner {
  position: relative;
  overflow: hidden;
  flex: none;
  margin-bottom: 8px;
  padding: 10px 14px;
  border-radius: 6px;
  background: rgba(18, 13, 24, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.38);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;

  &.is-final {
    border-color: rgba(140, 227, 184, 0.45);
  }

  &.is-shaking {
    animation: maou-hud-shake 160ms linear 1;
  }
}

.battle-banner-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.battle-banner-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 40%;
  opacity: 0.42;
}

.battle-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(16, 11, 20, 0.88) 0%,
    rgba(26, 12, 18, 0.68) 50%,
    rgba(16, 11, 20, 0.88) 100%
  );
  z-index: 1;
}

.battle-vignette-flash {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  box-shadow: inset 0 0 36px 8px rgba(226, 52, 68, 0.62);
  animation: maou-crimson-vignette 320ms ease-out forwards;
}

.fighter-col,
.vs-col {
  position: relative;
  z-index: 4;
}

.fighter-stats {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.stat-sep {
  opacity: 0.55;
  margin: 0 2px;
}

.battle-stat-icon {
  width: 15px;
  height: 15px;
  border-radius: 2px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.fighter-col {
  min-width: 0;
}

.fighter-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 5px;
}

.side-tag {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;

  &.is-ally {
    background: rgba(78, 201, 139, 0.16);
    border: 1px solid rgba(78, 201, 139, 0.45);
    color: #9ff0c4;
  }

  &.is-enemy {
    background: rgba(226, 92, 108, 0.18);
    border: 1px solid rgba(226, 92, 108, 0.48);
    color: #ffc2ca;
  }
}

.fighter-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.fighter-lv {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.stance-chip {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(100, 149, 237, 0.16);
  border: 1px solid rgba(100, 149, 237, 0.48);
  color: #bdd6ff;
}

.action-badge {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.08);
  color: #f3e8d6;

  &.is-hit {
    background: rgba(255, 77, 79, 0.24);
    border: 1px solid rgba(255, 110, 110, 0.65);
    color: #ffd0d0;
  }

  &.is-act {
    background: rgba(255, 215, 135, 0.2);
    border: 1px solid rgba(255, 215, 135, 0.55);
    color: #ffe8a8;
  }
}

.fighter-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 3px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.fighter-tags {
  color: #e6c6ff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vs-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.vs-divider {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-weight: 700;
  font-size: calc(14px * var(--era-ui-scale, 1));
  color: #cfa86b;
  letter-spacing: 1px;
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(207, 168, 107, 0.12);
  border: 1px solid rgba(207, 168, 107, 0.34);
}

.vs-turn {
  font-family: Consolas, monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #c8bdb4;
  white-space: nowrap;
}

.battle-hud-banner.is-skippable {
  cursor: pointer;
}

.battle-skip-btn {
  margin-top: 2px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(207, 168, 107, 0.55);
  background: rgba(24, 18, 16, 0.84);
  color: #f4d89c;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  &:hover {
    background: rgba(207, 168, 107, 0.22);
    border-color: rgba(244, 216, 156, 0.9);
    color: #fff3d6;
  }
}

.monster-empty {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e938d;
}

@media (max-width: 960px) {
  .battle-hud-banner {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .vs-col {
    flex-direction: row;
    justify-content: center;
  }
}

.action-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.battle-badge-icon {
  width: 14px;
  height: 14px;
  border-radius: 2px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.battle-emblem-icon {
  width: 20px;
  height: 20px;
  image-rendering: pixelated;
  object-fit: contain;
  flex: none;
  pointer-events: none;
}

.stance-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.battle-stance-icon {
  width: 15px;
  height: 15px;
  image-rendering: pixelated;
  object-fit: contain;
  flex: none;
  pointer-events: none;
}

.monster-gauge-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.monster-gauge-bar {
  flex: 1 1 auto;
  min-width: 0;
}

.battle-race-icon {
  width: 18px;
  height: 18px;
  image-rendering: pixelated;
  object-fit: contain;
  flex: none;
  pointer-events: none;
}

.highlight-ticker {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  white-space: nowrap;
  border: 1px solid rgba(255, 198, 109, 0.55);
  background: rgba(255, 159, 67, 0.16);
  color: #ffd787;

  &.is-emerald {
    border-color: rgba(123, 237, 159, 0.55);
    background: rgba(123, 237, 159, 0.14);
    color: #9ff0c4;
  }

  &.is-crimson {
    border-color: rgba(255, 107, 129, 0.6);
    background: rgba(255, 107, 129, 0.16);
    color: #ffb8c2;
  }

  &.is-violet {
    border-color: rgba(214, 162, 232, 0.55);
    background: rgba(162, 155, 254, 0.16);
    color: #e6c6ff;
  }
}

.battle-event-icon {
  width: 16px;
  height: 16px;
  image-rendering: pixelated;
  object-fit: contain;
  flex: none;
  pointer-events: none;
}
</style>
