/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: integrate per-file SHA-256 hot-updater (hot-updater.js) with deferred app.asar swap on quit.
 */
'use strict';

/**
 * EraElectron - 基于Electron的ERA游戏引擎，支持使用Javascript进行ERA游戏开发，使用element-plus提供基本页面元素和排版功能。
 *
 * Copyright (C) 2025 UmaERA Team <erauma@tutanota.com>
 *
 * 本程序是免费软件；您可以根据自由软件基金会发布的 GNU 通用公共许可证
 * 的条款重新分发和/或修改它；许可证的版本可以是第2版，也可以是（由您选择）
 * 任何更高版本。
 *
 * 本程序的分发是希望它会有用，但没有任何担保；甚至没有适销性或特定用途
 * 适用性的暗示担保。请参阅 GNU 通用公共许可证以获取更多详细信息。
 *
 * 您应该已经随本程序收到了 GNU 通用公共许可证的副本；如果没有，请联系
 * UmaERA Team <erauma@tutanota.com>。
 */

// -----------------------
// Imports
// -----------------------
const {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
} = require('fs');
const { homedir } = require('os');
const { extname, join, resolve } = require('path');

const configStore = new (require('electron-store'))();
const { zip } = require('compressing');
const {
  BrowserWindow,
  Menu,
  app,
  dialog,
  ipcMain,
  nativeImage,
  net,
  protocol,
  screen,
  session,
  shell,
} = require('electron');
const log4js = require('log4js');
const semver = require('semver');
const { createProtocol } = require('vue-cli-plugin-electron-builder/lib');

const {
  createHotUpdater,
  hasHotUpdateConfig,
  rawExistsSync,
} = require('@/era/hot-updater');
const Era = require('@/era/model/era-class');
const generateDataBean = require('@/era/tools/generate-data-beans');
const generateStaticData = require('@/era/tools/generate-static-data');
const generateStaticDirectory = require('@/era/tools/generate-static-directory');
const { engineCommand } = require('@/renderer/utils/embedded');
const { safelyGetObjectEntry } = require('@/renderer/utils/value-utils');

// -----------------------
// Constants & Config
// -----------------------
const isDevelopment = process.env.NODE_ENV !== 'production';

const logPath = join(app.getPath('userData'), './logs');
if (!existsSync(logPath)) {
  mkdirSync(logPath);
}
log4js.configure({
  appenders: {
    console: { type: 'console' },
    file: {
      filename: join(logPath, './main.log'),
      keepFileExt: true,
      pattern: 'yyMMdd',
      type: 'dateFile',
    },
  },
  categories: {
    default: { appenders: ['console', 'file'], level: 'info' },
  },
});
const logger = log4js.getLogger('background');
const engineLogger = log4js.getLogger('engine');
if (isDevelopment) {
  logger.level = 'debug';
  engineLogger.level = 'debug';
}

// Scheme must be registered before the app is ready
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { secure: true, standard: true } },
]);

// -----------------------
// Path list (recent game paths) management
// -----------------------
const pathList = {
  /** @returns {[]} */
  clear() {
    configStore.set('paths', []);
    return [];
  },
  /** @returns {{name:string,path:string}[]} */
  get() {
    let ret = configStore.get('paths');
    if (!ret) {
      configStore.set('paths', (ret = []));
    }
    return ret;
  },
  /**
   * @param {string} name
   * @param {string} path
   * @returns {{name:string,path:string}[]}
   */
  push(name, path) {
    const dict = {};
    dict[path] = name;
    this.get().forEach((e) => (dict[e.path] = dict[e.path] || e.name));
    const tmp = Object.entries(dict).map((e) => {
      return {
        name: e[1],
        path: e[0],
      };
    });
    configStore.set('paths', tmp);
    return tmp;
  },
  /**
   * @param {string} path
   * @returns {{name:string,path:string}[]}
   */
  remove(path) {
    let tmp = this.get().filter((e) => e.path !== path);
    configStore.set('paths', tmp);
    return tmp;
  },
};

