// @vitest-environment jsdom
// Modified from EraElectron v5.0.0 (GPL-2.0-only) by Lizabove (2026-11-23, 2026-12-04): updated tests for data-tooltip-only attribute and inherited lineHeight.
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import TextBlock from '@/renderer/components/text-block.vue';

const stubs = {
  'el-divider': true,
  'el-link': { props: ['href'], template: '<a :href="href"><slot /></a>' },
  'el-tooltip': { template: '<div><slot name="content" /><slot /></div>' },
};

describe('text-block.vue', () => {
  it('renders plain contents joined by line breaks', () => {
    const wrapper = mount(TextBlock, {
      props: { contents: ['hello', 'world'], keyPrefix: 'p' },
      global: { stubs },
    });
    expect(wrapper.text()).toContain('hello');
    expect(wrapper.text()).toContain('world');
    expect(wrapper.findAll('br')).toHaveLength(1);
  });

  it('renders list spans', () => {
    const wrapper = mount(TextBlock, {
      props: {
        isList: true,
        keyPrefix: 'p',
        contents: [{ content: 'first' }, { content: 'second' }],
      },
      global: { stubs },
    });
    expect(wrapper.text()).toBe('firstsecond');
  });

  it('injects one non-breaking space per isBlank count', () => {
    const wrapper = mount(TextBlock, {
      props: {
        isList: true,
        keyPrefix: 'p',
        contents: [{ isBlank: 3 }],
      },
      global: { stubs },
    });
    const blanks = wrapper.element.textContent.match(/\u00a0/g) ?? [];
    expect(blanks).toHaveLength(3);
  });

  it('marks tooltip-only spans with data-tooltip-only without inline cursor:help', () => {
    const wrapper = mount(TextBlock, {
      props: {
        isList: true,
        keyPrefix: 'p',
        contents: [
          { content: '说明词条', title: '详细解释' },
          { content: '外部链接', url: 'https://example.com', title: '打开' },
        ],
      },
      global: { stubs },
    });
    const helpSpan = wrapper.find('[data-tooltip-only="true"]');
    expect(helpSpan.exists()).toBe(true);
    expect(helpSpan.text()).toBe('说明词条');
    expect(helpSpan.attributes('style') || '').not.toContain('cursor: help');

    const link = wrapper.find('a[href="https://example.com"]');
    expect(link.exists()).toBe(true);
    expect(link.attributes('data-tooltip-only')).toBeUndefined();
  });
});
