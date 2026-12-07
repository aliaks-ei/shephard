import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import TemplateCategory from './TemplateCategory.vue'
import type { TemplateItemUI } from 'src/types'
import type { CurrencyCode } from 'src/utils/currency'

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
}))

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

type TemplateCategoryProps = ComponentProps<typeof TemplateCategory>

const mockItems: TemplateItemUI[] = [
  {
    id: 'item-1',
    name: 'Test Item 1',
    categoryId: 'category-1',
    amount: 50,
    color: '#FF0000',
    isFixedPayment: true,
  },
  {
    id: 'item-2',
    name: 'Test Item 2',
    categoryId: 'category-1',
    amount: 30,
    color: '#FF0000',
    isFixedPayment: true,
  },
]

const renderTemplateCategory = (props: TemplateCategoryProps) => {
  return mount(TemplateCategory, {
    props,
    global: {
      stubs: {
        EditableItemRow: {
          name: 'EditableItemRow',
          props: ['modelValue', 'currency', 'readonly'],
          template: '<div class="item-row" :data-readonly="String(readonly)" />',
        },
        ItemQuickAddRow: {
          template:
            '<button class="quick-add" @click="$emit(\'add\', { name: \'Rent\', amount: 900 })" />',
        },
      },
    },
  })
}

describe('TemplateCategory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should mount component properly', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('should have correct props', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
      readonly: true,
      defaultExpanded: false,
    })

    expect(wrapper.props('categoryId')).toBe('category-1')
    expect(wrapper.props('categoryName')).toBe('Food')
    expect(wrapper.props('categoryColor')).toBe('#FF0000')
    expect(wrapper.props('items')).toEqual(mockItems)
    expect(wrapper.props('currency')).toBe('USD')
    expect(wrapper.props('readonly')).toBe(true)
    expect(wrapper.props('defaultExpanded')).toBe(false)
  })

  it('should use default props', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    expect(wrapper.props('readonly')).toBe(false)
    expect(wrapper.props('defaultExpanded')).toBe(false)
  })

  it('should emit update-item event when child item emits update', async () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    const templateItem = wrapper.findComponent({ name: 'EditableItemRow' })
    const updatedItem = { ...mockItems[0], name: 'Updated' }
    await templateItem.vm.$emit('update:modelValue', updatedItem)
    expect(wrapper.emitted('update-item')).toBeTruthy()
    expect(wrapper.emitted('update-item')?.[0]).toEqual(['item-1', updatedItem])
  })

  it('should emit remove-item event when child item emits remove', async () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    const templateItem = wrapper.findComponent({ name: 'EditableItemRow' })
    await templateItem.vm.$emit('remove')
    expect(wrapper.emitted('remove-item')).toBeTruthy()
    expect(wrapper.emitted('remove-item')?.[0]).toEqual(['item-1'])
  })

  it('should emit add-item with the typed draft from the quick-add row', async () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    await wrapper.find('.quick-add').trigger('click')
    expect(wrapper.emitted('add-item')?.[0]).toEqual([
      'category-1',
      '#FF0000',
      { name: 'Rent', amount: 900 },
    ])
  })

  it('should handle empty items array', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: [],
      currency: 'USD',
      categoryIcon: 'eva-pricetags-outline',
    })

    expect(wrapper.props('items')).toEqual([])
  })

  it('should handle different currencies', () => {
    const currencies = ['USD', 'EUR', 'GBP']

    currencies.forEach((currency) => {
      const wrapper = renderTemplateCategory({
        categoryId: 'category-1',
        categoryName: 'Food',
        categoryColor: '#FF0000',
        items: mockItems,
        currency: currency as CurrencyCode,
        categoryIcon: 'eva-pricetags-outline',
      })

      expect(wrapper.props('currency')).toBe(currency)
    })
  })

  it('should handle readonly mode', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      readonly: true,
      categoryIcon: 'eva-pricetags-outline',
    })

    expect(wrapper.props('readonly')).toBe(true)
  })

  it('should render read-only rows without the quick-add row in readonly mode', () => {
    const wrapper = renderTemplateCategory({
      categoryId: 'category-1',
      categoryName: 'Food',
      categoryColor: '#FF0000',
      items: mockItems,
      currency: 'USD',
      readonly: true,
      categoryIcon: 'eva-pricetags-outline',
    })

    expect(wrapper.findAll('[data-readonly="true"]')).toHaveLength(2)
    expect(wrapper.find('.quick-add').exists()).toBe(false)
  })
})
