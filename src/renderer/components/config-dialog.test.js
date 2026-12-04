// @vitest-environment jsdom
// Modified from EraElectron v5.0.0 (GPL-2.0-only) by Lizabove (2026-11-19 ~ 2026-12-04): added tests for shell selector and cursor preferences tab.
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import ConfigDialog from '@/renderer/components/config-dialog.vue';

const slotStub = { template: '<div><slot /></div>' };

const stubs = {
  'el-button': {
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  'el-dialog': {
    emits: ['open', 'close'],
    mounted() {
      this.$emit('open');
    },
    template: '<div><slot name="header" /><slot /><slot name="footer" /></div>',
  },
  'el-form': slotStub,
  'el-form-item': slotStub,
  'el-radio': { props: ['value'], template: '<div><slot /></div>' },
  'el-radio-group': {
    emits: ['update:modelValue', 'change'],
    props: ['modelValue', 'disabled'],
    template: '<div><slot /></div>',
  },
  'el-scrollbar': slotStub,
  'el-slider': slotStub,
  'el-switch': {
    emits: ['update:modelValue', 'change'],
    props: ['modelValue', 'disabled'],
    template:
      '<button type="button" @click="$emit(\'update:modelValue\', !modelValue); $emit(\'change\', !modelValue)"><slot /></button>',
  },
  'el-tab-pane': slotStub,
  'el-tabs': slotStub,
  'el-tooltip': { template: '<div><slot name="content" /><slot /></div>' },
};

function mountDialog(gameConfig) {
  return mount(ConfigDialog, {
    props: { gameConfig, visible: true },
    global: { stubs },
  });
}

function clickButton(wrapper, label) {
  const button = wrapper
    .findAll('button')
    .find((b) => b.text().trim() === label);
  return button.trigger('click');
}

describe('config-dialog.vue', () => {
  it('merges the game config into the form on open', async () => {
    const wrapper = mountDialog({
      config: {
        system: { resource: true, saveFiles: 20 },
        window: { width: 1200 },
      },
    });
    await clickButton(wrapper, '保存并关闭');
    const form = wrapper.emitted('save-and-close')[0][0];
    expect(form.system.resource).toBe(true);
    expect(form.system.saveFiles).toBe(20);
    expect(form.window.width).toBe(1200);
    expect(wrapper.emitted('config-close')).toBeUndefined();
  });

  it('emits save-and-reload from the footer', async () => {
    const wrapper = mountDialog({ config: {} });
    await clickButton(wrapper, '保存并重载游戏');
    expect(wrapper.emitted('save-and-reload')).toHaveLength(1);
  });

  it('emits config-close from the footer', async () => {
    const wrapper = mountDialog({ config: {} });
    await clickButton(wrapper, '关闭');
    expect(wrapper.emitted('config-close')).toHaveLength(1);
  });

  it('updates cursor preferences live when toggled in the cursor tab', async () => {
    const { destroyMaouCursor, getCursorPrefs, initMaouCursor } =
      await import('@/renderer/utils/maou-cursor-controller');
    window.localStorage.clear();
    HTMLCanvasElement.prototype.getContext = () => null;
    initMaouCursor({
      enabled: true,
      size: 'standard',
      trailMode: 'both',
      ripple: true,
    });

    try {
      const wrapper = mountDialog({ config: {} });
      await wrapper.find('[data-cursor-pref="enabled"]').trigger('click');
      expect(getCursorPrefs().enabled).toBe(false);
      expect(document.documentElement.dataset.customCursor).toBe('off');

      await wrapper.find('[data-cursor-pref="enabled"]').trigger('click');
      expect(getCursorPrefs().enabled).toBe(true);
      expect(document.documentElement.dataset.customCursor).toBe('on');

      wrapper
        .findComponent('[data-cursor-pref="size"]')
        .vm.$emit('change', 'large');
      expect(getCursorPrefs().size).toBe('large');
      expect(document.documentElement.dataset.cursorSize).toBe('large');

      wrapper
        .findComponent('[data-cursor-pref="trailMode"]')
        .vm.$emit('change', 'ribbon');
      expect(getCursorPrefs().trailMode).toBe('ribbon');

      await wrapper.find('[data-cursor-pref="ripple"]').trigger('click');
      expect(getCursorPrefs().ripple).toBe(false);
    } finally {
      destroyMaouCursor();
    }
  });
});
