import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import ItemsSummarySection from './ItemsSummarySection.vue'

installQuasarPlugin()

type ItemsSummarySectionProps = ComponentProps<typeof ItemsSummarySection>

const renderComponent = (props: ItemsSummarySectionProps) => {
  return mount(ItemsSummarySection, {
    props,
    global: {
      stubs: {
        'q-icon': { template: '<i />', props: ['name', 'size', 'class'] },
        'q-separator': { template: '<hr />' },
      },
    },
  })
}

describe('ItemsSummarySection', () => {
  it('should render the amount with a custom summary label', () => {
    const wrapper = renderComponent({
      formattedAmount: '$100.00',
      itemCount: 5,
      summaryLabel: 'Grand Total',
    })
    expect(wrapper.text()).toContain('$100.00')
    expect(wrapper.text()).toContain('Grand Total')
  })

  it('should use default summary label', () => {
    const wrapper = renderComponent({
      formattedAmount: '$100.00',
      itemCount: 5,
    })
    expect(wrapper.text()).toContain('Total amount')
  })

  it.each([
    [5, 'categories'],
    [1, 'category'],
    [3, 'items'],
    [1, 'item'],
  ] as const)('should describe the total across %i %s', (itemCount, itemType) => {
    const wrapper = renderComponent({
      formattedAmount: '$100.00',
      itemCount,
      itemType,
    })
    expect(wrapper.text()).toContain(`Total across ${itemCount} ${itemType}`)
  })

  it('should not render when itemCount is 0', () => {
    const wrapper = renderComponent({
      formattedAmount: '$0.00',
      itemCount: 0,
    })
    expect(wrapper.text()).toBe('')
  })

  it.each(['h2', 'h3'] as const)('should render an %s heading', (headingLevel) => {
    const wrapper = renderComponent({
      formattedAmount: '$100.00',
      itemCount: 5,
      headingLevel,
    })
    expect(wrapper.find(headingLevel).exists()).toBe(true)
  })
})
