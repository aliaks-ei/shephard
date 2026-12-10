import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import EmptyTemplatesState from './EmptyTemplatesState.vue'
import BrandIllustration from 'src/components/shared/BrandIllustration.vue'

installQuasarPlugin()

describe('EmptyTemplatesState', () => {
  const createWrapper = () => {
    return mount(EmptyTemplatesState, {
      global: {
        stubs: {
          QCard: false,
          QCardSection: false,
          QIcon: false,
          QBtn: false,
        },
      },
    })
  }

  it('shows the empty message, illustration and a create template link', () => {
    const wrapper = createWrapper()

    expect(wrapper.text()).toContain('No Templates Yet')
    expect(wrapper.text()).toContain('Create templates to quickly plan your budgets')
    expect(wrapper.findComponent(BrandIllustration).props('name')).toBe('template')
    expect(wrapper.find('svg.brand-illustration').exists()).toBe(true)

    const btn = wrapper.findComponent({ name: 'QBtn' })
    expect(btn.props('label')).toBe('Create template')
    expect(btn.props('to')).toBe('/templates')
  })
})
