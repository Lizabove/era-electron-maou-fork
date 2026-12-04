<script setup>
// eslint-disable-next-line no-undef
defineProps({
  tooltip: { type: String, default: '消耗半日时段' },
});
</script>

<template>
  <span
    data-time-cost-icon
    class="time-cost-icon"
    :title="tooltip"
    :aria-label="tooltip"
  >
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <path
        d="M3.5 2h9v1.5H11c0 1.9-1.15 3.3-2.3 4.5C9.85 9.2 11 10.6 11 12.5h1.5V14h-9v-1.5H5c0-1.9 1.15-3.3 2.3-4.5C6.15 6.8 5 5.4 5 3.5H3.5V2zm3 1.5c0 1.4.85 2.45 1.5 3.2.65-.75 1.5-1.8 1.5-3.2h-3zm1.5 5.8c-.65.75-1.5 1.8-1.5 3.2h3c0-1.4-.85-2.45-1.5-3.2z"
        fill="currentColor"
      />
    </svg>
  </span>
</template>

<style scoped lang="scss">
.time-cost-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #f0be67;
  flex: none;
  line-height: 1;
  filter: drop-shadow(0 0 4px rgba(240, 190, 103, 0.25));
}
</style>
