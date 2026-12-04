// @vitest-environment jsdom
// Modified from EraElectron v5.0.0 (GPL-2.0-only) by Lizabove (2026-12-04): verify third-party fork attribution, GPL-2.0-only notice, and fork repo link.
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import CopyrightDialog from '@/renderer/components/copyright-dialog.vue';

const stubs = {
  'el-descriptions': { template: '<div><slot /></div>' },
  'el-descriptions-item': {
    props: ['label'],
    template: '<div class="item"><span>{{ label }}</span><slot /></div>',
  },
  'el-dialog': {
    template: '<div><slot name="header" /><slot /></div>',
  },
  'el-divider': { template: '<span class="divider" />' },
  'el-link': {
    props: ['href'],
    template: '<a :href="href"><slot /></a>',
  },
};

describe('copyright-dialog.vue', () => {
  it('renders the loaded game information and GPL-2.0 fork attribution', () => {
    const wrapper = mount(CopyrightDialog, {
      props: {
        appVersion: '4.8.5',
        gameBase: {
          allowVersion: 2000,
          author: 'A | B',
          gameCode: 'C',
          info: 'I',
          site: 'http://x',
          title: 'T',
          version: 1000,
          year: '2020',
        },
        visible: true,
      },
      global: { stubs },
    });
    const text = wrapper.text();
    expect(text).toContain('版权信息');
    expect(text).toContain('T @ C');
    expect(text).toContain('A');
    expect(text).toContain('B');
    expect(text).toContain('1.0');
    expect(text).toContain('2.0');
    expect(text).toContain('2020');
    expect(text).toContain('4.8.5');
    expect(text).toContain('Maou Redux 第三方修改版');
    expect(text).toContain('GPL-2.0-only');
    expect(text).toContain('GitHub 仓库');
    const links = wrapper.findAll('a').map((a) => a.attributes('href'));
    expect(links).toContain('https://github.com/Lizabove/era-electron-maou-fork');
  });

  it('renders a placeholder without a game', () => {
    const wrapper = mount(CopyrightDialog, {
      props: { appVersion: '4.8.5', gameBase: {}, visible: true },
      global: { stubs },
    });
    expect(wrapper.text()).toContain('未加载游戏');
  });

  it('emits copyright-close from the dialog', async () => {
    const wrapper = mount(CopyrightDialog, {
      props: { appVersion: '4.8.5', gameBase: {}, visible: true },
      global: {
        stubs: {
          ...stubs,
          'el-dialog': {
            emits: ['close'],
            template:
              '<div><slot name="header" /><slot /><button @click="$emit(\'close\')" /></div>',
          },
        },
      },
    });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('copyright-close')).toHaveLength(1);
  });
});