// -----------------------
// Update-check configuration keys & defaults
// -----------------------
const updateGameConfigKey = 'update-game',
  updateEngineConfigKey = 'update-engine';
let activeHotUpdater = null;

if (configStore.get(updateGameConfigKey) === void 0) {
  configStore.set(updateGameConfigKey, true);
}
if (configStore.get(updateEngineConfigKey) === void 0) {
  configStore.set(updateEngineConfigKey, false);
}

protocol.registerSchemesAsPrivileged(
  ['eeip', 'emip'].map((e) => ({
    privileges: { standard: true },
    scheme: e,
  })),
);

// -----------------------
// Utility functions
// -----------------------
function getFileUrl(url) {
  let ret = url.substring(7);
  if (process.platform === 'win32') {
    ret = `${ret[0]}:${ret.substring(1)}`;
  } else if (!ret.startsWith('/')) {
    ret = `/${ret}`;
  }
  return decodeURIComponent(ret).replace(/\?.*$/, '');
}

// -----------------------
// Window creation & menu
// -----------------------
async function createWindow() {
  // Create the browser window.
  const win = new BrowserWindow({
    backgroundColor: 'black',
    height: 880,
    minHeight: 480,
    minWidth: 640,
    useContentSize: true,
    webPreferences: {
      // Use pluginOptions.nodeIntegration, leave this alone
      // See nklayman.github.io/vue-cli-plugin-electron-builder/guide/security.html#node-integration for more info
      nodeIntegration: process.env.ELECTRON_NODE_INTEGRATION > 0,
      contextIsolation: !process.env.ELECTRON_NODE_INTEGRATION,
      preload: join(__dirname, 'preload.js'),
    },
    width: 1000,
  });

  win.on('resize', () =>
    win.webContents.send('engine', {
      action: engineCommand.resize,
      arg: win.getContentSize()[1],
    }),
  );

  let gamePath = join(process.cwd(), './game');
  if (!existsSync(gamePath)) {
    gamePath = configStore.get('last');
  }
  if (!existsSync(gamePath)) {
    gamePath = join(process.cwd(), './game');
  }

  const screenSize = screen.getPrimaryDisplay().size,
    setIconCb =
      process.platform === 'darwin'
        ? app.dock.setIcon
        : (_image) => win.setIcon(_image);

  function connect(action, data) {
    win.webContents.send('connector', { action, data });
  }

  function error(e) {
    engineLogger.error(e.stack);
    connect('error', { message: e.message, stack: e.stack });
  }

  /** @param {{name:string,path:string}[]} paths */
  function setMenu(paths) {
    const template = [];
    if (process.platform === 'darwin') {
      template.push({
        role: 'appMenu',
      });
    }
    template.push(
      {
        label: '游戏',
        submenu: [
          {
            accelerator: 'CmdOrCtrl+T',
            click() {
              win.webContents.send('engine', { action: engineCommand.restart });
            },
            label: '返回标题',
          },
          {
            label: '重载游戏',
            role: 'reload',
          },
          {
            click() {
              const paths = dialog.showOpenDialogSync({
                properties: ['openDirectory'],
              });
              if (paths && paths.length) {
                era.reloadFiles(paths[0]);
              }
            },
            label: '重载文件夹',
            sublabel: '只对动态加载文件有效',
            toolTip: '只对动态加载文件有效',
          },
          {
            click() {
              const paths = dialog.showOpenDialogSync({
                properties: ['openFile'],
              });
              if (paths && paths.length) {
                era.reloadFiles(paths[0]);
              }
            },
            label: '重载文件',
            sublabel: '只对动态加载文件有效',
            toolTip: '只对动态加载文件有效',
          },
          { type: 'separator' },
          {
            click() {
              const paths = dialog.showOpenDialogSync({
                properties: ['openDirectory'],
              });
              if (paths && paths.length) {
                era.api.stopMusic();
                era.setPath(paths[0]);
                era.start().catch(error);
              }
            },
            label: '打开游戏',
          },
          {
            label: '最近打开',
            submenu: [
              ...paths.map((e) => {
                return {
                  click() {
                    era.api.stopMusic();
                    era.setPath(e.path);
                    era.start().catch(error);
                  },
                  label: `${e.name} (${e.path})`,
                };
              }),
              {
                click() {
                  setMenu(pathList.clear());
                },
                label: '清除记录',
              },
            ],
          },
          { type: 'separator' },
          {
            label: '启动时检查游戏更新',
            sublabel: '启动时是否检查游戏的最新版本',
            toolTip: '启动时是否检查游戏的最新版本',
            type: 'checkbox',
            checked: configStore.get(updateGameConfigKey),
            click(event) {
              configStore.set(updateGameConfigKey, event.checked);
            },
          },
          {
            label: '立即检查热更新',
            sublabel: '从配置的热更新通道检查并静默下载增量更新',
            toolTip: '从配置的热更新通道检查并静默下载增量更新',
            click() {
              if (activeHotUpdater && era?.path) {
                activeHotUpdater.checkAndDownload({
                  gamePath: era.path,
                  meta: era.staticData?.gamebase,
                  manual: true,
                });
              }
            },
          },
          {
            label: '启动时检查引擎更新',
            sublabel: '启动时是否检查引擎的最新版本',
            toolTip: '启动时是否检查引擎的最新版本',
            type: 'checkbox',
            checked: configStore.get(updateEngineConfigKey),
            click(event) {
              configStore.set(updateEngineConfigKey, event.checked);
            },
          },
          { type: 'separator' },
          {
            label: '退出',
            role: 'quit',
          },
        ],
      },
      {
        label: '调试',
        submenu: [
          {
            label: '控制台',
            role: 'toggleDevTools',
          },
          {
            click: era.logCache.bind(era),
            label: '游戏文件列表',
            sublabel: '输出游戏文件列表',
            toolTip: '输出游戏文件列表',
          },
          { type: 'separator' },
          { label: '撤销', role: 'undo' },
          { label: '重做', role: 'redo' },
          { type: 'separator' },
          { label: '剪切', role: 'cut' },
          { label: '复制', role: 'copy' },
          { label: '粘贴', role: 'paste' },
          { label: '删除', role: 'delete' },
          { type: 'separator' },
          { label: '全选', role: 'selectAll' },
          {
            label: '查找',
            accelerator: 'CmdOrCtrl+F',
            click() {
              win.webContents.send('findInPage', '');
            },
          },
        ],
      },
      {
        submenu: [
          {
            click() {
              win.webContents.send('engine', { action: engineCommand.config });
            },
            label: '游戏设置',
          },
        ],
        label: '设置',
      },
      {
        label: '帮助',
        submenu: [
          {
            click() {
              win.webContents.send('engine', {
                action: engineCommand.copyright,
              });
            },
            label: '版权信息',
          },
          {
            enabled: era.ready === true,
            click: () => generateDataBean.call(era),
            sublabel: '生成开发用DataBean',
            toolTip: '生成开发用DataBean',
            label: '生成开发套件',
          },
          {
            enabled: era.ready === true,
            submenu: [
              { click: () => generateStaticData.call(era), label: '安卓' },
              {
                enabled: (era.config.system || {}).static !== 'csv',
                click: () => generateStaticDirectory.call(era, 'csv', true),
                label: 'CSV（可读）',
              },
              {
                enabled: (era.config.system || {}).static !== 'json',
                click: () => generateStaticDirectory.call(era, 'json', true),
                label: 'JSON（可读）',
              },
              {
                enabled: (era.config.system || {}).static !== 'yml',
                click: () => generateStaticDirectory.call(era, 'yml', true),
                label: 'YAML（可读）',
              },
              {
                enabled: (era.config.system || {}).static !== 'csv',
                click: () => generateStaticDirectory.call(era, 'csv', false),
                label: 'CSV（兼容）',
              },
              {
                enabled: (era.config.system || {}).static !== 'json',
                click: () => generateStaticDirectory.call(era, 'json', false),
                label: 'JSON（兼容）',
              },
              {
                enabled: (era.config.system || {}).static !== 'yml',
                click: () => generateStaticDirectory.call(era, 'yml', false),
                label: 'YAML（兼容）',
              },
            ],
            sublabel: '生成构建用静态数据文件',
            toolTip: '生成构建用静态数据文件',
            label: '生成静态文件',
          },
        ],
      },
    );
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  }

  const checkEngineVersion = () =>
    net
      .request(
        `https://umaera.gitgud.site/engine/era-electron/RELEASE?${new Date().getTime()}`,
      )
      .on('response', (res) =>
        res.on('data', (chunk) => {
          const now = app.getVersion();
          const latest = chunk.toString().replace(/\s/g, '');
          if (semver.satisfies(latest, `>${now}`)) {
            win.webContents.send('engine', {
              action: engineCommand.newVersion,
              arg: { now: app.getVersion(), new: latest },
            });
          }
          logger.info('checking engine version done...');
        }),
      )
      .on('error', () => logger.warn('checking engine version failed...'))
      .end();

  function resizeWindow() {
    if (safelyGetObjectEntry(era.config, 'window.autoMax')) {
      win.maximize();
    } else {
      win.unmaximize();
      win.setContentSize(
        Math.min(
          Math.max(
            safelyGetObjectEntry(era.config, 'window.width') || 880,
            640,
          ),
          screenSize.width,
        ),
        Math.min(
          Math.max(
            safelyGetObjectEntry(era.config, 'window.height') || 1000,
            480,
          ),
          screenSize.height,
        ),
        true,
      );
      win.emit('resize');
    }
    if (
      win.getPosition()[1] +
        win.getContentSize()[1] +
        (process.platform === 'darwin') * 28 >
      screenSize.height
    ) {
      win.setPosition(win.getPosition()[0], 0, true);
    }
  }

  const appAsarPath = app.isPackaged
    ? join(process.resourcesPath, 'app.asar')
    : '';
  const hotUpdater = createHotUpdater({
    fetchImpl: (...args) => net.fetch(...args),
    appAsarPath,
    isPackagedAsar: Boolean(appAsarPath && rawExistsSync(appAsarPath)),
    exePath: app.getPath('exe'),
    logger,
    onStatus: (status) => {
      if (win && !win.isDestroyed()) {
        win.webContents.send('hotUpdate:status', status);
      }
    },
    quitApp: () => app.quit(),
  });
  activeHotUpdater = hotUpdater;

  const era = new Era(
    gamePath,
    connect,
    (key, cb) => {
      ipcMain.on(key, cb);
    },
    (key) => {
      ipcMain.removeAllListeners(key);
    },
    /**
     * @param {string} name
     * @param {string} _path
     * @param {boolean} remove
     * @param {EraGameBase} meta
     */
    (name, _path, remove, meta) => {
      if (remove) {
        setMenu(pathList.remove(_path));
      } else {
        setMenu(pathList.push(name, _path));
        configStore.set('last', _path);
        if (configStore.get(updateGameConfigKey)) {
          if (hasHotUpdateConfig(_path)) {
            hotUpdater.checkAndDownload({ gamePath: _path, meta });
          } else if (meta.versionCheck) {
            net
              .request(`${meta.versionCheck}?${new Date().getTime()}`)
              .on('response', (res) =>
                res.on('data', (chunk) => {
                  const versionArr = chunk.toString().split('\n'),
                    newVersion = Number(versionArr[0]),
                    minUpdateAllowVersion = Number(versionArr[1] || 0);
                  if (newVersion > meta.version) {
                    win.webContents.send('connector', {
                      action: 'findNewVersion',
                      data: {
                        baseZip:
                          meta.version >= minUpdateAllowVersion && meta.baseZip,
                        new: newVersion,
                        now: meta.version,
                        update: meta.site,
                      },
                    });
                  }
                  logger.info('checking game version done...');
                }),
              )
              .on('error', () => logger.warn('checking game version failed...'))
              .end();
          }
        }
      }
    },
    resizeWindow,
    (_image) => {
      if (existsSync(_image) && extname(_image).toLowerCase() === '.png') {
        setIconCb(_image);
      } else {
        setIconCb(nativeImage.createEmpty());
      }
    },
    (progress) => win.setProgressBar(progress),
    checkEngineVersion,
    app.quit,
    engineLogger,
    isDevelopment,
  );

  ipcMain.removeAllListeners();

  ipcMain.on('engine', (_, msg) => {
    switch (msg.action) {
      case engineCommand.restart:
        resizeWindow();
        era.restart().then();
        break;
      case engineCommand.start:
        era.start().catch(error);
        win.webContents.send('engine', {
          action: engineCommand.version,
          arg: app.getVersion(),
        });
        if (configStore.get(updateEngineConfigKey)) {
          checkEngineVersion();
        }
        break;
      case engineCommand.saveConfig:
        era.config = msg.data;
        resizeWindow();
        era.saveConfig();
        win.webContents.send('connector', {
          action: 'setConfig',
          data: {
            config: era.config,
            fixed: era.fixedConfig,
          },
        });
    }
  });

  ipcMain.on('era', (_, msg) => {
    switch (msg.action) {
      case 'add':
        win.webContents.send('connector', {
          action: 'log',
          data: { message: era.api.add(msg.key, msg.val) },
        });
        break;
      case 'cleanSave':
        logger.info(era.api.rmData(msg.val));
        break;
      case 'get':
        win.webContents.send('connector', {
          action: 'log',
          data: { message: era.api.get(msg.key) },
        });
        break;
      case 'logData':
        era.logData();
        break;
      case 'logStatic':
        era.logStatic();
        break;
      case 'set':
        win.webContents.send('connector', {
          action: 'log',
          data: { message: era.api.set(msg.key, msg.val) },
        });
        break;
      case 'toggleDebug':
        win.webContents.send('connector', {
          action: 'log',
          data: { message: era.api.toggleDebug() },
        });
    }
  });

  let keyword = void 0;

  ipcMain.on('findInPage', (_, _key) => {
    if (_key) {
      win.webContents.findInPage(_key, { findNext: _key !== keyword });
      keyword = _key;
    } else {
      win.webContents.stopFindInPage('clearSelection');
      keyword = void 0;
    }
  });

  ipcMain.on('hotUpdate:action', (_, msg) => {
    switch (msg?.action) {
      case 'reload':
        if (era.path) {
          era.reloadFiles(era.path);
        }
        if (win && !win.isDestroyed()) {
          win.webContents.reload();
        }
        break;
      case 'restart':
        hotUpdater.applyDeferredAndQuit({ relaunch: true });
        break;
      case 'check':
        if (era.path) {
          hotUpdater.checkAndDownload({
            gamePath: era.path,
            meta: era.staticData?.gamebase,
            manual: true,
          });
        }
        break;
    }
  });

  setMenu(pathList.get());

  protocol.handle('eeip', (request) => {
    try {
      return net.fetch(`file://${getFileUrl(request.url)}`);
    } catch (e) {
      logger.error(e.message);
    }
  });

  protocol.handle('emip', async (request) => {
    try {
      const fileUrl = getFileUrl(request.url),
        ret = await net.fetch(`file://${fileUrl}`),
        stat = lstatSync(resolve(fileUrl));
      return new Response(ret.body, {
        code: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'max-age=60000',
          'Content-Length': stat.size,
          'Content-Type': ret.headers.get('Content-Type'),
        },
      });
    } catch (e) {
      logger.error(e.message);
    }
  });

  if (process.env.WEBPACK_DEV_SERVER_URL) {
    // Load the url of the dev server if in development mode
    await win.loadURL(process.env.WEBPACK_DEV_SERVER_URL);
    if (!process.env.IS_TEST) win.webContents.openDevTools();
  } else {
    createProtocol('app');
    // Load the index.html when not in development
    await win.loadURL('app://./index.html');
  }
}

