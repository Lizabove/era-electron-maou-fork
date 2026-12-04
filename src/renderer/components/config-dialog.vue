<script setup>
/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-11-19 ~ 2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: add classic/modern shell selector, cursor & effects settings tab, and data-tooltip-only markers.
 */
import { ref, toRaw } from 'vue';

import {
  getCursorPrefs,
  updateCursorPrefs,
} from '@/renderer/utils/maou-cursor-controller';
import {
  getEmptyConfigForm,
  safelyGetObjectEntry,
} from '@/renderer/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  gameConfig: Object,
  visible: Boolean,
});

const activeTab = ref('system');

// eslint-disable-next-line no-undef
const emit = defineEmits(['config-close', 'save-and-close', 'save-and-reload']);

const configForm = ref(getEmptyConfigForm());
const cursorPrefs = ref(getCursorPrefs());

function onCursorPrefChange(patch) {
  cursorPrefs.value = updateCursorPrefs(patch);
}

const fonts = {
  'EraMono SC': '等距时代黑体',
  'SYYuanti SC': '思源圆体',
  EraPixel: 'ERA Pixel',
};

function checkFixedEntry(_entry) {
  return (
    safelyGetObjectEntry(props.gameConfig, `fixed.${_entry}`) !== undefined
  );
}

function fixedTooltip(_entry) {
  if (checkFixedEntry(_entry)) {
    return '（开发者已锁定此项）';
  }
  return '';
}

