<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue';

import { getSaveIcon } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  saveload: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const isSave = computed(() => props.saveload?.kind === 'save');
const slots = computed(() => props.saveload?.slots || []);
const autosaveSlot = computed(() => props.saveload?.autosaveSlot || null);
const prevAcc = computed(() => Number(props.saveload?.prevAcc ?? 101));
const nextAcc = computed(() => Number(props.saveload?.nextAcc ?? 102));
const canPrevPage = computed(() =>
  typeof props.saveload?.canPrevPage === 'boolean'
    ? props.saveload.canPrevPage
    : Number(props.saveload?.page || 1) > 1,
);
const canNextPage = computed(() =>
  typeof props.saveload?.canNextPage === 'boolean'
    ? props.saveload.canNextPage
    : Number(props.saveload?.page || 1) <
      Number(props.saveload?.totalPages || 5),
);
const quickActions = computed(() =>
  (props.saveload?.quickActions || []).filter(
    (act) =>
      Number(act?.acc) !== prevAcc.value && Number(act?.acc) !== nextAcc.value,
  ),
);

function padSlot(n) {
  return String(n).padStart(2, '0');
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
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
  if (event.key === 'ArrowLeft' && canPrevPage.value) {
    event.preventDefault();
    trigger(prevAcc.value);
  } else if (event.key === 'ArrowRight' && canNextPage.value) {
    event.preventDefault();
    trigger(nextAcc.value);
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
    data-saveload-stage
    class="saveload-stage"
    :aria-label="isSave ? '保存存档' : '读取存档'"
    @click.stop
  >
    <div class="sl-top-bar">
      <div class="sl-info">
        <span class="sl-mode-tag" :class="{ 'is-save': isSave }">
          {{ isSave ? '保存存档' : '读取存档' }}
        </span>
        <span v-if="saveload.storyName" class="sl-story-chip">
          『{{ saveload.storyName }}』
        </span>
        <span class="sl-page-chip">
          第 {{ saveload.page || 1 }} / {{ saveload.totalPages || 5 }} 页 槽位
          {{ saveload.slotRange || '0–19' }}
        </span>
        <span class="sl-count-chip">
          本页已存 {{ saveload.occupiedCount || 0 }} 槽
        </span>
      </div>
      <div class="sl-actions">
        <button
          v-for="act in quickActions"
          :key="`sl-act-${act.acc}`"
          type="button"
          class="sl-act-btn"
          :class="{ 'is-exit': Boolean(act.isExit) }"
          :disabled="!inputEnabled || Boolean(act.disabled)"
          @click="trigger(act.acc, Boolean(act.disabled))"
        >
          <span class="acc">[{{ act.acc }}]</span>
          <span>{{ act.label }}</span>
        </button>
      </div>
    </div>

    <div class="sl-body-band">
      <button
        type="button"
        class="edge-page-btn is-prev"
        data-saveload-prev
        :disabled="!inputEnabled || !canPrevPage"
        :title="`上一页 [${prevAcc}]`"
        @click="trigger(prevAcc, !canPrevPage)"
      >
        <span class="edge-arrow">←</span>
        <span class="edge-acc">{{ prevAcc }}</span>
      </button>

      <div class="sl-scroll-wrap">
        <button
          v-if="!isSave && autosaveSlot"
          type="button"
          class="autosave-card maou-sheen-btn"
          data-slot-acc="99"
          :class="{ 'is-last-load': autosaveSlot.isLastLoad }"
          :disabled="!inputEnabled"
          @click="trigger(99)"
        >
          <div class="slot-head">
            <span class="slot-id">
              <img
                v-if="getSaveIcon('auto')"
                :src="getSaveIcon('auto')"
                alt=""
                class="slot-seal-icon"
              />
              <span class="acc">[99]</span> 自动存档
            </span>
            <span v-if="autosaveSlot.isLastLoad" class="slot-badge is-load">
              最近读档
            </span>
          </div>
          <div class="slot-comment">{{ autosaveSlot.comment }}</div>
        </button>

        <div class="slot-grid">
          <button
            v-for="slot in slots"
            :key="`slot-${slot.slot}`"
            type="button"
            class="slot-card maou-sheen-btn"
            :data-slot-acc="slot.acc"
            :class="{
              'is-empty': !slot.occupied,
              'is-last-load': slot.isLastLoad,
              'is-last-save': slot.isLastSave,
              'is-clear-slot': slot.isClearSlot && slot.occupied,
            }"
            :disabled="!inputEnabled || !slot.clickable"
            @click="trigger(slot.acc, !slot.clickable)"
          >
            <div class="slot-head">
              <span class="slot-id">
                <img
                  v-if="getSaveIcon(slot.occupied ? 'filled' : 'empty')"
                  :src="getSaveIcon(slot.occupied ? 'filled' : 'empty')"
                  alt=""
                  class="slot-seal-icon"
                />
                <span class="acc">[{{ padSlot(slot.slot) }}]</span>
                {{ slot.occupied ? '存档位' : '空槽位' }}
              </span>
              <span class="slot-badges">
                <span
                  v-if="slot.isClearSlot && slot.occupied"
                  class="slot-badge is-clear"
                >
                  通关槽
                </span>
                <span v-if="slot.isLastSave" class="slot-badge is-save">
                  最近存档
                </span>
                <span v-else-if="slot.isLastLoad" class="slot-badge is-load">
                  最近读档
                </span>
              </span>
            </div>
            <div class="slot-comment">
              {{ slot.occupied ? slot.comment : '空白槽位' }}
            </div>
          </button>
        </div>
      </div>

      <button
        type="button"
        class="edge-page-btn is-next"
        data-saveload-next
        :disabled="!inputEnabled || !canNextPage"
        :title="`下一页 [${nextAcc}]`"
        @click="trigger(nextAcc, !canNextPage)"
      >
        <span class="edge-arrow">→</span>
        <span class="edge-acc">{{ nextAcc }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.saveload-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.sl-body-band {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.sl-scroll-wrap {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-right: 4px;
}

.edge-page-btn {
  flex: none;
  width: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 5px;
  font-family: inherit;
  background: rgba(21, 17, 29, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #f1d399;
  cursor: pointer;
  transition: all 0.14s ease;

  .edge-arrow {
    font-size: calc(20px * var(--era-ui-scale, 1));
    font-weight: 700;
    line-height: 1;
  }

  .edge-acc {
    font-family: Consolas, monospace;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    color: #9e938d;
  }

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.2);
    border-color: #f1d399;
    color: #fff6e0;

    .edge-acc {
      color: #f1d399;
    }
  }

  &:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }
}

.sl-top-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.3);
}

