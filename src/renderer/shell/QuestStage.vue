<script setup>
import { computed } from 'vue';

import { stripShellEmoji } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  quest: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const mainQuest = computed(() => props.quest?.mainQuest || null);
const activeQuest = computed(() => props.quest?.activeQuest || null);
const boardQuests = computed(() => props.quest?.boardQuests || []);

const donePct = computed(() => {
  const done = Number(props.quest?.sideDone || 0);
  const total = Math.max(1, Number(props.quest?.graduateAt || 100));
  return Math.min(100, Math.round((done * 100) / total));
});

function splitRewards(text) {
  if (!text) return [];
  return stripShellEmoji(text)
    .split(/\s*[+＋]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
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
    data-quest-stage
    class="quest-stage"
    aria-label="魔王城悬赏告示板"
    @click.stop
  >
    <header class="qs-top-bar">
      <div class="qs-title-group">
        <span class="qs-badge-crown">悬赏告示板</span>
        <span class="qs-gold-chip">金币：{{ quest.gold || '0 G' }}</span>
        <span class="qs-progress-chip">
          <span>支线累计 {{ quest.sideDone || 0 }} / {{ quest.graduateAt || 100 }} 单</span>
          <span class="qs-mini-bar">
            <span class="qs-mini-fill" :style="{ width: `${donePct}%` }" />
          </span>
        </span>
      </div>
      <div class="qs-top-actions">
        <button
          type="button"
          class="qs-btn is-exit"
          data-quest-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <section
      v-if="mainQuest"
      class="qs-main-card"
      :class="{ 'is-completed': mainQuest.completed }"
      data-quest-main
    >
      <div class="qs-main-head">
        <div class="qs-main-badges">
          <span class="qs-chapter-pill">
            {{
              mainQuest.completed
                ? `魔王霸业主线 ${mainQuest.total}/${mainQuest.total} 章`
                : `魔王霸业主线 第 ${mainQuest.stage + 1}/${mainQuest.total} 章`
            }}
          </span>
          <span class="qs-perm-pill">
            {{ mainQuest.completed ? '霸业大成' : '常驻生效 / 自动结算' }}
          </span>
        </div>
        <h2 class="qs-main-title">
          {{ mainQuest.completed ? '诸界尽归魔王麾下' : stripShellEmoji(mainQuest.title) }}
        </h2>
      </div>

      <template v-if="!mainQuest.completed">
        <div class="qs-main-body">
          <div class="qs-goal-box">
            <span class="qs-label">达成目标</span>
            <span class="qs-goal-text">{{ stripShellEmoji(mainQuest.goal) }}</span>
          </div>
          <div
            v-if="
              Array.isArray(mainQuest.progressBars) &&
              mainQuest.progressBars.length > 0
            "
            class="qs-main-bars"
          >
            <div
              v-for="bar in mainQuest.progressBars"
              :key="bar.label"
              class="qs-bar-row"
            >
              <div class="qs-bar-meta">
                <span>{{ bar.label }}</span>
                <span class="qs-bar-val">{{ bar.valueText }}</span>
              </div>
              <div class="qs-bar-track">
                <div
                  class="qs-bar-fill"
                  :style="{ width: `${Math.min(100, Math.max(0, bar.pct || 0))}%` }"
                />
              </div>
            </div>
          </div>
          <div class="qs-reward-row">
            <span class="qs-label">达成奖励</span>
            <div class="qs-reward-chips">
              <span
                v-for="chip in splitRewards(mainQuest.rewardText)"
                :key="`mq-rw-${chip}`"
                class="qs-reward-chip"
              >
                {{ chip }}
              </span>
            </div>
          </div>
          <p v-if="mainQuest.desc" class="qs-desc">{{ mainQuest.desc }}</p>
        </div>
      </template>
      <p v-else class="qs-complete-desc">
        您已圆满达成全部十二章魔王霸业主线目标，诸界疆土尽归麾下。
      </p>
    </section>

    <section class="qs-side-section" data-quest-side>
      <div class="qs-section-head">
        <h3 class="qs-section-title">▌魔界议会支线悬赏</h3>
        <span class="qs-section-meta">
          题库共 {{ quest.totalPool || 0 }} 道 / 奖励含金币、威望、炼金素材与秘宝
        </span>
      </div>

      <div v-if="quest.graduated" class="qs-graduated-card">
        已圆满完成 {{ quest.graduateAt }} 单支线悬赏，魔界议会告示板已光荣收起。
      </div>

      <div v-else-if="activeQuest" class="qs-active-card" data-quest-active>
        <div class="qs-active-top">
          <div class="qs-active-title-row">
            <span class="qs-active-tag">执行中</span>
            <span class="qs-stars">{{ '★'.repeat(activeQuest.star || 1) }}</span>
            <h4 class="qs-card-title">{{ activeQuest.title }}</h4>
          </div>
          <span v-if="activeQuest.progressText" class="qs-prog-badge">
            {{ activeQuest.progressText }}
          </span>
        </div>

        <div class="qs-goal-box is-compact">
          <span class="qs-label">悬赏目标</span>
          <span class="qs-goal-text">{{ activeQuest.goal }}</span>
        </div>

        <div
          v-if="
            activeQuest.progressMax > 1 &&
            activeQuest.progressCur !== undefined
          "
          class="qs-bar-track is-active-bar"
        >
          <div
            class="qs-bar-fill is-emerald"
            :style="{
              width: `${Math.min(100, Math.round((activeQuest.progressCur * 100) / activeQuest.progressMax))}%`,
            }"
          />
        </div>

        <div class="qs-reward-row">
          <span class="qs-label">悬赏赏格</span>
          <div class="qs-reward-chips">
            <span
              v-for="chip in splitRewards(activeQuest.rewardText)"
              :key="`act-rw-${chip}`"
              class="qs-reward-chip"
            >
              {{ chip }}
            </span>
          </div>
        </div>

        <p v-if="activeQuest.desc" class="qs-desc">{{ activeQuest.desc }}</p>

        <div class="qs-active-foot">
          <button
            type="button"
            class="qs-btn is-warn maou-sheen-btn"
            data-quest-acc="990"
            :disabled="!inputEnabled"
            :title="`放弃当前支线并换一批告示，本批还可换 ${quest.rerollsLeft || 0} 次`"
            @click="trigger(990)"
          >
            <span class="acc">[990]</span>放弃并换一批
            <span class="qs-sub-pill">余 {{ quest.rerollsLeft || 0 }} 次</span>
          </button>
        </div>
      </div>

      <template v-else>
        <div v-if="boardQuests.length === 0" class="qs-empty-card">
          告示架上暂时没有新的支线悬赏。
        </div>
        <div v-else class="qs-board-grid">
          <button
            v-for="q in boardQuests"
            :key="`bounty-${q.acc}`"
            type="button"
            class="qs-bounty-card maou-sheen-btn"
            :class="{
              'is-locked': !q.unlocked,
              'is-two-star': (q.star || 1) >= 2,
            }"
            :data-quest-acc="q.acc"
            :disabled="!inputEnabled"
            :title="q.unlocked ? `点击接取【${q.title}】` : `暂未解锁：${q.lockReason}`"
            @click="trigger(q.acc)"
          >
            <div class="qs-card-head">
              <span class="qs-stars">{{ '★'.repeat(q.star || 1) }}</span>
              <div class="qs-card-badges">
                <span v-if="q.remaining > 1" class="qs-repeat-pill">
                  可接 {{ q.remaining }} 次
                </span>
                <span v-if="!q.unlocked" class="qs-lock-pill">未解锁</span>
              </div>
            </div>

            <h4 class="qs-card-title">{{ q.title }}</h4>

            <div class="qs-card-goal">{{ q.goal }}</div>

            <div class="qs-reward-chips">
              <span
                v-for="chip in splitRewards(q.rewardText)"
                :key="`q-${q.acc}-${chip}`"
                class="qs-reward-chip"
              >
                {{ chip }}
              </span>
            </div>

            <div v-if="!q.unlocked && q.lockReason" class="qs-lock-reason">
              前置条件：{{ q.lockReason }}
            </div>

            <p v-if="q.desc" class="qs-card-desc">{{ q.desc }}</p>

            <div class="qs-card-cta">
              <span class="acc">[{{ q.acc }}]</span>
              <span>{{ q.unlocked ? '接取此悬赏' : '查看解锁提示' }}</span>
            </div>
          </button>
        </div>

        <footer class="qs-bottom-bar">
          <button
            type="button"
            class="qs-btn is-warn maou-sheen-btn"
            data-quest-acc="990"
            :disabled="!inputEnabled"
            :title="`更换当前告示板上的支线悬赏（每批最多 ${quest.maxRerolls || 3} 次）`"
            @click="trigger(990)"
          >
            <span class="acc">[990]</span>换一批支线告示
            <span class="qs-sub-pill">
              {{ quest.rerollsLeft || 0 }} / {{ quest.maxRerolls || 3 }} 次
            </span>
          </button>
          <button
            type="button"
            class="qs-btn is-exit"
            :disabled="!inputEnabled"
            @click="trigger(999)"
          >
            <span class="acc">[999]</span>离开
          </button>
        </footer>
      </template>
    </section>
  </section>
