// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import ButtonBlock from '@/renderer/components/button-block.vue';
import PrintBlock from '@/renderer/components/print-block.vue';
import TextBlock from '@/renderer/components/text-block.vue';
import { lineType } from '@/renderer/utils/embedded';

const stubs = {
  'el-badge': { template: '<div><slot /></div>' },
  'el-button': {
    emits: ['click'],
    template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
  },
  'el-col': { template: '<div class="col"><slot /></div>' },
  'el-divider': { template: '<div class="divider"><slot /></div>' },
  'el-link': { template: '<a><slot /></a>' },
  'el-progress': { template: '<div class="progress"><slot /></div>' },
  'el-row': { template: '<div class="row"><slot /></div>' },
  'el-tooltip': {
    template: '<div><slot name="content" /><slot /></div>',
  },
};

const defaultSetting = { colOffset: 0, colWidth: 24, textAlign: 'left' };

function mountLine(line) {
  return mount(PrintBlock, {
    props: { buttonValCount: 0, defaultSetting, keyPrefix: 'p', line },
    global: { stubs },
  });
}

describe('print-block.vue', () => {
  it('renders a text line through text-block', () => {
    const wrapper = mountLine({
      contents: ['hello'],
      isList: false,
      type: lineType.text,
    });
    expect(wrapper.text()).toContain('hello');
    expect(wrapper.findComponent(TextBlock).props('contents')).toEqual([
      'hello',
    ]);
  });

  it('renders a divider line', () => {
    const wrapper = mountLine({
      border: 'solid',
      content: 'D',
      position: 'center',
      type: lineType.divider,
    });
    expect(wrapper.find('.divider').exists()).toBe(true);
    expect(wrapper.text()).toContain('D');
  });

  it('renders a button line and forwards value-return', () => {
    const wrapper = mountLine({
      accelerator: 7,
      contents: ['X'],
      isButton: true,
      type: lineType.button,
      valCount: 0,
    });
    wrapper.findComponent(ButtonBlock).vm.$emit('value-return', 7);
    expect(wrapper.emitted('value-return')).toEqual([[7]]);
  });

  it('renders image lines', () => {
    const wrapper = mountLine({
      iHeight: 10,
      iWidth: 20,
      images: [{ height: 10, posX: 0, posY: 0, src: 'a.png', width: 20 }],
      type: lineType.image,
    });
    expect(wrapper.find('img').attributes('src')).toBe('a.png');
  });

  it('renders whole image lines', () => {
    const wrapper = mountLine({
      fit: 'contain',
      images: [{ height: 10, src: 'bg.png', width: 20 }],
      ratio: 50,
      type: lineType['image.whole'],
    });
    expect(wrapper.find('img').attributes('src')).toBe('bg.png');
  });

  it('renders progress lines', () => {
    const wrapper = mountLine({
      barWidth: 24,
      height: 12,
      inContent: 'in',
      outContent: 'out',
      percentage: 50,
      transition: 'none',
      type: lineType.progress,
    });
    expect(wrapper.find('.progress').exists()).toBe(true);
    expect(wrapper.text()).toContain('in');
    expect(wrapper.text()).toContain('out');
  });
});