.sl-info,
.sl-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.sl-mode-tag {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(100, 149, 237, 0.2);
  border: 1px solid rgba(100, 149, 237, 0.5);
  color: #cfe0ff;

  &.is-save {
    background: rgba(78, 201, 139, 0.18);
    border-color: rgba(78, 201, 139, 0.48);
    color: #b4f5d2;
  }
}

.sl-story-chip {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #f6ead6;
  font-weight: 600;
}

.sl-page-chip,
.sl-count-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #c8bdb4;
}

.sl-act-btn {
  padding: 4px 9px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;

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
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.autosave-card {
  flex: none;
  width: 100%;
  text-align: left;
  font-family: inherit;
  padding: 9px 12px;
  border-radius: 5px;
  background: rgba(26, 30, 46, 0.9);
  border: 1px solid rgba(100, 149, 237, 0.5);
  border-left: 3px solid #6495ed;
  color: #ece5df;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #9ec0ff;
    background: rgba(34, 40, 62, 0.96);
  }
}

.slot-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.slot-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 11px;
  border-radius: 5px;
  text-align: left;
  font-family: inherit;
  background: rgba(22, 18, 29, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.24);
  border-left: 3px solid #cfa86b;
  color: #ece5df;
  cursor: pointer;
  transition: all 0.12s;

  &.is-last-load {
    border-color: rgba(0, 191, 255, 0.5);
    border-left-color: deepskyblue;
  }

  &.is-last-save {
    border-color: rgba(144, 238, 144, 0.55);
    border-left-color: lightgreen;
  }

  &.is-clear-slot {
    border-color: rgba(255, 215, 0, 0.55);
    background: rgba(36, 30, 22, 0.88);
  }

  &.is-empty {
    border-style: dashed;
    border-color: rgba(255, 255, 255, 0.14);
    border-left: 3px dashed rgba(160, 150, 145, 0.4);
    background: rgba(16, 14, 21, 0.6);
    color: #8f8680;
  }

  &:hover:not(:disabled) {
    background: rgba(35, 29, 45, 0.96);
    border-color: #cfa86b;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.slot-id {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #e4d8ce;
}

.slot-badges {
  display: flex;
  gap: 4px;
}

.slot-badge {
  font-size: calc(10px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 0 5px;
  border-radius: 3px;

  &.is-load {
    background: rgba(0, 191, 255, 0.18);
    color: #8ce4ff;
  }

  &.is-save {
    background: rgba(144, 238, 144, 0.18);
    color: #b8f7b8;
  }

  &.is-clear {
    background: rgba(255, 215, 0, 0.18);
    color: #ffe380;
  }
}

.slot-comment {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #cfc5be;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 4px;
}

@media (max-width: 820px) {
  .slot-grid {
    grid-template-columns: 1fr;
  }
}

.slot-id {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.slot-seal-icon {
  width: 18px;
  height: 18px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
