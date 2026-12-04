<script setup>
/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: clearly label this build as a third-party GPL-2.0 fork of EraElectron 5.0.0 and link to fork source.
 */
import { toRefs } from 'vue';

import { getGameVersion } from '@/renderer/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  appVersion: String,
  gameBase: Object,
  visible: Boolean,
});
const { appVersion, gameBase, visible } = toRefs(props);

// eslint-disable-next-line no-undef
const emit = defineEmits(['copyright-close']);
</script>

<template>
  <el-dialog
    :model-value="visible"
    width="80%"
    @close="emit('copyright-close')"
  >
    <template #header>
      <div style="text-align: center">版权信息</div>
    </template>
    <el-descriptions :column="4" size="large" title="游戏基本信息">
      <template v-if="gameBase.author">
        <el-descriptions-item label="游戏名称">
          {{ gameBase.title }} @ {{ gameBase.gameCode }}
        </el-descriptions-item>
        <el-descriptions-item label="作者">
          <template
            v-for="(author, i) in gameBase.author.split('|')"
            :key="`author-${i}`"
            ><el-divider v-if="i > 0" direction="vertical" />{{
              author.replace(/^\s+|\s+$/, '')
            }}</template
          >
        </el-descriptions-item>
        <el-descriptions-item label="版本">
          {{ gameBase.versionName ?? getGameVersion(gameBase.version) }}
        </el-descriptions-item>
        <el-descriptions-item
          v-if="
            typeof gameBase['site'] === 'string' &&
            gameBase['site'].startsWith('http')
          "
          label="发布页"
        >
          <el-link :href="gameBase['site']" target="_blank" type="warning">
            点击跳转
          </el-link>
        </el-descriptions-item>
        <el-descriptions-item label="游戏发布时间">
          {{ gameBase['year'] }}
        </el-descriptions-item>
        <el-descriptions-item label="最低支持版本">
          {{ getGameVersion(gameBase['allowVersion']) }}
        </el-descriptions-item>
        <el-descriptions-item label="追加信息">
          {{ gameBase.info }}
        </el-descriptions-item>
      </template>
      <template v-else>
        <el-descriptions-item label="未知">
          未加载游戏，还什么都不知道哦
        </el-descriptions-item>
      </template>
    </el-descriptions>
    <el-descriptions size="large" title="引擎信息">
      <el-descriptions-item label="名称">
        ERA-Electron（Maou Redux 第三方修改版）
      </el-descriptions-item>
      <el-descriptions-item label="版本">
        {{ appVersion }}（基于上游 5.0.0 修改）
      </el-descriptions-item>
      <el-descriptions-item label="发布时间">2023 ～</el-descriptions-item>
      <el-descriptions-item label="原版开发">黑奴队长</el-descriptions-item>
      <el-descriptions-item label="原版例程 & 测试">
        无名路人<el-divider direction="vertical" />黑奴队长
      </el-descriptions-item>
      <el-descriptions-item label="修改与维护">
        Lizabove（2026-11 ～ 2026-12）
      </el-descriptions-item>
      <el-descriptions-item label="开源协议">
        GPL-2.0-only（无任何担保，可按 GPL-2.0 自由获取源码、修改与再分发）
      </el-descriptions-item>
      <el-descriptions-item label="修改版源码">
        <el-link
          href="https://github.com/Lizabove/era-electron-maou-fork"
          target="_blank"
          type="warning"
        >
          GitHub 仓库
        </el-link>
      </el-descriptions-item>
      <el-descriptions-item label="上游原版发布页">
        <el-link
          href="https://gitgud.io/umaera/engine/era-electron/-/releases/permalink/latest"
          target="_blank"
          type="warning"
        >
          点击跳转
        </el-link>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
