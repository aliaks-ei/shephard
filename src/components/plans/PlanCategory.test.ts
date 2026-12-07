import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanCategory from './PlanCategory.vue'
import type { PlanItemUI } from 'src/types'

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
}))

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

type PlanCategoryProps = ComponentProps<typeof PlanCategory>

const mockItems: PlanItemUI[] = [
  { id: 'i1', name: 'Item 1', categoryId: 'c1', amount: 100, color: '#111', isFixedPayment: true },
  { id: 'i2', name: 'Item 2', categoryId: 'c1', amount: 50, color: '#222', isFixedPayment: true },
]

const renderPlanCategory = (props: PlanCategoryProps) => {
  return mount(PlanCategory, {
    props,
    global: {
      stubs: {
        EditableItemRow: {
          name: 'EditableItemRow',
          props: ['modelValue', 'currency', 'readonly'],
          template:
            '<div class="plan-item" :data-readonly="String(readonly)" @click="$emit(\'update:model-value\', modelValue)"><button class="rm" @click.stop="$emit(\'remove\')" /></div>',
        },
        ItemQuickAddRow: {
          template:
            '<button class="quick-add" @click="$emit(\'add\', { name: \'Milk\', amount: 3 })" />',
        },
        'q-card': { template: '<div><slot /></div>' },
        'q-expansion-item': {
          template: '<div><slot name="header" /><slot /></div>',
          props: ['modelValue', 'label', 'caption'],
        },
        'q-item-section': { template: '<div><slot /></div>' },
        'q-item-label': { template: '<div><slot /></div>' },
        'q-avatar': { template: '<div><slot /></div>' },
        'q-icon': { template: '<i />' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-list': { template: '<div><slot /></div>' },
        'q-btn': {
          template: '<button class="q-btn" @click="$emit(\'click\')"><slot /></button>',
          props: ['flat', 'label', 'color'],
        },
      },
    },
  })
}

describe('PlanCategory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should mount component properly', () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('should render header with name, count and subtotal', () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    expect(wrapper.text()).toContain('Food')
    expect(wrapper.text()).toContain('2')
    expect(wrapper.text()).toContain('USD 150.00')
  })

  it('should use defaults for optional props', () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: [],
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })
    expect(wrapper.props('readonly')).toBe(false)
    expect(wrapper.props('defaultExpanded')).toBe(false)
  })

  it('should emit add-item with category info and the typed draft', async () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })
    await wrapper.find('.quick-add').trigger('click')
    expect(wrapper.emitted('add-item')?.[0]).toEqual(['c1', '#f00', { name: 'Milk', amount: 3 }])
  })

  it('should hide the quick-add row and pass readonly to rows in readonly mode', () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      readonly: true,
      categoryIcon: 'eva-pricetags-outline',
    })
    expect(wrapper.find('.quick-add').exists()).toBe(false)
    expect(wrapper.findAll('[data-readonly="true"]')).toHaveLength(2)
  })

  it('should emit update-item when child updates', async () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })
    const item = wrapper.find('.plan-item')
    await item.trigger('click')
    expect(wrapper.emitted('update-item')).toBeTruthy()
  })

  it('should emit remove-item when child emits remove', async () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    await wrapper.find('.rm').trigger('click')
    expect(wrapper.emitted('remove-item')?.[0]).toEqual([mockItems[0]?.id])
  })

  it('should react to defaultExpanded changes', async () => {
    const wrapper = renderPlanCategory({
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#f00',
      items: mockItems,
      currency: 'USD',
      defaultExpanded: false,
      categoryIcon: 'eva-pricetags-outline',
    })

    await wrapper.setProps({ defaultExpanded: true })
    expect(wrapper.props('defaultExpanded')).toBe(true)
  })
})
