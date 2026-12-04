<script setup>
import { computed, ref, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  achievement: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeDomain = ref('achievements'); // 'achievements' | 'codex'
const achTierFilter = ref(0); // 0=all, 1..4
const achStatusFilter = ref('all'); // 'all' | 'done' | 'todo'
const achSearch = ref('');

const activeCodexTab = ref('ee_hero'); // 'ee_hero' | 'talents' | 'monsters' | 'commands' | 'roster' | 'ends'
const codexStatusFilter = ref('all'); // 'all' | 'lit' | 'missing' | 'recruited' | 'seen_only'
const codexSubFilter = ref('all');
const codexSearch = ref('');

watch(activeCodexTab, () => {
  codexStatusFilter.value = 'all';
  codexSubFilter.value = 'all';
  codexSearch.value = '';
});

const summary = computed(() => props.achievement?.summary || {});
const achievements = computed(() =>
  Array.isArray(props.achievement?.achievements)
    ? props.achievement.achievements
    : [],
);
const codex = computed(() => props.achievement?.codex || {});
const codexOverview = computed(() =>
  Array.isArray(summary.value.codexOverview) ? summary.value.codexOverview : [],
);

const achTierCounts = computed(() => {
  const counts = { 0: achievements.value.length, 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const item of achievements.value) {
    if (counts[item.tier] !== undefined) counts[item.tier] += 1;
  }
  return counts;
});

const filteredAchievements = computed(() => {
  const kw = achSearch.value.trim().toLowerCase();
  return achievements.value.filter((item) => {
    if (achTierFilter.value !== 0 && item.tier !== achTierFilter.value) {
      return false;
    }
    if (achStatusFilter.value === 'done' && !item.done) return false;
    if (achStatusFilter.value === 'todo' && item.done) return false;
    if (kw) {
      const hay = `${item.title || ''} ${item.desc || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const activeCodexMeta = computed(
  () =>
    codexOverview.value.find((c) => c.id === activeCodexTab.value) || {
      id: activeCodexTab.value,
      label: '图鉴',
      lit: 0,
      total: 0,
      remaining: 0,
      pct: 0,
      unit: '项',
    },
);

const eeHeroGroups = computed(() => {
  const list = Array.isArray(codex.value.eeHeroes) ? codex.value.eeHeroes : [];
  const seen = new Map();
  for (const h of list) {
    if (!seen.has(h.group)) seen.set(h.group, h.groupLabel || h.group);
  }
  return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
});

const talentCategories = computed(() => {
  const list = Array.isArray(codex.value.talents) ? codex.value.talents : [];
  const seen = new Map();
  for (const t of list) {
    if (!seen.has(t.category)) seen.set(t.category, t.categoryLabel || t.category);
  }
  return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
});

const commandCategories = computed(() => {
  const list = Array.isArray(codex.value.commands) ? codex.value.commands : [];
  const seen = new Map();
  for (const c of list) {
    if (!seen.has(c.category)) seen.set(c.category, c.categoryLabel || c.category);
  }
  return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
});

const filteredEeHeroes = computed(() => {
  const list = Array.isArray(codex.value.eeHeroes) ? codex.value.eeHeroes : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((h) => {
    if (codexStatusFilter.value === 'recruited' && h.status < 2) return false;
    if (codexStatusFilter.value === 'seen_only' && h.status !== 1) return false;
    if (codexStatusFilter.value === 'missing' && h.status !== 0) return false;
    if (codexSubFilter.value !== 'all' && h.group !== codexSubFilter.value) {
      return false;
    }
    if (kw) {
      const hay = `${h.title || ''} ${h.name || ''} ${h.groupLabel || ''} ${h.raceLabel || ''} ${h.jobLabel || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const filteredTalents = computed(() => {
  const list = Array.isArray(codex.value.talents) ? codex.value.talents : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((t) => {
    if (codexStatusFilter.value === 'lit' && !t.lit) return false;
    if (codexStatusFilter.value === 'missing' && t.lit) return false;
    if (codexSubFilter.value !== 'all' && t.category !== codexSubFilter.value) {
      return false;
    }
    if (kw) {
      const hay = `${t.name || ''} ${t.id} ${t.categoryLabel || ''} ${t.help || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const filteredMonsters = computed(() => {
  const list = Array.isArray(codex.value.monsters) ? codex.value.monsters : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((m) => {
    if (codexStatusFilter.value === 'lit' && !m.lit) return false;
    if (codexStatusFilter.value === 'missing' && m.lit) return false;
    if (kw) {
      const hay = `${m.name || ''} ${m.id} ${m.raceLabel || ''} ${m.specialLabel || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const filteredCommands = computed(() => {
  const list = Array.isArray(codex.value.commands) ? codex.value.commands : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((c) => {
    if (codexStatusFilter.value === 'lit' && !c.lit) return false;
    if (codexStatusFilter.value === 'missing' && c.lit) return false;
    if (codexSubFilter.value !== 'all' && c.category !== codexSubFilter.value) {
      return false;
    }
    if (kw) {
      const hay = `${c.name || ''} ${c.id} ${c.categoryLabel || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const filteredRoster = computed(() => {
  const list = Array.isArray(codex.value.roster) ? codex.value.roster : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((r) => {
    if (codexStatusFilter.value === 'lit' && !r.lit) return false;
    if (codexStatusFilter.value === 'missing' && r.lit) return false;
    if (kw) {
      const hay = `${r.displayName || r.name || ''} ${r.cid}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

const filteredEnds = computed(() => {
  const list = Array.isArray(codex.value.ends) ? codex.value.ends : [];
  const kw = codexSearch.value.trim().toLowerCase();
  return list.filter((e) => {
    if (codexStatusFilter.value === 'lit' && !e.lit) return false;
    if (codexStatusFilter.value === 'missing' && e.lit) return false;
    if (codexSubFilter.value !== 'all' && e.group !== codexSubFilter.value) {
      return false;
    }
    if (kw) {
      const hay = `${e.title || ''} ${e.groupLabel || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
});

function selectCodexCard(id) {
  activeDomain.value = 'codex';
  activeCodexTab.value = id;
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) return;
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-achievement-stage
    class="achievement-stage"
    aria-label="魔王功勋录与全收集图鉴"
    @click.stop
  >
    <header class="ach-top-bar">
      <div class="ach-title-group">
        <span class="ach-badge-crown">魔王功勋录</span>
        <span class="ach-chip is-jade" data-ach-jade>
          魔玉：{{ summary.jade || 0 }} 枚
        </span>
        <span class="ach-chip is-progress" data-ach-progress>
          成就 {{ summary.achievementsDone || 0 }} / {{ summary.achievementsTotal || 0 }}
        </span>
        <span class="ach-chip is-codex-total" data-ach-codex-total>
          图鉴总收集 {{ summary.codexOverallPct || 0 }}%（尚缺 {{ summary.codexRemainingUnits || 0 }}）
        </span>
      </div>
      <div class="ach-top-actions">
        <button
          v-if="summary.chronicleUnlocked"
          type="button"
          class="ach-btn is-accent"
          data-ach-acc="902"
          :disabled="!inputEnabled"
          @click="trigger(achievement?.actions?.chronicleAcc ?? 902)"
        >
          <span class="acc">[902]</span>万界回想屋
        </button>
        <button
          type="button"
          class="ach-btn is-exit"
          data-ach-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(achievement?.actions?.returnAcc ?? 999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </header>

    <nav class="ach-primary-tabs" aria-label="功勋录主页签">
      <button
        type="button"
        class="ach-tab-btn"
        :class="{ 'is-active': activeDomain === 'achievements' }"
        data-ach-domain="achievements"
        @click="activeDomain = 'achievements'"
      >
        成就墙
        <span class="ach-tab-count">
          {{ summary.achievementsDone || 0 }}/{{ summary.achievementsTotal || 0 }}
        </span>
      </button>
      <button
        type="button"
        class="ach-tab-btn"
        :class="{ 'is-active': activeDomain === 'codex' }"
        data-ach-domain="codex"
        @click="activeDomain = 'codex'"
      >
        全收集图鉴
        <span class="ach-tab-count">
          尚缺 {{ summary.codexRemainingUnits || 0 }}
        </span>
      </button>
    </nav>

    <!-- 一级页签 1：成就墙 -->
    <div v-if="activeDomain === 'achievements'" class="ach-domain-body" data-ach-wall>
      <div class="ach-filter-bar">
        <div class="ach-pill-group">
          <button
            v-for="opt in [
              { id: 0, label: `全部 (${achTierCounts[0]})` },
              { id: 1, label: `铜·流程 (${achTierCounts[1]})` },
              { id: 2, label: `银·努力 (${achTierCounts[2]})` },
              { id: 3, label: `金·挑战 (${achTierCounts[3]})` },
              { id: 4, label: `虹·传说 (${achTierCounts[4]})` },
            ]"
            :key="opt.id"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': achTierFilter === opt.id }"
            :data-ach-tier-filter="opt.id"
            @click="achTierFilter = opt.id"
          >
            {{ opt.label }}
          </button>
        </div>
        <div class="ach-pill-group">
          <button
            v-for="st in [
              { id: 'all', label: '全部状态' },
              { id: 'done', label: '已达成' },
              { id: 'todo', label: '未达成' },
            ]"
            :key="st.id"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': achStatusFilter === st.id }"
            :data-ach-status-filter="st.id"
            @click="achStatusFilter = st.id"
          >
            {{ st.label }}
          </button>
        </div>
        <input
          v-model="achSearch"
          type="text"
          class="ach-search"
          placeholder="搜索成就名称或条件..."
          data-ach-search
        />
      </div>

      <div class="ach-card-grid">
        <article
          v-for="item in filteredAchievements"
          :key="item.id"
          class="ach-card"
          :class="[`tier-${item.tier}`, item.done ? 'is-done' : 'is-todo']"
          :data-ach-card="item.id"
        >
          <div class="ach-card-head">
            <span class="ach-tier-tag" :class="`tier-${item.tier}`">
              {{ item.tierName }}
            </span>
            <h3 class="ach-card-title">{{ item.title }}</h3>
            <span class="ach-state-badge" :class="item.done ? 'is-done' : 'is-todo'">
              {{ item.done ? (item.day > 0 ? `第${item.day}天达成` : '已达成') : '未达成' }}
            </span>
          </div>
          <p class="ach-card-desc">{{ item.desc }}</p>
          <div class="ach-card-foot">
            <span class="ach-reward-tag">魔玉 +{{ item.jade }}</span>
            <span v-if="item.extraReward" class="ach-reward-tag is-extra">
              {{ item.extraReward }}
            </span>
            <span v-if="item.progress" class="ach-live-progress">
              {{ item.progress }}
            </span>
          </div>
        </article>
      </div>
    </div>

    <!-- 一级页签 2：全收集图鉴 -->
    <div v-else class="ach-domain-body" data-ach-codex>
      <section class="codex-overview-grid" aria-label="六大图鉴总览">
        <button
          v-for="card in codexOverview"
          :key="card.id"
          type="button"
          class="codex-summary-card"
          :class="{
            'is-active': activeCodexTab === card.id,
            'is-complete': card.remaining === 0,
          }"
          :data-codex-tab="card.id"
          @click="selectCodexCard(card.id)"
        >
          <div class="cs-head">
            <span class="cs-label">{{ card.label }}</span>
            <span class="cs-remaining" :class="{ 'is-done': card.remaining === 0 }">
              {{ card.remaining === 0 ? '已全收集' : `还差 ${card.remaining}${card.unit || ''}` }}
            </span>
          </div>
          <div class="cs-numbers">
            <span class="cs-ratio">{{ card.lit }} / {{ card.total }}</span>
            <span v-if="card.secondaryLabel" class="cs-sub">{{ card.secondaryLabel }}</span>
          </div>
          <div class="cs-bar">
            <span class="cs-bar-fill" :style="{ width: `${card.pct}%` }" />
          </div>
        </button>
      </section>

      <!-- 图鉴筛选栏 -->
      <div class="ach-filter-bar">
        <div class="ach-pill-group">
          <template v-if="activeCodexTab === 'ee_hero'">
            <button
              v-for="st in [
                { id: 'all', label: '全部 (50)' },
                { id: 'recruited', label: '金标·已收编' },
                { id: 'seen_only', label: '浅亮·仅遭遇' },
                { id: 'missing', label: '灰名·未遭遇' },
              ]"
              :key="st.id"
              type="button"
              class="ach-pill"
              :class="{ 'is-active': codexStatusFilter === st.id }"
              :data-codex-status="st.id"
              @click="codexStatusFilter = st.id"
            >
              {{ st.label }}
            </button>
          </template>
          <template v-else>
            <button
              v-for="st in [
                { id: 'all', label: '全部' },
                { id: 'lit', label: '已收集' },
                { id: 'missing', label: '尚缺' },
              ]"
              :key="st.id"
              type="button"
              class="ach-pill"
              :class="{ 'is-active': codexStatusFilter === st.id }"
              :data-codex-status="st.id"
              @click="codexStatusFilter = st.id"
            >
              {{ st.label }}
            </button>
          </template>
        </div>

        <div v-if="activeCodexTab === 'ee_hero'" class="ach-pill-group">
          <button
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === 'all' }"
            @click="codexSubFilter = 'all'"
          >
            全部分组
          </button>
          <button
            v-for="grp in eeHeroGroups"
            :key="grp.key"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === grp.key }"
            @click="codexSubFilter = grp.key"
          >
            {{ grp.label }}
          </button>
        </div>

        <div v-else-if="activeCodexTab === 'talents'" class="ach-pill-group">
          <button
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === 'all' }"
            @click="codexSubFilter = 'all'"
          >
            全部分类
          </button>
          <button
            v-for="cat in talentCategories"
            :key="cat.key"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === cat.key }"
            @click="codexSubFilter = cat.key"
          >
            {{ cat.label }}
          </button>
        </div>

        <div v-else-if="activeCodexTab === 'commands'" class="ach-pill-group">
          <button
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === 'all' }"
            @click="codexSubFilter = 'all'"
          >
            全部派系
          </button>
          <button
            v-for="cat in commandCategories"
            :key="cat.key"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === cat.key }"
            @click="codexSubFilter = cat.key"
          >
            {{ cat.label }}
          </button>
        </div>

        <div v-else-if="activeCodexTab === 'ends'" class="ach-pill-group">
          <button
            v-for="grp in [
              { key: 'all', label: '全部结局' },
              { key: 'main', label: '主线与四界归顺' },
              { key: 'chara', label: '角色个人结局' },
            ]"
            :key="grp.key"
            type="button"
            class="ach-pill"
            :class="{ 'is-active': codexSubFilter === grp.key }"
            @click="codexSubFilter = grp.key"
          >
            {{ grp.label }}
          </button>
        </div>

        <input
          v-model="codexSearch"
          type="text"
          class="ach-search"
          :placeholder="`在${activeCodexMeta.label}中搜索名称或编号...`"
          data-codex-search
        />
      </div>

      <!-- 子图鉴 1：50 位橙品异闻勇者（两档状态：0灰名 / 1浅亮已遭遇 / 2金标已收编） -->
      <div v-if="activeCodexTab === 'ee_hero'" class="codex-hero-grid" data-codex-panel="ee_hero">
        <article
          v-for="hero in filteredEeHeroes"
          :key="hero.key"
          class="codex-hero-card"
          :class="{
            'is-recruited': hero.status >= 2,
            'is-seen': hero.status === 1,
            'is-uncollected': hero.status === 0,
          }"
          :data-ee-hero="hero.slug"
        >
          <div class="ch-head">
            <div class="ch-name-block">
              <span class="ch-title">{{ hero.title }}</span>
              <strong class="ch-name">{{ hero.name }}</strong>
            </div>
            <span
              class="ch-status-badge"
              :class="{
                'is-recruited': hero.status >= 2,
                'is-seen': hero.status === 1,
                'is-uncollected': hero.status === 0,
              }"
            >
              {{ hero.status >= 2 ? '金标·已收编' : hero.status === 1 ? '浅亮·已遭遇' : '未遭遇' }}
            </span>
          </div>
          <div class="ch-meta">
            <span class="ch-tag">{{ hero.groupLabel }}</span>
            <template v-if="hero.status >= 1">
              <span class="ch-tag">{{ hero.raceLabel }}</span>
              <span class="ch-tag">{{ hero.jobLabel }}</span>
              <span class="ch-tag">{{ hero.personalityLabel }}</span>
            </template>
            <span v-else class="ch-tag is-muted">橙品随机女勇者遭遇</span>
          </div>
          <p v-if="hero.status >= 1 && hero.enterLine" class="ch-quote">
            {{ hero.enterLine }}
          </p>
        </article>
      </div>

      <!-- 子图鉴 2：素质图鉴（目标 270，未收集灰字显名） -->
      <div v-else-if="activeCodexTab === 'talents'" class="codex-dense-grid" data-codex-panel="talents">
        <article
          v-for="tal in filteredTalents"
          :key="tal.id"
          class="codex-item-card"
          :class="tal.lit ? 'is-lit' : 'is-uncollected'"
          :title="tal.help || `${tal.name}（${tal.categoryLabel}）`"
          :data-talent-id="tal.id"
        >
          <div class="ci-head">
            <span class="ci-name">{{ tal.name }}</span>
            <span class="ci-id">#{{ tal.id }}</span>
          </div>
          <div class="ci-sub">
            <span class="ci-cat">{{ tal.categoryLabel }}</span>
            <span class="ci-flag">{{ tal.lit ? '已收集' : '未收集' }}</span>
          </div>
          <p v-if="tal.help" class="ci-help">{{ tal.help }}</p>
        </article>
      </div>

      <!-- 子图鉴 3：魔物图鉴（49 种，未见过灰字显名） -->
      <div v-else-if="activeCodexTab === 'monsters'" class="codex-monster-grid" data-codex-panel="monsters">
        <article
          v-for="mon in filteredMonsters"
          :key="mon.id"
          class="codex-monster-card"
          :class="mon.lit ? 'is-lit' : 'is-uncollected'"
          :data-monster-id="mon.id"
        >
          <div class="cm-head">
            <strong class="cm-name">{{ mon.name }}</strong>
            <span class="cm-id">#{{ mon.id }}</span>
            <span class="cm-badge" :class="mon.lit ? 'is-lit' : 'is-uncollected'">
              {{ mon.lit ? (mon.stock > 0 ? `库存 x${mon.stock}` : '已见过') : '未见过' }}
            </span>
          </div>
          <div class="cm-meta">
            <span class="ch-tag">{{ mon.raceLabel }}</span>
            <template v-if="mon.lit">
              <span class="ch-tag">{{ mon.lvText }}</span>
              <span class="ch-tag">攻{{ mon.atk }} / 防{{ mon.def }} / 速{{ mon.spd }}</span>
              <span v-if="mon.specialLabel !== '无'" class="ch-tag">特技：{{ mon.specialLabel }}</span>
              <span v-if="mon.magicLabel !== '无'" class="ch-tag">魔法：{{ mon.magicLabel }}</span>
              <span v-for="res in mon.resistLabels" :key="res" class="ch-tag">{{ res }}</span>
            </template>
          </div>
        </article>
      </div>

      <!-- 子图鉴 4：指令图鉴（147 条，未用过灰字显名） -->
      <div v-else-if="activeCodexTab === 'commands'" class="codex-dense-grid" data-codex-panel="commands">
        <article
          v-for="cmd in filteredCommands"
          :key="cmd.id"
          class="codex-item-card"
          :class="cmd.lit ? 'is-lit' : 'is-uncollected'"
          :data-cmd-id="cmd.id"
        >
          <div class="ci-head">
            <span class="ci-name">
              <span class="ci-dot" :style="{ backgroundColor: cmd.color }" />
              {{ cmd.name }}
            </span>
            <span class="ci-id">#{{ cmd.id }}</span>
          </div>
          <div class="ci-sub">
            <span class="ci-cat">{{ cmd.categoryLabel }}</span>
            <span class="ci-flag">{{ cmd.lit ? '已使用' : '未使用' }}</span>
          </div>
        </article>
      </div>

      <!-- 子图鉴 5：预设名鉴（29 人） -->
      <div v-else-if="activeCodexTab === 'roster'" class="codex-dense-grid" data-codex-panel="roster">
        <article
          v-for="ch in filteredRoster"
          :key="ch.cid"
          class="codex-item-card"
          :class="ch.lit ? 'is-lit' : 'is-uncollected'"
          :data-roster-cid="ch.cid"
        >
          <div class="ci-head">
            <span class="ci-name">{{ ch.displayName || ch.name }}</span>
            <span class="ci-flag">{{ ch.lit ? '已入队' : '未入队' }}</span>
          </div>
          <div class="ci-sub">
            <span v-if="ch.loveLit" class="ci-badge is-love">爱慕已达成</span>
            <span v-if="ch.lustLit" class="ci-badge is-lust">淫乱已达成</span>
            <span v-if="!ch.loveLit && !ch.lustLit" class="ci-cat">角色编号 #{{ ch.cid }}</span>
          </div>
        </article>
      </div>

      <!-- 子图鉴 6：结局图鉴（28 个） -->
      <div v-else-if="activeCodexTab === 'ends'" class="codex-dense-grid" data-codex-panel="ends">
        <article
          v-for="end in filteredEnds"
          :key="end.key"
          class="codex-item-card"
          :class="end.lit ? 'is-lit' : 'is-uncollected'"
          :data-end-key="end.key"
        >
          <div class="ci-head">
            <span class="ci-name">{{ end.title }}</span>
            <span class="ci-flag">{{ end.lit ? '已见证' : '未见证' }}</span>
          </div>
          <div class="ci-sub">
            <span class="ci-cat">{{ end.groupLabel }}</span>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.achievement-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 4px;
}

.ach-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 13px;
  border-radius: 6px;
  background: rgba(18, 14, 24, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.36);
}

.ach-title-group,
.ach-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ach-badge-crown {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.ach-chip {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 3px;
  border: 1px solid rgba(207, 168, 107, 0.38);
  color: #f4dfba;
  background: rgba(207, 168, 107, 0.14);

  &.is-jade {
    color: #ffe08a;
    border-color: rgba(240, 190, 103, 0.52);
    background: rgba(240, 190, 103, 0.18);
  }

  &.is-codex-total {
    color: #c8f0df;
    border-color: rgba(110, 210, 170, 0.42);
    background: rgba(66, 165, 125, 0.16);
  }
}

.ach-btn {
  cursor: pointer;
  padding: 5px 11px;
  border-radius: 4px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f2e8d8;
  background: rgba(42, 34, 52, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.42);
  transition: background 0.15s ease, border-color 0.15s ease;

  .acc {
    margin-right: 4px;
    color: #e4ba70;
    font-family: Consolas, monospace;
  }

  &:hover:not(:disabled) {
    background: rgba(68, 52, 82, 0.95);
    border-color: #e8c37d;
  }

  &.is-accent {
    background: rgba(78, 52, 102, 0.88);
    border-color: rgba(188, 146, 232, 0.58);
  }

  &.is-exit {
    background: rgba(66, 28, 34, 0.88);
    border-color: rgba(212, 118, 118, 0.5);
  }

  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
}

.ach-primary-tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.25);
  padding-bottom: 6px;
}

.ach-tab-btn {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 16px;
  border-radius: 5px;
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #c5b7a5;
  background: rgba(24, 19, 32, 0.85);
  border: 1px solid rgba(207, 168, 107, 0.22);

  &.is-active {
    color: #fff3da;
    background: linear-gradient(180deg, rgba(114, 78, 36, 0.62), rgba(58, 38, 22, 0.88));
    border-color: rgba(235, 192, 112, 0.72);
  }
}

.ach-tab-count {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 99px;
  background: rgba(0, 0, 0, 0.35);
  color: #f3d69c;
}

.ach-domain-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ach-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(20, 16, 28, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.2);
}

.ach-pill-group {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.ach-pill {
  cursor: pointer;
  padding: 3px 9px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #bfb4a8;
  background: rgba(34, 28, 44, 0.86);
  border: 1px solid rgba(180, 155, 120, 0.22);

  &.is-active {
    color: #fff0cf;
    background: rgba(146, 102, 46, 0.44);
    border-color: rgba(236, 192, 110, 0.72);
  }
}

.ach-search {
  min-width: 180px;
  padding: 4px 9px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #f3eadc;
  background: rgba(12, 10, 18, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.32);
  outline: none;

  &:focus {
    border-color: #e6bf78;
  }
}

.ach-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 9px;
}

.ach-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(22, 18, 30, 0.9);
  border: 1px solid rgba(180, 150, 110, 0.24);

  &.is-done {
    background: linear-gradient(180deg, rgba(46, 36, 28, 0.9), rgba(24, 20, 30, 0.94));
    border-color: rgba(232, 192, 112, 0.55);
  }

  &.is-todo {
    opacity: 0.78;
  }
}

.ach-card-head {
  display: flex;
  align-items: center;
  gap: 7px;
}

.ach-tier-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;

  &.tier-1 {
    background: rgba(176, 118, 72, 0.28);
    color: #e6b38a;
  }
  &.tier-2 {
    background: rgba(164, 178, 196, 0.25);
    color: #dbe6f5;
  }
  &.tier-3 {
    background: rgba(235, 186, 76, 0.26);
    color: #ffe28c;
  }
  &.tier-4 {
    background: linear-gradient(90deg, rgba(212, 110, 224, 0.34), rgba(112, 200, 240, 0.34));
    color: #f6dcff;
  }
}

.ach-card-title {
  margin: 0;
  flex: 1;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  color: #f7efe2;
}

.ach-state-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;

  &.is-done {
    color: #a8f0c6;
    background: rgba(54, 148, 98, 0.25);
  }
  &.is-todo {
    color: #9b959e;
    background: rgba(90, 86, 98, 0.24);
  }
}

.ach-card-desc {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #cfc4b6;
  line-height: 1.45;
}

.ach-card-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: auto;
}

.ach-reward-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  color: #f5d896;
  background: rgba(214, 162, 68, 0.16);

  &.is-extra {
    color: #d6e4ff;
    background: rgba(96, 138, 212, 0.18);
  }
}

.ach-live-progress {
  margin-left: auto;
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9bd6f0;
}

.codex-overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
  gap: 8px;
}

.codex-summary-card {
  cursor: pointer;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 9px 11px;
  border-radius: 6px;
  background: rgba(22, 18, 32, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.24);
  color: #eee4d4;
  transition: border-color 0.15s ease, background 0.15s ease;

  &.is-active {
    background: linear-gradient(180deg, rgba(96, 68, 34, 0.56), rgba(36, 26, 22, 0.92));
    border-color: rgba(242, 198, 114, 0.8);
  }

  &.is-complete {
    border-color: rgba(112, 214, 158, 0.55);
  }
}

.cs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.cs-label {
  font-weight: 700;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.cs-remaining {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #f7c57a;

  &.is-done {
    color: #92efb8;
  }
}

.cs-numbers {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.cs-ratio {
  font-family: Consolas, monospace;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #fff3db;
}

.cs-sub {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #b7b0be;
}

.cs-bar {
  height: 5px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.cs-bar-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #c98f3a, #f4cf7a);
}

.codex-hero-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(275px, 1fr));
  gap: 9px;
}

.codex-hero-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(20, 17, 28, 0.9);
  border: 1px solid rgba(150, 140, 160, 0.2);

  &.is-recruited {
    background: linear-gradient(180deg, rgba(84, 58, 22, 0.58), rgba(28, 22, 18, 0.94));
    border-color: rgba(246, 200, 96, 0.82);
    box-shadow: 0 0 12px rgba(246, 198, 90, 0.16);
  }

  &.is-seen {
    background: linear-gradient(180deg, rgba(36, 56, 74, 0.52), rgba(22, 24, 34, 0.92));
    border-color: rgba(132, 196, 232, 0.58);
  }

  &.is-uncollected {
    background: rgba(18, 16, 24, 0.72);
    border-color: rgba(120, 115, 130, 0.22);

    .ch-title,
    .ch-name {
      color: #84808c;
    }
  }
}

.ch-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.ch-name-block {
  display: flex;
  align-items: baseline;
  gap: 5px;
  flex-wrap: wrap;
}

.ch-title {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #e4c17a;
}

.ch-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  color: #fff4e0;
}

.ch-status-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;

  &.is-recruited {
    color: #ffea9c;
    background: rgba(224, 168, 46, 0.3);
    border: 1px solid rgba(246, 202, 98, 0.65);
  }

  &.is-seen {
    color: #c2e8ff;
    background: rgba(84, 154, 204, 0.26);
    border: 1px solid rgba(136, 202, 240, 0.5);
  }

  &.is-uncollected {
    color: #8f8a96;
    background: rgba(90, 86, 98, 0.22);
  }
}

.ch-meta,
.cm-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.ch-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  color: #d6ccbe;
  background: rgba(255, 255, 255, 0.07);

  &.is-muted {
    color: #847f8c;
  }
}

.ch-quote {
  margin: 0;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #d8ccb8;
  font-style: italic;
  line-height: 1.4;
}

.codex-dense-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 7px;
}

.codex-item-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  border-radius: 5px;
  background: rgba(22, 18, 30, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.24);

  &.is-lit {
    border-color: rgba(232, 192, 112, 0.55);
    background: rgba(38, 30, 28, 0.92);
  }

  &.is-uncollected {
    background: rgba(16, 14, 22, 0.68);
    border-color: rgba(110, 106, 120, 0.2);

    .ci-name {
      color: #85808e;
    }

    .ci-help {
      color: #777280;
    }
  }
}

.ci-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.ci-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f6ebda;
}

.ci-dot {
  width: 7px;
  height: 7px;
  border-radius: 99px;
  flex-shrink: 0;
}

.ci-id {
  font-family: Consolas, monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #9b93a6;
}

.ci-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: calc(11px * var(--era-ui-scale, 1));
}

.ci-cat {
  color: #afa4b6;
}

.ci-flag {
  color: #c8b698;
}

.ci-help {
  margin: 0;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #bfb5a6;
  line-height: 1.38;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ci-badge {
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  padding: 1px 5px;
  border-radius: 3px;

  &.is-love {
    color: #ffc2d4;
    background: rgba(214, 92, 132, 0.24);
  }
  &.is-lust {
    color: #e6b8ff;
    background: rgba(154, 82, 208, 0.24);
  }
}

.codex-monster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 8px;
}

.codex-monster-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 6px;
  background: rgba(22, 18, 30, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);

  &.is-lit {
    border-color: rgba(232, 192, 112, 0.56);
  }

  &.is-uncollected {
    background: rgba(16, 14, 22, 0.68);
    border-color: rgba(110, 106, 120, 0.2);

    .cm-name {
      color: #85808e;
    }
  }
}

.cm-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cm-name {
  font-size: calc(13px * var(--era-ui-scale, 1));
  color: #f7ede0;
}

.cm-id {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9b93a6;
}

.cm-badge {
  margin-left: auto;
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;

  &.is-lit {
    color: #a6f0c4;
    background: rgba(54, 148, 98, 0.24);
  }
  &.is-uncollected {
    color: #8f8a96;
    background: rgba(90, 86, 98, 0.22);
  }
}
</style>
