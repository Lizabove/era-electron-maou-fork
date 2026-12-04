/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: expose window.hotUpdate bridge for silent background hot-update status and reload/restart actions.
 */
const { contextBridge, ipcRenderer } = require('electron');

const { engineCommand } = require('@/renderer/utils/embedded');

function engineSend(args) {
  ipcRenderer.send('engine', args);
}

contextBridge.exposeInMainWorld('ipc', {
  listen: (cb) => ipcRenderer.on('connector', (_, msg) => cb(msg)),
  load: () => engineSend({ action: engineCommand.start }),
  registerMenu: (cb) => ipcRenderer.on('engine', (_, msg) => cb(msg)),
  restart: () => engineSend({ action: engineCommand.restart }),
  returnInput: (key, val) => ipcRenderer.send(key, val),
  saveConfig: (data) => engineSend({ action: engineCommand.saveConfig, data }),
  version: '1.0',
});

function eraSend(args) {
  ipcRenderer.send('era', args);
}

contextBridge.exposeInMainWorld('era', {
  add: (key, val) => eraSend({ action: 'add', key, val }),
  cleanSave: (val) => eraSend({ action: 'cleanSave', val }),
  get: (key) => eraSend({ action: 'get', key }),
  logData: () => eraSend({ action: 'logData' }),
  logStatic: () => eraSend({ action: 'logStatic' }),
  set: (key, val) => eraSend({ action: 'set', key, val }),
  toggleDebug: () => eraSend({ action: 'toggleDebug' }),
});

contextBridge.exposeInMainWorld('findInPage', {
  listen: (cb) => ipcRenderer.on('findInPage', (_, msg) => cb(msg)),
  find: (keyword) => ipcRenderer.send('findInPage', keyword),
});

contextBridge.exposeInMainWorld('hotUpdate', {
  onStatus: (cb) => {
    const listener = (_, msg) => cb(msg);
    ipcRenderer.on('hotUpdate:status', listener);
    return () => ipcRenderer.removeListener('hotUpdate:status', listener);
  },
  reloadGame: () => ipcRenderer.send('hotUpdate:action', { action: 'reload' }),
  restartToApply: () =>
    ipcRenderer.send('hotUpdate:action', { action: 'restart' }),
  checkNow: () => ipcRenderer.send('hotUpdate:action', { action: 'check' }),
});
