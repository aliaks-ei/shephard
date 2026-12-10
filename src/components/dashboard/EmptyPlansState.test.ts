import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import EmptyPlansState from './EmptyPlansState.vue'
import BrandIllustration from 'src/components/shared/BrandIllustration.vue'

installQuasarPlugin()

describe('EmptyPlansState', () => {
  const createWrapper = () => {
    return mount(EmptyPlansState, {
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

  it('shows the empty message, illustration and a create plan link', () => {
    const wrapper = createWrapper()

    expect(wrapper.text()).toContain('No Active plans')
    expect(wrapper.text()).toContain('Create your first plan to start tracking expenses')
    expect(wrapper.findComponent(BrandIllustration).props('name')).toBe('plan')
    expect(wrapper.find('svg.brand-illustration').exists()).toBe(true)

    const btn = wrapper.findComponent({ name: 'QBtn' })
    expect(btn.props('label')).toBe('Create plan')
    expect(btn.props('to')).toBe('/plans')
  })
})
