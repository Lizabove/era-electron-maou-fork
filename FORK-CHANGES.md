# Fork Changes (vs EraElectron v5.0.0)

- **Upstream Base**: `https://gitgud.io/umaera/engine/era-electron` tag `5.0.0` (`9135bf6b3f05456af4287642da91ce6ab28e453b`)
- **Maintainer**: Lizabove (`https://github.com/Lizabove/era-electron-maou-fork`)
- **Modification Period**: 2026-11-19 ~ 2026-12-04
- **License**: `GPL-2.0-only` (see [`LICENSE`](LICENSE))

## 1. Modified Upstream Files

| File | Dates | Summary of Changes |
|---|---|---|
| `package.json` | 2026-12-04 | Renamed package to `era-electron-maou-fork` (keeping `"version": "5.0.0"` for SDK compatibility), updated repository URL, added `contributors` and `build:asar` script. |
| `README.md` | 2026-12-04 | Added GPL-2.0 third-party fork notice, change summary, and reproducible `app.asar` build instructions. |
| `src/era/model/apis/era-set.js` | 2026-11-26, 2026-12-04 | Added non-string key error guard and optional-chaining null guards on `fieldNames`, `staticData`, `data.maxbase`, and `data[tableName]`. |
| `src/era/model/era-api-base.js` | 2026-11-26, 2026-12-04 | Added null guards for `staticData.chara?.[id]` and `inColRows` columns, plus defensive initialization of `this.global.saves`. |
| `src/era/model/era-api.js` | 2026-11-19 ~ 2026-12-04 | Added monotonic `inputKey` sequence to avoid same-millisecond collisions, missing-save / corrupt-gzip guards in `loadData`, `__ui` pass-through in `print()`, and null guards in `dict` / `printMultiColumns` / `saves`. |
| `src/main.js` | 2026-11-23, 2026-12-04 | Imported `maou-cursor.css` and initialized `initMaouCursor()`. |
| `src/preload.js` | 2026-12-04 | Exposed `window.hotUpdate` IPC bridge for silent background hot-update status and reload/restart actions. |
| `src/background.js` | 2026-12-04 | Integrated `hot-updater.js` with `net.fetch` multi-source diff downloading, manual check menu entry, and deferred `app.asar` cold-swap on quit. |
| `src/renderer/utils/value-utils.js` | 2026-11-19, 2026-12-04 | Set default `window.fontFamily` to `'EraPixel'` and added `window.shell: 'modern'`. |
| `src/renderer/components/text-block.vue` | 2026-11-23, 2026-12-04 | Replaced inline `cursor: 'help'` with `data-tooltip-only="true"` and changed `lineHeight` to `'inherit'`. |
| `src/renderer/components/config-dialog.vue` | 2026-11-19 ~ 2026-12-04 | Added classic/modern shell selector, "指针与特效" cursor preferences tab, and `data-tooltip-only` markers. |
| `src/renderer/components/copyright-dialog.vue` | 2026-12-04 | Clearly identified the build as `ERA-Electron（Maou Redux 第三方修改版）`, added `GPL-2.0-only` notice and link to `https://github.com/Lizabove/era-electron-maou-fork` alongside upstream credits. |
| `src/renderer/app.vue` | 2026-11-19 ~ 2026-12-04 | Added `ModernShell` layout switching, `config.__ui` intent dispatch, backlog & soft-clear watermarks, right-mouse-button hold fast-forward, busy cursor scheduling, `hideInput`, `hasUnretiredButtons`, defensive null checks, top-right pure-text hot-update progress badge, and `window.ere.showShellState()`. |
| `src/renderer/app.test.js`, `src/renderer/components/config-dialog.test.js`, `src/renderer/components/text-block.test.js`, `src/renderer/components/copyright-dialog.test.js` | 2026-11-19 ~ 2026-12-04 | Updated unit tests covering the added behaviors, hot-update badge, and fork attribution. |

## 2. Added Files (Licensed under GPL-2.0-only)

- `scripts/pack-asar.cjs`: Standalone reproducible script to build and pack `dist_electron/app.asar`.
- `src/era/hot-updater.js`, `src/era/hot-updater.test.js`: Per-file SHA-256 diff hot-updater with mirror fallback, progress percentage reporting, and deferred Windows `app.asar` cold-swapper.
- `src/renderer/shell/*`: `ModernShell.vue`, `shell-store.js`, `shell-assets.js`, `shell-motion.scss`, `StorySidebar.vue`, `BacklogDrawer.vue`, `InspectModal.vue`, `GaugeBar.vue`, `BannerParticles.vue`, `SubpageHeaderBar.vue`, `paging-utils.js`, `TimeCostIcon.vue`, 23 game stage components, and 4 Vitest suites.
- `src/renderer/styles/maou-cursor.css`, `src/renderer/utils/maou-cursor-controller.js`, `src/renderer/utils/maou-cursor-controller.test.js`, `src/assets/cursors/*.svg`: Custom cursor visuals and trail/ripple effects.
- `src/assets/shell/*`: WebP banners, icons, and `asset-manifest.json` compiled into `app.asar`.
