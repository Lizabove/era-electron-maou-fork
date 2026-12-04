<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue';

import {
  getRarityIcon,
  getRoleIcon,
  stripShellEmoji,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  roster: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const listScrollRef = useTemplateRef('listScrollRef');

const SORT_TABS = [
  { acc: 1200, label: '编号' },
  { acc: 1300, label: '状态' },
  { acc: 1400, label: '金币' },
  { acc: 1500, label: '负债' },
];

const GROUP_LABELS = {
  master: '魔王本人',
  unique: '魔王城直属眷属与专属角色',
  summon: '魔界召唤从者与精英魔物娘',
  hero: '地下监牢与随机勇者',
};

const groupedRows = computed(() => {
  const rows = props.roster?.rows || [];
  if (Number(props.roster?.sortSelect || 1200) !== 1200) {
    return [{ key: 'all', title: '', rows }];
  }
  const masterRows = [];
  const otherGroups = [];
  const byKey = new Map();
  for (const row of rows) {
    if (row.cid === 0 || row.group === 'master') {
      masterRows.push(row);
      continue;
    }
    const g = row.group || 'other';
    if (!byKey.has(g)) {
      const bucket = {
        key: g,
        title: GROUP_LABELS[g] || '',
        rows: [],
      };
      byKey.set(g, bucket);
      otherGroups.push(bucket);
    }
    byKey.get(g).rows.push(row);
  }
  const result = [];
  if (masterRows.length > 0) {
    result.push({ key: 'master', title: '', rows: masterRows });
  }
  result.push(...otherGroups);
  return result;
});

watch(
  () => [
    props.roster?.page,
    props.roster?.sortSelect,
    props.roster?.filterMode,
  ],
  async () => {
    await nextTick();
    if (listScrollRef.value) {
      listScrollRef.value.scrollTop = 0;
    }
  },
);

function trigger(acc) {
  if (!props.inputEnabled) return;
  emit('trigger-action', Number(acc));
}

function onWindowKeyDown(event) {
  if (!props.inputEnabled || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return;
  }
  if (event.key === 'ArrowLeft' && props.roster?.canPrevPage) {
    event.preventDefault();
    trigger(997);
  } else if (event.key === 'ArrowRight' && props.roster?.canNextPage) {
    event.preventDefault();
    trigger(998);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown);
});
</script>

