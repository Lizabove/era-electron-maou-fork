/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-11-23, 2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: import custom cursor stylesheet and initialize maou-cursor-controller on mount.
 */
import { createApp } from 'vue';

import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import 'element-plus/theme-chalk/dark/css-vars.css';

import '@/assets/fonts/font.css';
import '@/renderer/styles/maou-cursor.css';
import App from '@/renderer/app.vue';
import { initMaouCursor } from '@/renderer/utils/maou-cursor-controller';

createApp(App).use(ElementPlus).mount('#app');
initMaouCursor();