</template>

<style scoped lang="scss">
.quest-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 4px;
}

.qs-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 13px;
  border-radius: 6px;
  background: rgba(18, 14, 24, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
}

.qs-title-group,
.qs-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qs-badge-crown {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.qs-gold-chip {
  font-family: Consolas, monospace;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 3px;
  background: rgba(240, 190, 103, 0.16);
  border: 1px solid rgba(240, 190, 103, 0.45);
  color: #ffe399;
}

.qs-progress-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  padding: 2px 9px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #dcd2ca;
}

.qs-mini-bar {
  width: 64px;
  height: 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;
}

.qs-mini-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #cfa86b, #66e0a3);
}

.qs-main-card {
  padding: 13px 15px;
  border-radius: 7px;
  background: linear-gradient(
    135deg,
    rgba(36, 26, 44, 0.94),
    rgba(20, 16, 28, 0.92)
  );
  border: 1px solid rgba(240, 190, 103, 0.48);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
  display: flex;
  flex-direction: column;
  gap: 9px;

  &.is-completed {
    border-color: rgba(102, 224, 163, 0.55);
  }
}

.qs-main-head {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.qs-main-badges {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.qs-chapter-pill {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(240, 190, 103, 0.2);
  border: 1px solid rgba(240, 190, 103, 0.52);
  color: #ffe299;
}

.qs-perm-pill {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(126, 200, 255, 0.12);
  border: 1px solid rgba(126, 200, 255, 0.36);
  color: #a8dcff;
}

.qs-main-title {
  margin: 0;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(17px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #fff3da;
}

.qs-main-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qs-goal-box {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  padding: 7px 10px;
  border-radius: 5px;
  background: rgba(12, 10, 18, 0.58);
  border-left: 3px solid #f0be67;

  &.is-compact {
    padding: 6px 10px;
  }
}

.qs-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #b7aca4;
  flex: none;
}

.qs-goal-text {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #ffcc80;
}

.qs-main-bars {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.qs-bar-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.qs-bar-meta {
  display: flex;
  justify-content: space-between;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #c8bfb8;
}

.qs-bar-val {
  font-family: Consolas, monospace;
  color: #9be8be;
}

.qs-bar-track {
  height: 7px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;

  &.is-active-bar {
    height: 8px;
  }
}

.qs-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #cfa86b, #ffd97d);
  transition: width 0.25s ease;

  &.is-emerald {
    background: linear-gradient(90deg, #4ec98b, #8df5be);
  }
}

.qs-reward-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qs-reward-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.qs-reward-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(78, 201, 139, 0.14);
  border: 1px solid rgba(78, 201, 139, 0.38);
  color: #a5f2c8;
}

.qs-desc,
.qs-complete-desc {
  margin: 0;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  line-height: 1.55;
  color: #bfb5ae;
}

.qs-complete-desc {
  color: #9be8be;
}

.qs-side-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qs-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qs-section-title {
  margin: 0;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.qs-section-meta {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.qs-graduated-card,
.qs-empty-card {
  padding: 18px;
  border-radius: 6px;
  text-align: center;
  background: rgba(19, 15, 25, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #a5f2c8;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.qs-empty-card {
  color: #a59b94;
}

.qs-active-card {
  padding: 14px 16px;
  border-radius: 7px;
  background: rgba(22, 18, 30, 0.92);
  border: 1px solid rgba(126, 200, 255, 0.45);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qs-active-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qs-active-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.qs-active-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(126, 200, 255, 0.18);
  border: 1px solid rgba(126, 200, 255, 0.48);
  color: #a9dfff;
}

.qs-prog-badge {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(78, 201, 139, 0.18);
  border: 1px solid rgba(78, 201, 139, 0.46);
  color: #a5f2c8;
}

.qs-active-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.qs-board-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.qs-bounty-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 13px;
  border-radius: 6px;
  text-align: left;
  font-family: inherit;
  background: rgba(23, 19, 31, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  border-top: 3px solid #6da9e8;
  color: #ece5df;
  cursor: pointer;
  transition: all 0.14s ease;

  &.is-two-star {
    border-top-color: #f0be67;
  }

  &.is-locked {
    border-top-color: #c98a4b;
    background: rgba(24, 18, 26, 0.82);
    opacity: 0.88;
  }

  &:hover:not(:disabled) {
    background: rgba(36, 29, 48, 0.96);
    border-color: #cfa86b;
    transform: translateY(-2px);
  }

  &:disabled {
    opacity: 0.46;
    cursor: not-allowed;
    transform: none;
  }
}

.qs-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.qs-stars {
  color: #ffd76a;
  font-size: calc(13px * var(--era-ui-scale, 1));
  letter-spacing: 1px;
}

.qs-card-badges {
  display: flex;
  align-items: center;
  gap: 5px;
}

.qs-repeat-pill {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #cfc5be;
}

.qs-lock-pill {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(230, 150, 70, 0.2);
  border: 1px solid rgba(230, 150, 70, 0.5);
  color: #ffd296;
}

.qs-card-title {
  margin: 0;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.qs-card-goal {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #ffb870;
  line-height: 1.45;
}

.qs-lock-reason {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 5px 8px;
  border-radius: 4px;
  background: rgba(230, 150, 70, 0.12);
  border: 1px solid rgba(230, 150, 70, 0.34);
  color: #ffcb8a;
  line-height: 1.4;
}

.qs-card-desc {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4aaa3;
  line-height: 1.5;
  flex: 1;
}

.qs-card-cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin-top: 4px;
  padding: 6px 8px;
  border-radius: 4px;
  background: rgba(207, 168, 107, 0.14);
  border: 1px solid rgba(207, 168, 107, 0.34);
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f5dfb4;
}

.qs-bottom-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 2px;
}

.qs-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.36);
  color: #eee5de;
  cursor: pointer;
  transition: all 0.12s;

  &.is-warn {
    border-color: rgba(240, 176, 96, 0.5);
    background: rgba(46, 31, 24, 0.88);
    color: #ffd8a6;
  }

  &.is-exit {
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

.qs-sub-pill {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.32);
  color: #ffe3b3;
}

.acc {
  font-family: Consolas, monospace;
  color: #cfa86b;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

@media (max-width: 960px) {
  .qs-board-grid {
    grid-template-columns: 1fr;
  }

  .qs-main-bars {
    grid-template-columns: 1fr;
  }
}
</style>