function initConfigForm() {
  cursorPrefs.value = getCursorPrefs();
  configForm.value = getEmptyConfigForm();
  Object.keys(configForm.value['system']).forEach((e) => {
    const entry = safelyGetObjectEntry(props.gameConfig, `config.system.${e}`);
    if (Array.isArray(entry)) {
      entry.forEach((t) =>
        configForm.value['system']['extendedCharaTables'].push(t),
      );
    } else {
      configForm.value['system'][e] = entry ?? configForm.value['system'][e];
    }
  });
  Object.keys(configForm.value['window']).forEach(
    (e) =>
      (configForm.value['window'][e] =
        safelyGetObjectEntry(props.gameConfig, `config.window.${e}`) ??
        configForm.value['window'][e]),
  );
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    style="--el-font-size-base: 14px"
    width="60%"
    @close="emit('config-close')"
    @open="initConfigForm"
  >
    <template #header>
      <div style="text-align: center; font-weight: bold">游戏设置</div>
    </template>
    <el-scrollbar max-height="480px">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="系统" name="system">
          <el-form label-position="left" label-width="160px">
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`跳过游戏加载日志输出并输出 _Replace.csv 中的内容${fixedTooltip(
                    'system._replace',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">启用_Replace.csv</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system._replace"
                :active-value="true"
                :disabled="checkFixedEntry('system._replace')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`将存档保存为普通 JSON 文件或压缩保存，不影响全局存档；如想导出安卓版可用存档请将此项改为普通 JSON 文件然后存档！${fixedTooltip(
                    'system.saveCompressedData',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">
                    存档文件格式
                    <span style="color: red; font-weight: bold">！</span>
                  </span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.saveCompressedData"
                :active-value="true"
                :disabled="checkFixedEntry('system.saveCompressedData')"
                :inactive-value="false"
                active-text="压缩文件"
                inactive-text="普通JSON文件"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`启用图片显示和音频播放${fixedTooltip(
                    'system.resource',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">启用资源</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.resource"
                :active-value="true"
                :disabled="checkFixedEntry('system.resource')"
                :inactive-value="false"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏中支持的存档数量，不影响游戏存读档界面显示${fixedTooltip(
                    'system.saveFiles',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">存档数量</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.system.saveFiles"
                :disabled="checkFixedEntry('system.saveFiles')"
                :max="99"
                :min="10"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`自动压缩连续两个以上的空行和分隔符${fixedTooltip(
                    'system.collapseBlankLines',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">自动压缩空行</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.collapseBlankLines"
                :active-value="true"
                :disabled="checkFixedEntry('system.collapseBlankLines')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`是否在用户输入后隐藏输入值${fixedTooltip(
                    'system.hideUserInput',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">隐藏用户输入</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.hideUserInput"
                :active-value="true"
                :disabled="checkFixedEntry('system.hideUserInput')"
                :inactive-value="false"
                active-text="隐藏"
                inactive-text="仍然输出"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`是否禁用清屏指令（禁用可能导致游戏变卡）${fixedTooltip(
                    'system.disableClear',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">禁止清屏</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.system.disableClear"
                :active-value="true"
                :disabled="checkFixedEntry('system.disableClear')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="窗口" name="window">
          <el-form label-position="left" label-width="160px">
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏窗口的宽度，以像素为单位${fixedTooltip(
                    'window.width',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">宽度（像素）</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.width"
                :disabled="checkFixedEntry('window.width')"
                :max="3840"
                :min="640"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏窗口的高度，以像素为单位${fixedTooltip(
                    'window.height',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">高度（像素）</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.height"
                :disabled="checkFixedEntry('window.height')"
                :max="2160"
                :min="480"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏字体${fixedTooltip('window.fontFamily')}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">字体</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="configForm.window.fontFamily"
                :disabled="checkFixedEntry('window.fontFamily')"
              >
                <el-radio
                  v-for="(n, v) in fonts"
                  :key="`font-${n}`"
                  :value="v"
                  :style="`font-family: '${v}', serif`"
                >
                  <el-tooltip>
                    <template #content>
                      <span :style="`font-family: '${v}', serif`">
                        欢迎使用 EraElectron<br />Welcome to use EraElectron
                      </span>
                    </template>
                    {{ n }}
                  </el-tooltip>
                </el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏字体大小，以像素为单位${fixedTooltip(
                    'window.fontSize',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">字号（像素）</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.fontSize"
                :disabled="checkFixedEntry('window.fontSize')"
                :max="36"
                :min="6"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`游戏音量大小${fixedTooltip('window.audio')}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">音量</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.audio"
                :disabled="checkFixedEntry('window.audio')"
                :max="100"
                :min="0"
                show-input
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`加载游戏后自动将窗口最大化${fixedTooltip(
                    'window.autoMax',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">自动最大化</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="configForm.window.autoMax"
                :active-value="true"
                :disabled="checkFixedEntry('window.autoMax')"
                :inactive-value="false"
                active-text="是"
                inactive-text="否"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`屏幕的方向（在 ere.app 中有效）${fixedTooltip(
                    'window.orientation',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">屏幕方向（安卓）</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="configForm.window.orientation"
                :disabled="checkFixedEntry('window.orientation')"
              >
                <el-radio :value="0">强制竖屏</el-radio>
                <el-radio :value="1">自动</el-radio>
                <el-radio :value="2">强制横屏</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`切换界面布局：经典单栏 / 现代双栏${fixedTooltip(
                    'window.shell',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">界面外壳</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="configForm.window.shell"
                :disabled="checkFixedEntry('window.shell')"
              >
                <el-radio value="classic">经典单栏</el-radio>
                <el-radio value="modern">现代双栏</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  :content="`屏幕最大显示行数（禁用清屏指令时可用）${fixedTooltip(
                    'window.limit',
                  )}`"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">屏幕行数限制</span>
                </el-tooltip>
              </template>
              <el-slider
                v-model="configForm.window.limit"
                :disabled="
                  checkFixedEntry('window.limit') ||
                  !configForm.system.disableClear
                "
                :max="1024"
                :min="64"
                show-input
              />
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="指针与特效" name="cursor">
          <el-form label-position="left" label-width="160px">
            <el-form-item>
              <template #label>
                <el-tooltip
                  content="启用魔王专属 6 态哥特暗金鼠标指针；关闭后立即恢复系统原生指针"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">专属鼠标指针</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="cursorPrefs.enabled"
                data-cursor-pref="enabled"
                :active-value="true"
                :inactive-value="false"
                active-text="开启"
                inactive-text="系统原生"
                @change="onCursorPrefChange({ enabled: $event })"
              />
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  content="在高分辨率或系统缩放屏幕下可切换为 40px 偏大档位"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">指针尺寸</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="cursorPrefs.size"
                data-cursor-pref="size"
                :disabled="!cursorPrefs.enabled"
                @change="onCursorPrefChange({ size: $event })"
              >
                <el-radio value="standard">标准 (32px)</el-radio>
                <el-radio value="large">偏大 (40px)</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  content="移动指针时的轻量魔力拖尾（静止时自动休眠，不占用 CPU）"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">拖尾特效</span>
                </el-tooltip>
              </template>
              <el-radio-group
                v-model="cursorPrefs.trailMode"
                data-cursor-pref="trailMode"
                :disabled="!cursorPrefs.enabled"
                @change="onCursorPrefChange({ trailMode: $event })"
              >
                <el-radio value="both">光带 + 星尘</el-radio>
                <el-radio value="ribbon">仅光带</el-radio>
                <el-radio value="sparks">仅星尘</el-radio>
                <el-radio value="off">关闭</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item>
              <template #label>
                <el-tooltip
                  content="左键点击时在指针热点处扩散暗红墨韵涟漪"
                  popper-class="era-tooltip"
                >
                  <span data-tooltip-only="true">点击涟漪</span>
                </el-tooltip>
              </template>
              <el-switch
                v-model="cursorPrefs.ripple"
                data-cursor-pref="ripple"
                :disabled="!cursorPrefs.enabled"
                :active-value="true"
                :inactive-value="false"
                active-text="开启"
                inactive-text="关闭"
                @change="onCursorPrefChange({ ripple: $event })"
              />
            </el-form-item>
          </el-form>
          <div style="font-size: 12px; color: #9e938d; margin-top: 4px">
            指针与特效设置会即时生效并自动保存至本地，无需重载游戏。
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-scrollbar>
    <template #footer>
      <el-button
        type="success"
        @click="emit('save-and-close', toRaw(configForm))"
      >
        保存并关闭
      </el-button>
      <el-button
        type="danger"
        @click="emit('save-and-reload', toRaw(configForm))"
      >
        保存并重载游戏
      </el-button>
      <el-button @click="emit('config-close')">关闭</el-button>
    </template>
  </el-dialog>
</template>
