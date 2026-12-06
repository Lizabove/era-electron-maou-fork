# Fork Changes (vs EraElectron v5.0.0)

- **Upstream Base**: `https://gitgud.io/umaera/engine/era-electron` tag `5.0.0` (`9135bf6b3f05456af4287642da91ce6ab28e453b`)
- **Maintainer**: Lizabove (`https://github.com/Lizabove/era-electron-maou-fork`)
- **Modification Period**: 2026-11-19 ~ 2026-12-06
- **License**: `GPL-2.0-only` (see [`LICENSE`](LICENSE))

## 1. Modified Upstream Files

| File | Dates | Summary of Changes |
|---|---|---|
| `package.json` | 2026-12-04 | Renamed package to `era-electron-maou-fork` (keeping `"version": "5.0.0"` for SDK compatibility), updated repository URL, added `contributors` and `build:asar` script. |
| `README.md` | 2026-12-04 | Added GPL-2.0 third-party fork notice, change summary, and reproducible `app.asar` build instructions. |
| `src/era/model/apis/era-set.js` | 2026-11-26, 2026-12-04 | Added non-string key error guard and optional-chaining null guards on `fieldNames`, `staticData`, `data.maxbase`, and `data[tableName]`. |
| `src/era/model/era-api-base.js` | 2026-11-26, 2026-12-04 | Added null guards for `staticData.chara?.[id]` and `inColRows` columns, plus defensive initialization of `this.global.saves`. |
| `src/era/model/era-api.js` | 2026-11-19 ~ 2026-12-04 | Added monotonic `inputKey` sequence to avoid same-millisecond collisions, missing-save / corrupt-gzip guards in `loadData`, `__ui` pass-through in `print()`, and null guards in `dict` / `printMultiColumns` / `saves`. |
| `src/era/model/era-resource.js`, `src/era/model/era-start.js` | 2026-12-05 | Cherry-picked upstream `358e7f5` to normalize `eeip://` and `emip://` protocol URLs with `/` separators on Windows. |
| `src/era/model/era-class.test.js`, `test-resources/ere/era-electron.js` | 2026-12-05 | Cherry-picked upstream `49a3776` (`setPath` Windows assertion) and dereferenced SDK symlink fixture so full Vitest suite passes on Windows. |
| `src/main.js` | 2026-11-23, 2026-12-04 | Imported `maou-cursor.css` and initialized `initMaouCursor()`. |
| `src/preload.js` | 2026-12-04 | Exposed `window.hotUpdate` IPC bridge for silent background hot-update status and reload/restart actions. |
| `src/background.js` | 2026-12-04, 2026-12-06 | Integrated `hot-updater.js` with `net.fetch` multi-source diff downloading, manual check menu entry, `rawExistsSync` check for packaged `app.asar`, and deferred `app.asar` cold-swap on quit. |
| `src/renderer/utils/value-utils.js` | 2026-11-19, 2026-12-04 | Set default `window.fontFamily` to `'EraPixel'` and added `window.shell: 'modern'`. |
| `src/renderer/components/text-block.vue` | 2026-11-23, 2026-12-04, 2026-12-06 | Replaced inline `cursor: 'help'` with `data-tooltip-only="true"`, inherited `lineHeight`, and passed through `span.textDecoration` for strikethrough styling. |
| `src/renderer/components/config-dialog.vue` | 2026-11-19 ~ 2026-12-04 | Added classic/modern shell selector, "指针与特效" cursor preferences tab, and `data-tooltip-only` markers. |
| `src/renderer/components/copyright-dialog.vue` | 2026-12-04 | Clearly identified the build as `ERA-Electron（Maou Redux 第三方修改版）`, added `GPL-2.0-only` notice and link to `https://github.com/Lizabove/era-electron-maou-fork` alongside upstream credits. |
| `src/renderer/app.vue` | 2026-11-19 ~ 2026-12-06 | Added `ModernShell` layout switching, `config.__ui` intent dispatch, backlog & soft-clear watermarks, right-mouse-button hold fast-forward (including transition pre-hold), busy cursor scheduling, `hideInput`, carousel Space pause (`__PAUSE_TOGGLE__`), high-DPI scroll fixes, `hasUnretiredButtons`, defensive null checks, top-right pure-text hot-update progress badge, and `window.ere.showShellState()`. |
| `src/renderer/shell/ModernShell.vue`, `src/renderer/shell/BattleHudBanner.vue` | 2026-12-06 | Added global `window` Space/Enter/any-key fast-forward forwarding while respecting open overlays, carousel Space pause toggle & indicator, single-step advance (`__STEP_NEXT__`) decoupled from explicit fast-forward (`__FAST_FORWARD__`) with stray-key guard (`v5.0.0-maou.6`), high-DPI scroll fixes, plus clickable battle banner and `[快进跳过]` button when battle playback can be skipped. |
| `src/renderer/app.test.js`, `src/renderer/components/config-dialog.test.js`, `src/renderer/components/text-block.test.js`, `src/renderer/components/copyright-dialog.test.js` | 2026-11-19 ~ 2026-12-06 | Updated unit tests covering the added behaviors, battle fast-forward interactions, hot-update badge, and fork attribution. |

## 2. Added Files (Licensed under GPL-2.0-only)

- `scripts/pack-asar.cjs`: Standalone reproducible script to build and pack `dist_electron/app.asar`.
- `src/era/hot-updater.js`, `src/era/hot-updater.test.js`: Per-file SHA-256 diff hot-updater with mirror fallback, progress percentage reporting, `original-fs` / `process.noAsar` raw `.asar` archive reading (fixing packaged Electron `ENOENT`), `app.asar.download` staging filename, `$asarSwapped` rollback guard in the deferred Windows cold-swapper (`v5.0.0-maou.5`), `cmd.exe /d /c powershell.exe -EncodedCommand` detached swap trampoline bypassing Windows PowerShell `DETACHED_PROCESS` early exit, Base64-embedded swap parameters, `ProcessStartInfo` relaunch (supporting `[brackets]` in paths), top-level `try/catch/finally` error logging to `swap-error.log`, retry on `plan.moves`, and pre-existing `.hotupdate-pending/plan.json` reuse/cleanup (`v5.0.0-maou.7`).
- `src/renderer/shell/*`: `ModernShell.vue`, `shell-store.js`, `shell-assets.js`, `shell-motion.scss`, `StorySidebar.vue`, `BacklogDrawer.vue`, `InspectModal.vue`, `GaugeBar.vue`, `BannerParticles.vue`, `SubpageHeaderBar.vue`, `paging-utils.js`, `TimeCostIcon.vue`, `LedgerStage.vue` (`v5.0.0-maou.4`), 23 other game stage components, and 4 Vitest suites.
- `src/renderer/styles/maou-cursor.css`, `src/renderer/utils/maou-cursor-controller.js`, `src/renderer/utils/maou-cursor-controller.test.js`, `src/assets/cursors/*.svg`: Custom cursor visuals and trail/ripple effects.
- `src/assets/shell/*`: WebP banners, icons, and `asset-manifest.json` compiled into `app.asar`.