// -----------------------
// Application lifecycle: quit handling
// -----------------------
// Quit when all windows are closed.
app.on('window-all-closed', () => app.quit());

app.on('will-quit', () => {
  if (activeHotUpdater?.hasPendingDeferred()) {
    activeHotUpdater.launchDeferredSwap({ relaunch: false });
  }
});

app.on('web-contents-created', (_, webContents) =>
  webContents.setWindowOpenHandler((detail) => {
    if (detail.url.startsWith('era://')) {
      webContents.downloadURL(detail.url.substring(6));
      webContents.session.once('will-download', (event, downloadItem) => {
        webContents.send('engine', {
          action: engineCommand.downloadStart,
        });
        const gamePath = resolve(pathList.get()[0].path),
          tempName = `temp-${new Date().getTime()}`,
          tempZipPath = join(gamePath, `./${tempName}.zip`),
          tempDirPath = join(gamePath, `./${tempName}`);
        downloadItem.setSavePath(join(gamePath, `./${tempName}.zip`));
        downloadItem.on('updated', (event, state) => {
          switch (state) {
            case 'interrupted':
              logger.warn(
                `downloading ${detail.url.substring(6)} is interrupted`,
              );
              break;
            case 'progressing':
              if (downloadItem.isPaused()) {
                logger.warn(`downloading ${detail.url.substring(6)} is paused`);
              } else {
                logger.info(
                  `downloading ${detail.url.substring(6)}: received ${downloadItem.getReceivedBytes()}`,
                );
              }
          }
        });
        downloadItem.once('done', (event, state) => {
          if (state === 'completed') {
            logger.info(`downloading ${detail.url.substring(6)} is done`);
            zip
              .decompress(tempZipPath, tempDirPath)
              .then(() => {
                const fileList = readdirSync(join(gamePath, `./${tempName}`));
                fileList.forEach((file) => {
                  rmSync(join(gamePath, file), {
                    force: true,
                    recursive: true,
                  });
                  renameSync(join(tempDirPath, file), join(gamePath, file));
                });
                rmSync(tempDirPath, { force: true, recursive: true });
                rmSync(tempZipPath, { force: true });
                webContents.send('engine', {
                  action: engineCommand.downloadEnd,
                });
              })
              .catch((e) => logger.error(e));
          } else {
            webContents.send('engine', {
              action: engineCommand.downloadFailed,
            });
            logger.error(
              `downloading ${detail.url.substring(6)} failed: ${state}`,
            );
          }
        });
      });
    } else {
      shell.openExternal(detail.url).then();
    }
    return { action: 'deny' };
  }),
);

// -----------------------
// Application lifecycle: ready
// -----------------------
// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  if (isDevelopment && !process.env.IS_TEST) {
    // Install Vue Devtools
    try {
      const vueDevToolsPath = join(
        homedir(),
        '/Library/Application Support/Microsoft Edge/Default/Extensions/nhdogjmejiglipccpnnnanhbledajbpd',
      );
      await session.defaultSession.loadExtension(
        `${vueDevToolsPath}/${readdirSync(vueDevToolsPath)[0]}`,
      );
    } catch (e) {
      logger.error('Vue Devtools failed to install:', e.toString());
    }
  }
  await createWindow();
});

// -----------------------
// Development helpers (graceful exit)
// -----------------------
// Exit cleanly on request from parent process in development mode.
if (isDevelopment) {
  if (process.platform === 'win32') {
    process.on('message', (data) => {
      if (data === 'graceful-exit') {
        app.quit();
      }
    });
  } else {
    process.on('SIGTERM', () => {
      app.quit();
    });
  }
}
