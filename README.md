# era-electron-maou-fork

> **第三方修改版声明（GPL-2.0）**：本仓库为 [EraElectron](https://gitgud.io/umaera/engine/era-electron) `v5.0.0`（原作者：UmaERA / 黑奴队长）的第三方修改分支，专为《魔王 Redux》提供现代双栏界面外壳、自定义指针、右键长按快进与运行期健壮性加固。
>
> **开源许可证**：依据原版许可证，本衍生作品（包括所有新增的渲染层 `ModernShell` 组件、指针控制器、内置外壳图标与构建脚本）整体以 **[GNU General Public License v2.0 (GPL-2.0-only)](LICENSE)** 公开分发，不提供任何担保。

## 与上游 v5.0.0 的主要差异

详细文件级清单见 [`FORK-CHANGES.md`](FORK-CHANGES.md)：

1. **现代双栏界面外壳（`src/renderer/shell/` 与 `src/assets/shell/`）**：通过 `era.print(..., { __ui })` 隐式元信息通道驱动左侧状态栏、剧情回看抽屉与 23 个定制化场景视图；在设置中保留「经典单栏 / 现代双栏」切换。
2. **自定义鼠标指针与特效（`src/renderer/styles/maou-cursor.css`、`src/renderer/utils/maou-cursor-controller.js`、`src/assets/cursors/`）**：6 态指针、魔力拖尾与点击涟漪，以及设置弹窗中的「指针与特效」页签。
3. **右键长按连续快进（`src/renderer/app.vue`）**：右键按住 150ms 后以 30ms 节流连续推进 `any` 输入，松开或遇到选项菜单即停。
4. **运行期判空与输入竞态加固（`src/era/model/era-api.js`、`era-api-base.js`、`era-set.js`）**：单调 `inputKey` 防同毫秒冲突、缺失存档/坏 gzip 容错、静态表与全局存档键判空。
5. **第三方身份与版本提示（`src/renderer/components/copyright-dialog.vue`）**：明确标注本引擎为 Maou Redux 第三方修改版、许可证为 `GPL-2.0-only` 并附源码仓库链接。
6. **最小按需静默热更新器（`src/era/hot-updater.js`、`src/background.js`、`src/preload.js`、`src/renderer/app.vue`）**：检测游戏目录 `hot-update.json` 后自动后台按 SHA-256 最小差量拉取变更的脚本/资源与 `app.asar`，在右上角以纯文字显示百分比进度，校验通过后支持点击重载或冷替换重启生效。

## 构建说明

环境要求：Node.js `>=18` 与 `pnpm`。

```bash
# 安装依赖（可跳过 Electron 二进制重复下载）
ELECTRON_SKIP_BINARY_DOWNLOAD=1 pnpm install --frozen-lockfile --ignore-scripts

# 运行渲染层与核心 API 单测
pnpm test

# 构建渲染层与主进程并打包生成 dist_electron/app.asar
pnpm run build:asar
```

如需完整打出 Windows 安装包或解压版目录，可使用上游原有脚本：

```bash
pnpm run local:build
# 或
pnpm run win:pack
```

## 上游参考文档

- [Release Notes](RELEASE.md)
- [Changelogs](CHANGELOG.md)
- [Cross-Platform Version Comparison](COMPATIBILITY.md)
- [Upstream EraElectron Repository](https://gitgud.io/umaera/engine/era-electron)
