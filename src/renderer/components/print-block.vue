<script setup>
import { toRefs } from 'vue';

import TextBlock from '@/renderer/components/text-block.vue';
import { lineType } from '@/renderer/utils/embedded';
import ButtonBlock from '@/renderer/components/button-block.vue';
import { safeUndefinedCheck } from '@/renderer/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  buttonValCount: Number,
  defaultSetting: Object,
  keyPrefix: String,
  line: Object,
});
const { buttonValCount, defaultSetting, line } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

/**
 * @param {Record<string,*>} img
 * @param {number} index
 */
function getImageStyle(img, index) {
  return {
    background: img.background,
    borderRadius: img.borderRadius ? `${img.borderRadius}px` : 0,
    filter: img.filter,
    height: `${img.height}px`,
    left: `${img.posX}px`,
    objectFit: 'none',
    objectPosition: `-${img.x}px -${img.y}px`,
    position: 'absolute',
    top: `${img.posY}px`,
    width: `${img.width}px`,
    zIndex: index + 1,
  };
}

/**
 * @param {Record<string,*>} img
 * @param {number} index
 * @param {string} fit
 */
function getWholeImageStyle(img, index, fit) {
  return {
    background: img.background,
    borderRadius: img.borderRadius ? `${img.borderRadius}px` : 0,
    filter: img.filter,
    objectFit: fit,
    objectPosition: '50%',
    position: 'absolute',
    width: '100%',
    zIndex: index + 1,
  };
}
</script>

<template>
  <el-col
    :offset="safeUndefinedCheck(line.offset, defaultSetting.colOffset)"
    :span="safeUndefinedCheck(line.width, defaultSetting.colWidth)"
    :style="{
      textAlign: safeUndefinedCheck(line.textAlign, defaultSetting.textAlign),
    }"
  >
    <template v-if="line.type === lineType.button">
      <el-tooltip
        v-if="line.title !== undefined"
        :enterable="false"
        :hide-after="0"
        popper-class="era-tooltip"
      >
        <template #content>
          <template
            v-for="(tLine, i) in line.title.split('\n')"
            :key="`${keyPrefix}-${i}`"
            ><br v-if="i > 0" />{{ tLine }}</template
          >
        </template>
        <button-block
          :button-val-count="buttonValCount"
          :default-setting="defaultSetting"
          :line="line"
          @value-return="emit('value-return', $event)"
        />
      </el-tooltip>
      <button-block
        v-else
        :button-val-count="buttonValCount"
        :default-setting="defaultSetting"
        :line="line"
        @value-return="emit('value-return', $event)"
      />
    </template>
    <el-divider
      v-if="line.type === lineType.divider"
      :border-style="line.border"
      :content-position="line.position"
    >
      {{ line.content }}
    </el-divider>
    <section
      v-if="line.type === lineType.image"
      :style="{
        height: `${line.iHeight}px`,
        position: 'sticky',
        textAlign: 'left',
        width: `${line.iWidth}px`,
      }"
    >
      <img
        v-for="(img, i) in line.images"
        :key="`img-${i}`"
        :alt="`Image-${i + 1}`"
        :src="img.src"
        :style="getImageStyle(img, i)"
      />
    </section>
    <section
      v-if="line.type === lineType['image.whole']"
      :style="{
        paddingBottom: `${Math.ceil(line.ratio)}%`,
        position: 'sticky',
        textAlign: 'left',
      }"
    >
      <img
        v-for="(img, i) in line.images"
        :key="`img-${i}`"
        :alt="`Image-${i + 1}`"
        :src="img.src"
        :style="getWholeImageStyle(img, i, line.fit)"
      />
    </section>
    <el-row
      v-if="line.type === lineType.progress"
      align="middle"
      justify="center"
    >
      <el-col
        :span="line.barWidth"
        :style="{ paddingRight: line.outContent ? '5px' : '' }"
      >
        <el-progress
          :color="line.barColor"
          :percentage="line.percentage"
          :stroke-width="line.height"
          :style="{
            '--era-progress-transition': line.transition || 'none',
          }"
          :text-inside="true"
        >
          <span :style="{ color: line.fontColor }">
            {{ line.inContent }}
          </span>
        </el-progress>
      </el-col>
      <el-col
        v-if="line.outContent"
        :span="24 - line.barWidth"
        :style="{
          color: line.fontColor,
          paddingLeft: line.outContent ? '5px' : '',
          textAlign: line.textAlign,
        }"
      >
        <span>{{ line.outContent }}</span>
      </el-col>
    </el-row>
    <div
      v-if="line.type === lineType.text"
      :style="{
        color: line.color,
        fontSize: line.fontSize,
        fontStyle: line.fontStyle,
        fontWeight: line.fontWeight,
      }"
    >
      <text-block
        :key-prefix="keyPrefix"
        :contents="line.contents"
        :is-list="line.isList"
      />
    </div>
  </el-col>
</template>
