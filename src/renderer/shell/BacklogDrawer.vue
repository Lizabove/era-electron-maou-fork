<script setup>
import { nextTick, useTemplateRef, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  open: { type: Boolean, default: false },
  passages: { type: Array, default: () => [] },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['close']);

const listRef = useTemplateRef('listRef');

watch(
  () => [props.open, props.passages.length],
  async ([isOpen]) => {
    if (isOpen) {
      await nextTick();
      if (listRef.value) {
        listRef.value.scrollTop = listRef.value.scrollHeight;
      }
    }
  },
);
</script>

<template>
  <div
    v-if="open"
    class="backlog-mask"
    role="dialog"
    aria-modal="true"
    aria-label="回看记录"
    @click.self="emit('close')"
  >
    <div class="backlog-modal" @click.stop>
      <div class="backlog-head">
        <h2>
          回看记录
          <span class="backlog-sub">{{ passages.length }} 幕</span>
        </h2>
        <button type="button" class="backlog-close" @click="emit('close')">
          关闭 [Esc]
        </button>
      </div>
      <div ref="listRef" class="backlog-body">
        <div v-if="passages.length === 0" class="backlog-empty">
          暂无回看记录
        </div>
        <article
          v-for="entry in passages"
          :key="`bl-${entry.id}`"
          class="backlog-entry"
        >
          <header class="backlog-entry-head">
            <span>#{{ entry.seq }}</span>
            <span v-if="entry.title">{{ entry.title }}</span>
          </header>
          <div class="backlog-lines">
            <template v-for="(item, idx) in entry.items" :key="`bi-${idx}`">
              <div v-if="item.kind === 'divider'" class="backlog-divider">
                {{ item.text }}
              </div>
              <div v-else-if="item.kind === 'choices'" class="backlog-choices">
                <span
                  v-for="(lbl, j) in item.items"
                  :key="`bc-${j}`"
                  class="choice-chip"
                >
                  {{ lbl }}
                </span>
              </div>
              <p
                v-else
                class="backlog-p"
                :style="item.color ? { color: item.color } : {}"
              >
                {{ item.text }}
              </p>
            </template>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.backlog-mask {
  position: fixed;
  inset: 0;
  background: rgba(6, 4, 9, 0.74);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 75;
}

.backlog-modal {
  width: min(860px, 90vw);
  max-height: 82vh;
  background: linear-gradient(180deg, #17121d 0%, #100d15 100%);
  border: 1px solid rgba(207, 168, 107, 0.42);
  border-radius: 5px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #ebe4de;
}

.backlog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.28);

  h2 {
    margin: 0;
    font-family: 'Noto Serif SC', Georgia, serif;
    font-size: calc(18px * var(--era-ui-scale, 1));
    color: #f4e3c5;
  }
}

.backlog-sub {
  font-family: 'Microsoft YaHei UI', sans-serif;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 400;
  color: #9e938d;
}

.backlog-close {
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #b4a9a2;
  padding: 4px 11px;
  border-radius: 3px;
  cursor: pointer;
  font-size: calc(12.5px * var(--era-ui-scale, 1));

  &:hover {
    border-color: #cfa86b;
    color: #fff;
  }
}

.backlog-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.backlog-empty {
  color: #8f847e;
  font-size: calc(14px * var(--era-ui-scale, 1));
  text-align: center;
  padding: 36px 12px;
}

.backlog-entry {
  padding-bottom: 12px;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.1);

  &:last-child {
    border-bottom: none;
  }
}

.backlog-entry-head {
  display: flex;
  gap: 10px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-bottom: 5px;
  font-family: Consolas, monospace;
}

.backlog-p {
  margin: 0 0 5px;
  font-size: calc(15px * var(--era-ui-scale, 1));
  line-height: 1.7;
  white-space: pre-wrap;

  &:last-child {
    margin-bottom: 0;
  }
}

.backlog-divider {
  margin: 6px 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e845a;
}

.backlog-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 6px;
}

.choice-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.08);
  border: 1px solid rgba(207, 168, 107, 0.24);
  color: #d6c5ad;
}
</style>
