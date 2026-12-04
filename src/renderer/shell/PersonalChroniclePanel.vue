<script setup>
import { computed } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  chronicle: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const isMaster = computed(() => Boolean(props.chronicle?.isMaster));

const karmaPosPct = computed(() => {
  const val = Number(props.chronicle?.karma?.value || 0);
  const clamped = Math.max(-100, Math.min(100, val));
  return Math.round(((clamped + 100) / 200) * 100);
});

function trigger(acc) {
  if (!props.inputEnabled) return;
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-personal-chronicle
    class="chronicle-panel"
    aria-label="角色个人志与履历档案"
    @click.stop
  >
    <article class="pc-card pc-hero-card">
      <div class="pc-card-head">
        <h3 class="pc-card-title">
          ▌{{ chronicle.identityHeading || '入城履历与身份纪要' }}
        </h3>
        <div class="pc-tag-row">
          <span v-if="chronicle.exclusiveTitle" class="pc-tag is-gold">
            {{ chronicle.exclusiveTitle }}
          </span>
          <span v-if="chronicle.identityRole" class="pc-tag is-violet">
            {{ chronicle.identityRole }}
          </span>
          <span v-if="chronicle.lineageTitle" class="pc-tag is-gold">
            {{ chronicle.lineageTitle }}
          </span>
          <span v-if="chronicle.isekaiLabel" class="pc-tag is-violet">
            {{ chronicle.isekaiLabel }}
          </span>
        </div>
      </div>

      <div class="pc-meta-chips">
        <span class="pc-chip">种族：{{ chronicle.race || '未知' }}</span>
        <span class="pc-chip">
          {{ isMaster ? '霸主格调' : '性格' }}：{{ chronicle.personality || '未知' }}
        </span>
        <span v-if="chronicle.stateLabel" class="pc-chip is-cyan">
          状态：{{ chronicle.stateLabel }}
        </span>
      </div>

      <p v-if="chronicle.originLine" class="pc-origin-text">
        {{ chronicle.originLine }}
      </p>

      <div class="pc-kpi-strip">
        <div
          v-for="kpi in chronicle.kpis || []"
          :key="`pc-kpi-${kpi.label}`"
          class="pc-kpi-item"
        >
          <span class="pc-kpi-label">{{ kpi.label }}</span>
          <span class="pc-kpi-val" :class="kpi.tone ? `is-${kpi.tone}` : ''">
            {{ kpi.value }}
          </span>
        </div>
      </div>
    </article>

    <div class="pc-bento-grid">
      <article class="pc-card">
        <h3 class="pc-card-title">
          ▌{{ isMaster ? '实战战力与禁忌学识' : '实战战力与战历评估' }}
        </h3>

        <div class="pc-stat-row" :title="chronicle.combatTooltip || ''">
          <div class="pc-stat-pill">
            <span class="pc-stat-k">当前职阶</span>
            <span class="pc-stat-v">{{ chronicle.job || '无' }}</span>
          </div>
          <div class="pc-stat-pill">
            <span class="pc-stat-k">等级</span>
            <span class="pc-stat-v is-gold">Lv.{{ chronicle.lv || 0 }}</span>
          </div>
          <div class="pc-stat-pill">
            <span class="pc-stat-k">实战攻击</span>
            <span
              class="pc-stat-v"
              :class="{ 'is-buff': chronicle.atkEff > chronicle.atkBase }"
            >
              {{ chronicle.atkEff }}
              <small>(基础 {{ chronicle.atkBase }})</small>
            </span>
          </div>
          <div class="pc-stat-pill">
            <span class="pc-stat-k">实战防御</span>
            <span
              class="pc-stat-v"
              :class="{ 'is-buff': chronicle.defEff > chronicle.defBase }"
            >
              {{ chronicle.defEff }}
              <small>(基础 {{ chronicle.defBase }})</small>
            </span>
          </div>
        </div>

        <div class="pc-meta-chips">
          <span class="pc-chip">战斗经验 {{ chronicle.expBattle || 0 }}</span>
          <span class="pc-chip">武勋章 {{ chronicle.medals || 0 }} 枚</span>
          <span v-if="chronicle.charm" class="pc-chip">
            魅力：{{ chronicle.charm }}
          </span>
          <span v-if="chronicle.habit" class="pc-chip">
            {{ isMaster ? '王座习惯' : '日常习惯' }}：{{ chronicle.habit }}
          </span>
        </div>

        <div v-if="chronicle.corruptedTitle || chronicle.darkPassive" class="pc-highlight-box is-pink">
          <span v-if="chronicle.corruptedTitle" class="pc-hl-badge">
            〖{{ chronicle.corruptedTitle }}〗
          </span>
          <span v-if="chronicle.darkPassive">{{ chronicle.darkPassive }}</span>
        </div>

        <div
          v-if="chronicle.wifeBoon"
          class="pc-highlight-box"
          :class="{ 'is-gold': chronicle.wifeBoon.active }"
          :title="chronicle.wifeBoon.tooltip || ''"
        >
          <strong>{{ chronicle.wifeBoon.badge }}：</strong>
          <span>{{ chronicle.wifeBoon.text }}</span>
        </div>

        <div
          v-if="chronicle.resonanceLine"
          class="pc-highlight-box is-cyan"
          :title="chronicle.resonanceTooltip || ''"
        >
          {{ chronicle.resonanceLine }}
        </div>

        <div v-if="isMaster" class="pc-lore-block">
          <span class="pc-sub-label">已掌握禁忌学识</span>
          <div
            v-if="Array.isArray(chronicle.loreTags) && chronicle.loreTags.length > 0"
            class="pc-tag-row"
          >
            <span
              v-for="tag in chronicle.loreTags"
              :key="`lore-${tag}`"
              class="pc-tag is-gold"
            >
              {{ tag }}
            </span>
          </div>
          <span v-else class="pc-muted">尚未解锁禁忌学识</span>
        </div>

        <div
          v-if="isMaster && chronicle.economySummary"
          class="pc-highlight-box is-cyan"
          :title="chronicle.economyTooltip || ''"
        >
          税率与威望乘区：{{ chronicle.economySummary }}
        </div>
      </article>

      <article v-if="isMaster" class="pc-card">
        <h3 class="pc-card-title">▌四界征服与魔城统治总览</h3>
        <div class="pc-realms-list">
          <div
            v-for="r in chronicle.realms || []"
            :key="`realm-${r.label}`"
            class="pc-prog-row"
          >
            <div class="pc-prog-meta">
              <span>{{ r.label }}</span>
              <span class="pc-prog-num">{{ r.pct }}%</span>
            </div>
            <div class="pc-bar-track">
              <div
                class="pc-bar-fill"
                :class="{ 'is-done': r.pct >= 100 }"
                :style="{ width: `${Math.min(100, Math.max(0, r.pct || 0))}%` }"
              />
            </div>
          </div>
        </div>

        <div class="pc-meta-chips">
          <span class="pc-chip is-violet">
            世界之外远征：{{ chronicle.expeditionStage || 0 }} / 10 猎场
          </span>
          <span
            v-for="infra in chronicle.infraChips || []"
            :key="`infra-${infra}`"
            class="pc-chip"
          >
            {{ infra }}
          </span>
        </div>

        <div class="pc-harem-grid">
          <div
            v-for="item in chronicle.haremCounts || []"
            :key="`hc-${item.label}`"
            class="pc-kpi-item"
          >
            <span class="pc-kpi-label">{{ item.label }}</span>
            <span class="pc-kpi-val">{{ item.value }}</span>
          </div>
        </div>
      </article>

      <article v-else class="pc-card">
        <h3 class="pc-card-title">▌信仰、善恶天平与职司评定</h3>

        <div v-if="chronicle.karma" class="pc-gauge-block">
          <div class="pc-prog-meta">
            <span>善恶值：{{ chronicle.karma.value }} / {{ chronicle.karma.label }}</span>
          </div>
          <div class="pc-karma-track">
            <div class="pc-karma-center" />
            <div class="pc-karma-dot" :style="{ left: `${karmaPosPct}%` }" />
          </div>
          <p class="pc-gauge-desc">{{ chronicle.karma.desc }}</p>
        </div>

        <div v-if="chronicle.faith" class="pc-gauge-block">
          <div class="pc-prog-meta">
            <span>信仰心</span>
            <span class="pc-prog-num">{{ chronicle.faith.value }} / 100</span>
          </div>
          <div class="pc-bar-track">
            <div
              class="pc-bar-fill is-cyan"
              :style="{ width: `${Math.min(100, Math.max(0, chronicle.faith.value || 0))}%` }"
            />
          </div>
          <p class="pc-gauge-desc">{{ chronicle.faith.desc }}</p>
        </div>

        <div class="pc-jobs-block">
          <span class="pc-sub-label">主修职司熟练度</span>
          <div
            v-if="Array.isArray(chronicle.masteries) && chronicle.masteries.length > 0"
            class="pc-mastery-list"
          >
            <div
              v-for="m in chronicle.masteries"
              :key="`mst-${m.label}`"
              class="pc-mastery-row"
              :title="m.tooltip || ''"
            >
              <div class="pc-prog-meta">
                <span>{{ m.label }} ({{ m.rank }})</span>
                <span class="pc-prog-num">{{ m.val }}/100 / 工资×{{ m.mult }}</span>
              </div>
              <div class="pc-bar-track">
                <div
                  class="pc-bar-fill"
                  :style="{ width: `${Math.min(100, Math.max(0, m.val || 0))}%` }"
                />
              </div>
            </div>
          </div>
          <span v-else class="pc-muted">尚未在魔界介绍所形成专职熟练度记录</span>
        </div>

        <div class="pc-meta-chips">
          <span class="pc-chip is-gold">个人私蓄：{{ chronicle.savingsText || '身无分文' }}</span>
          <span
            class="pc-chip"
            :class="{ 'is-debt': Boolean(chronicle.hasDebt) }"
          >
            {{ chronicle.debtText || '无负债' }}
          </span>
        </div>
      </article>
    </div>

    <article class="pc-card pc-quote-card" data-chronicle-quote>
      <div class="pc-quote-head">
        <div class="pc-quote-title-group">
          <h3 class="pc-card-title">
            ▌{{ isMaster ? '魔王霸业心境志' : '近期心境速写' }}
          </h3>
          <span class="pc-mode-pill">
            {{ chronicle.isSelfIntro ? '自我介绍视角' : '客观档案视角' }}
          </span>
        </div>
        <button
          type="button"
          class="pc-toggle-btn maou-sheen-btn"
          data-chronicle-toggle="19"
          :disabled="!inputEnabled"
          title="切换自我介绍（第一人称口上）与客观档案（第三人称侧写）"
          @click="trigger(19)"
        >
          <span class="acc">[19]</span>
          切换为{{ chronicle.isSelfIntro ? '客观档案' : '自我介绍' }}
        </button>
      </div>
      <blockquote
        class="pc-quote-body"
        :class="{ 'is-dialogue': chronicle.isSelfIntro }"
      >
        {{ chronicle.moodText }}
      </blockquote>
    </article>
  </section>
</template>

<style scoped lang="scss">
.chronicle-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pc-card {
  padding: 12px 14px;
  border-radius: 6px;
  background: rgba(20, 16, 28, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.pc-hero-card {
  background: linear-gradient(
    135deg,
    rgba(31, 23, 40, 0.94),
    rgba(19, 15, 26, 0.92)
  );
  border-color: rgba(207, 168, 107, 0.42);
}

.pc-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.pc-card-title {
  margin: 0;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.pc-tag-row,
.pc-meta-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.pc-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #e4dbd3;

  &.is-gold {
    background: rgba(240, 190, 103, 0.16);
    border-color: rgba(240, 190, 103, 0.45);
    color: #ffe399;
  }

  &.is-violet {
    background: rgba(196, 128, 255, 0.16);
    border-color: rgba(196, 128, 255, 0.44);
    color: #e3c2ff;
  }
}

.pc-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #dcd2ca;

  &.is-cyan {
    border-color: rgba(126, 200, 255, 0.38);
    color: #b5e0ff;
  }

  &.is-gold {
    border-color: rgba(240, 190, 103, 0.4);
    color: #ffe299;
  }

  &.is-violet {
    border-color: rgba(196, 128, 255, 0.4);
    color: #e3c2ff;
  }

  &.is-debt {
    border-color: rgba(226, 92, 108, 0.5);
    color: #ffadb7;
  }
}

.pc-origin-text {
  margin: 0;
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.6;
  color: #ebe2da;
}

.pc-kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 7px;
}

.pc-kpi-item {
  padding: 6px 9px;
  border-radius: 4px;
  background: rgba(10, 8, 15, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pc-kpi-label {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #a69c95;
}

.pc-kpi-val {
  font-family: Consolas, monospace;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;

  &.is-gold {
    color: #ffe299;
  }

  &.is-emerald {
    color: #9be8be;
  }

  &.is-pink {
    color: #ffb8df;
  }
}

.pc-bento-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.pc-stat-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.pc-stat-pill {
  padding: 6px 9px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pc-stat-k {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #a49a93;
}

.pc-stat-v {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f4ece5;

  small {
    font-weight: 400;
    color: #a69c95;
    font-size: 0.85em;
  }

  &.is-gold {
    color: #ffe299;
  }

  &.is-buff {
    color: #98f5c4;
  }
}

.pc-highlight-box {
  padding: 6px 9px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  line-height: 1.5;
  background: rgba(255, 255, 255, 0.04);
  border-left: 3px solid #9e938d;
  color: #dfd6ce;

  &.is-pink {
    border-left-color: #ff87d7;
    color: #ffc8ec;
  }

  &.is-gold {
    border-left-color: #f0be67;
    color: #ffe4a8;
  }

  &.is-cyan {
    border-left-color: #6da9e8;
    color: #bce3ff;
  }
}

.pc-hl-badge {
  font-weight: 700;
  margin-right: 6px;
}

.pc-lore-block,
.pc-jobs-block,
.pc-gauge-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.pc-sub-label {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
}

.pc-muted {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #988e87;
}

.pc-realms-list,
.pc-mastery-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.pc-prog-row,
.pc-mastery-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.pc-prog-meta {
  display: flex;
  justify-content: space-between;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #dbd1c9;
}

.pc-prog-num {
  font-family: Consolas, monospace;
  color: #f1d399;
}

.pc-bar-track {
  height: 7px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.pc-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #cfa86b, #f3d28f);

  &.is-done {
    background: linear-gradient(90deg, #4ec98b, #8df5be);
  }

  &.is-cyan {
    background: linear-gradient(90deg, #5da4e8, #9cd5ff);
  }
}

.pc-karma-track {
  position: relative;
  height: 8px;
  border-radius: 99px;
  background: linear-gradient(90deg, #a8425e 0%, #5e556b 50%, #68b8e8 100%);
}

.pc-karma-center {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 2px;
  background: rgba(255, 255, 255, 0.5);
}

.pc-karma-dot {
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #fff5dc;
  border: 2px solid #cfa86b;
  transform: translate(-50%, -50%);
}

.pc-gauge-desc {
  margin: 0;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b7ada6;
}

.pc-harem-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.pc-quote-card {
  border-color: rgba(255, 140, 105, 0.36);
  background: rgba(24, 17, 29, 0.92);
}

.pc-quote-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.pc-quote-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pc-mode-pill {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 140, 105, 0.14);
  border: 1px solid rgba(255, 140, 105, 0.38);
  color: #ffc2ad;
}

.pc-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(30, 22, 38, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.38);
  color: #f2e6dc;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.2);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.pc-quote-body {
  margin: 0;
  padding: 10px 14px;
  border-radius: 5px;
  background: rgba(12, 9, 17, 0.56);
  border-left: 3px solid #cfa86b;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(14.5px * var(--era-ui-scale, 1));
  line-height: 1.75;
  color: #efe6de;

  &.is-dialogue {
    border-left-color: #ff8c69;
    color: #ffd5c5;
  }
}

.acc {
  font-family: Consolas, monospace;
  color: #cfa86b;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

@media (max-width: 900px) {
  .pc-bento-grid {
    grid-template-columns: 1fr;
  }

  .pc-harem-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
