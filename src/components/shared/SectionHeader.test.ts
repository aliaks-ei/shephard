import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import SectionHeader from './SectionHeader.vue'

installQuasarPlugin()

type SectionHeaderProps = ComponentProps<typeof SectionHeader>

const renderComponent = (props: SectionHeaderProps) => {
  return mount(SectionHeader, {
    props,
    global: {
      stubs: {
        'q-icon': { template: '<i />', props: ['name', 'size'] },
      },
    },
  })
}

describe('SectionHeader', () => {
  it('should render icon and title', () => {
    const wrapper = renderComponent({
      icon: 'eva-list-outline',
      title: 'Test Section',
    })
    expect(wrapper.text()).toContain('Test Section')
  })

  it.each([
    [undefined, 'h2', 'text-h6'],
    ['h1', 'h1', 'text-h4'],
    ['h4', 'h4', 'text-subtitle1'],
  ] as const)('should render heading level %s as %s with %s', (headingLevel, tag, className) => {
    const wrapper = renderComponent({
      icon: 'eva-list-outline',
      title: 'Test Section',
      ...(headingLevel ? { headingLevel } : {}),
    })
    expect(wrapper.find(tag).classes()).toContain(className)
  })

  it('should apply custom spacing', () => {
    const wrapper = renderComponent({
      icon: 'eva-list-outline',
      title: 'Test Section',
      spacing: 'q-mb-lg',
    })
    const container = wrapper.find('.row')
    expect(container.classes()).toContain('q-mb-lg')
  })
})
