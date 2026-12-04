<script setup>
import { toRefs } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  buttonValCount: Number,
  defaultSetting: Object,
  line: Object,
});
const { buttonValCount, line } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

/**
 * @param {string} color
 * @param {button} [isButton]
 */
function getButtonStyle(color, isButton) {
  if (isButton) {
    return {
      marginTop: '1px',
      marginBottom: '1px',
    };
  }
  if (!color) {
    return {};
  }
  return {
    '--el-button-disabled-text-color': `${color}7f`,
    '--el-button-hover-link-text-color': `${color}7f`,
    '--el-button-text-color': color,
  };
}
</script>

<template>
  <el-badge
    :hidden="!line.isButton || !line.badge"
    :is-dot="line.badge === 'dot'"
    :value="line.badge"
    type="success"
  >
    <el-button
      :color="line.color"
      :disabled="!!line.disabled || line.valCount < buttonValCount"
      :link="!line.isButton"
      :style="getButtonStyle(line.color, line.isButton)"
      :type="line.buttonType"
      @click.stop="emit('value-return', line.accelerator)"
    >
      <span
        :style="{
          fontSize: line.fontSize,
          textAlign: line.inTextAlign,
          lineHeight: 'calc(150% - 6px)',
        }"
      >
        <template
          v-for="(content, index) in line.contents"
          :key="`button-${index}`"
          ><br v-if="index" />{{ content }}</template
        >
      </span>
    </el-button>
  </el-badge>
</template>

<style scoped lang="scss"></style>