<template>
  <section
    data-chara-roster-stage
    class="chara-roster-stage"
    aria-label="角色档案名册"
    @click.stop
  >
    <div class="cr-top-bar">
      <div class="cr-left-tools">
        <div class="cr-sort-tabs">
          <button
            v-for="tab in SORT_TABS"
            :key="`cr-sort-${tab.acc}`"
            type="button"
            class="cr-btn"
            :data-roster-sort="tab.acc"
            :class="{
              'is-active': Number(roster.sortSelect || 1200) === tab.acc,
            }"
            :disabled="!inputEnabled"
            @click="trigger(tab.acc)"
          >
            <span class="acc">[{{ tab.acc }}]</span>{{ tab.label }}
          </button>
        </div>
        <button
          type="button"
          class="cr-btn"
          data-roster-acc="1800"
          :disabled="!inputEnabled"
          @click="trigger(1800)"
        >
          <span class="acc">[1800]</span>{{ roster.filterLabel || '全部显示' }}
        </button>
        <span class="cr-meta-chip">
          第 {{ (roster.page || 0) + 1 }}/{{ roster.totalPages || 1 }} 页
          {{ roster.filteredTotal || 0 }}/{{ roster.total || 0 }} 人
        </span>
      </div>

      <div class="cr-right-tools">
        <button
          type="button"
          class="cr-btn"
          data-roster-acc="1600"
          :disabled="!inputEnabled"
          @click="trigger(1600)"
        >
          <span class="acc">[1600]</span>积极性调整
        </button>
        <button
          type="button"
          class="cr-btn"
          data-roster-acc="1700"
          :disabled="!inputEnabled"
          @click="trigger(1700)"
        >
          <span class="acc">[1700]</span>换号
        </button>
        <button
          type="button"
          class="cr-btn is-exit"
          data-roster-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回据点
        </button>
      </div>
    </div>

    <div class="cr-body-band">
      <button
        type="button"
        class="edge-page-btn"
        data-roster-prev
        :disabled="!inputEnabled || !roster.canPrevPage"
        title="上一页 [997]"
        @click="trigger(997)"
      >
        <span class="edge-arrow">←</span>
        <span class="edge-acc">997</span>
      </button>

      <div ref="listScrollRef" class="cr-list-scroll">
        <div
          v-for="group in groupedRows"
          :key="`cr-grp-${group.key}`"
          class="cr-group"
        >
          <div v-if="group.title" class="cr-group-head"><img v-if="getRoleIcon(group.key)" :src="getRoleIcon(group.key)" alt="" class="cr-group-icon" /><span>{{ group.title }}</span></div>
          <div class="cr-row-list">
            <button
              v-for="row in group.rows"
              :key="`cr-row-${row.cid}`"
              type="button"
              class="cr-row maou-sheen-btn"
              :data-roster-cid="row.cid"
              :disabled="!inputEnabled"
              @click="trigger(row.acc)"
            >
              <span class="cr-row-id">
                <span class="acc">[{{ row.acc }}]</span>
                <span
                  v-if="row.badge?.content"
                  class="cr-state"
                  :style="
                    row.badge.color ? { color: row.badge.color } : undefined
                  "
                >
                  {{ row.badge.content }}
                </span>
                <span
                  v-if="row.categoryBadge?.content"
                  class="cr-cat"
                  :style="
                    row.categoryBadge.color
                      ? { color: row.categoryBadge.color }
                      : undefined
                  "
                >
                  <img v-if="getRarityIcon(row.categoryBadge.content)" :src="getRarityIcon(row.categoryBadge.content)" alt="" class="cr-rarity-icon" /><span>{{ stripShellEmoji(row.categoryBadge.content) }}</span>
                </span>
                <span
                  class="cr-name"
                  :style="row.nameColor ? { color: row.nameColor } : undefined"
                >
                  {{ row.name }}
                </span>
                <span class="cr-lv">Lv.{{ row.lv }}</span>
              </span>

              <span class="cr-row-mid" :title="row.middleTooltip || undefined">
                {{ row.middleText }}
              </span>

              <span class="cr-row-right">
                <span class="cr-bars">
                  HP {{ row.hp }}/{{ row.maxHp }} / 气 {{ row.mp }}/{{
                    row.maxMp
                  }}
                </span>
                <span
                  v-for="(tag, tIdx) in row.tags || []"
                  :key="`tag-${row.cid}-${tIdx}`"
                  class="cr-tag"
                  :style="tag.color ? { color: tag.color } : undefined"
                >
                  {{ tag.content }}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="edge-page-btn"
        data-roster-next
        :disabled="!inputEnabled || !roster.canNextPage"
        title="下一页 [998]"
        @click="trigger(998)"
      >
        <span class="edge-arrow">→</span>
        <span class="edge-acc">998</span>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.chara-roster-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cr-top-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 11px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.3);
}

.cr-left-tools,
.cr-sort-tabs,
.cr-right-tools {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.cr-btn {
  padding: 3px 8px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.3);
  color: #ebe4de;
  cursor: pointer;

  &.is-active {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.16);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.cr-meta-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #c8bdb4;
}

.cr-body-band {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  gap: 8px;
}

.edge-page-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.72);
  border: 1px solid rgba(207, 168, 107, 0.24);
  color: #e4d4b7;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.16);
    border-color: rgba(241, 211, 153, 0.72);
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.24;
    cursor: not-allowed;
  }
}

.edge-arrow {
  font-size: calc(18px * var(--era-ui-scale, 1));
  font-weight: 700;
  line-height: 1;
}

.edge-acc {
  font-family: Consolas, monospace;
  font-size: calc(10px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.cr-list-scroll {
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}

.cr-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cr-group-head {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
  padding-left: 4px;
}

.cr-row-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cr-row {
  display: grid;
  grid-template-columns: minmax(260px, 1.2fr) minmax(160px, 1fr) minmax(
      200px,
      1.1fr
    );
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(22, 18, 29, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.12s;

  &:hover:not(:disabled) {
    background: rgba(34, 28, 45, 0.96);
    border-color: rgba(207, 168, 107, 0.55);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.cr-row-id,
.cr-row-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.cr-row-right {
  justify-content: flex-end;
}

.cr-name {
  font-weight: 600;
}

.cr-lv,
.cr-bars {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #c8bdb4;
}

.cr-row-mid {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b8aea6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cr-state,
.cr-cat,
.cr-tag {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  flex: none;
}

@media (max-width: 1120px) {
  .cr-row {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .cr-row-right {
    justify-content: flex-start;
  }
}

.cr-group-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cr-group-icon {
  width: 18px;
  height: 18px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.cr-cat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.cr-rarity-icon {
  width: 15px;
  height: 15px;
  border-radius: 2px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
