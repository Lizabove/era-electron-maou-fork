// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import ButtonBlock from '@/renderer/components/button-block.vue';

const stubs = {
  'el-badge': {
    props: ['hidden', 'isDot', 'value', 'type'],
    template: '<div class="badge" :data-hidden="hidden"><slot /></div>',
  },
  'el-button': {
    emits: ['click'],
    props: ['disabled', 'link', 'type', 'color'],
    template:
      '<button :disabled="disabled" @click="$emit(\'click\', $event)"><slot /></button>',
  },
};

function makeLine(overrides = {}) {
  return {
    accelerator: 4,
    badge: 'dot',
    buttonType: '',
    color: '#ffffff',
    contents: ['A', 'B'],
    disabled: false,
    fontSize: '1rem',
    inTextAlign: 'center',
    isButton: true,
    valCount: 2,
    ...overrides,
  };
}

describe('button-block.vue', () => {
  it('renders contents and emits on click', async () => {
    const wrapper = mount(ButtonBlock, {
      props: { buttonValCount: 0, line: makeLine() },
      global: { stubs },
    });
    expect(wrapper.text()).toBe('AB');
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('value-return')).toEqual([[4]]);
  });

  it('shows the badge for buttons', () => {
    const wrapper = mount(ButtonBlock, {
      props: { buttonValCount: 0, line: makeLine() },
      global: { stubs },
    });
    expect(wrapper.find('.badge').attributes('data-hidden')).toBe('false');
  });

  it('hides the badge for links without a badge', () => {
    const wrapper = mount(ButtonBlock, {
      props: {
        buttonValCount: 0,
        line: makeLine({ badge: undefined, isButton: false }),
      },
      global: { stubs },
    });
    expect(wrapper.find('.badge').attributes('data-hidden')).toBe('true');
  });

  it('disables the button when the value count is not reached', () => {
    const wrapper = mount(ButtonBlock, {
      props: { buttonValCount: 5, line: makeLine({ valCount: 2 }) },
      global: { stubs },
    });
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
  });
});
