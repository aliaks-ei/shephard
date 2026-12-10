import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import type { ComponentProps } from 'vue-component-type-helpers'

import ItemCategory from './ItemCategory.vue'
import type { BaseItemUI } from 'src/types'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

type ItemCategoryProps = ComponentProps<typeof ItemCategory>

const createMockItems = (): BaseItemUI[] => [
  {
    id: 'item-1',
    name: 'Item 1',
    amount: 100,
    categoryId: 'cat-1',
    color: '#FF5722',
    isFixedPayment: true,
  },
  {
    id: 'item-2',
    name: 'Item 2',
    amount: 200,
    categoryId: 'cat-1',
    color: '#FF5722',
    isFixedPayment: true,
  },
]

const renderComponent = (props: ItemCategoryProps) => {
  return mount(ItemCategory, {
    props,
    global: {
      stubs: {
        'q-card': { template: '<div class="card"><slot /></div>' },
        'q-expansion-item': {
          template:
            '<div><div class="header"><slot name="header" /></div><div class="content"><slot /></div></div>',
          props: ['modelValue', 'label', 'caption', 'icon', 'expand-icon', 'expanded-icon'],
          emits: ['update:model-value'],
        },
        'q-item-section': { template: '<div><slot /></div>', props: ['avatar', 'side', 'style'] },
        'q-item-label': { template: '<div><slot /></div>', props: ['caption'] },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-list': { template: '<div><slot /></div>' },
        'q-btn': {
          template: '<button @click="$emit(\'click\')"><slot /></button>',
          props: ['flat', 'color', 'icon', 'label', 'no-caps'],
          emits: ['click'],
        },
        CategoryIcon: {
          template: '<div class="category-icon" />',
          props: ['color', 'icon', 'size'],
        },
        ItemQuickAddRow: {
          template:
            '<button class="quick-add" @click="$emit(\'add\', { name: \'Milk\', amount: 3 })" />',
        },
      },
    },
  })
}

describe('ItemCategory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    [2, '2 items', '$300.00'],
    [1, '1 item', '$100.00'],
    [0, '0 items', '$0.00'],
  ])('should render the name, a count and subtotal for %i items', (count, label, subtotal) => {
    const wrapper = renderComponent({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      categoryColor: '#FF5722',
      categoryIcon: 'eva-shopping-cart-outline',
      items: createMockItems().slice(0, count),
      currency: 'USD',
    })
    expect(wrapper.text()).toContain('Groceries')
    expect(wrapper.text()).toContain(label)
    expect(wrapper.text()).toContain(subtotal)
  })

  it('should render with different currencies', () => {
    const wrapper = renderComponent({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      categoryColor: '#FF5722',
      categoryIcon: 'eva-shopping-cart-outline',
      items: createMockItems(),
      currency: 'EUR',
    })
    expect(wrapper.text()).toContain('€300')
  })

  it('should emit add-item with the quick-add draft', async () => {
    const wrapper = renderComponent({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      categoryColor: '#FF5722',
      categoryIcon: 'eva-shopping-cart-outline',
      items: createMockItems(),
      currency: 'USD',
    })

    await wrapper.find('.quick-add').trigger('click')

    expect(wrapper.emitted('add-item')?.[0]).toEqual([
      'cat-1',
      '#FF5722',
      { name: 'Milk', amount: 3 },
    ])
  })

  it('should hide the quick-add row and the Add item button when readonly', () => {
    const wrapper = renderComponent({
      categoryId: 'cat-1',
      categoryName: 'Groceries',
      categoryColor: '#FF5722',
      categoryIcon: 'eva-shopping-cart-outline',
      items: createMockItems(),
      currency: 'USD',
      readonly: true,
    })

    expect(wrapper.find('.quick-add').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Add item')
  })

  it('should keep focus in the quick-add row after a quick add, and focus new rows otherwise', async () => {
    const focusNameInput = vi.fn()
    const FocusableRow = defineComponent({
      setup(_, { expose }) {
        expose({ focusNameInput })
        return () => h('div')
      },
    })
    const items = createMockItems()
    const firstItem = items[0]
    if (!firstItem) throw new Error('No items')

    const wrapper = mount(ItemCategory, {
      props: {
        categoryId: 'cat-1',
        categoryName: 'Groceries',
        categoryColor: '#FF5722',
        categoryIcon: 'eva-shopping-cart-outline',
        items,
        currency: 'USD' as const,
        'onAdd-item': (
          _categoryId: string,
          _color: string,
          draft: { name: string; amount: number },
        ) => wrapper.setProps({ items: [...items, { ...firstItem, id: 'item-3', ...draft }] }),
      },
      slots: {
        item: ({
          index,
          setItemRef,
        }: {
          index: number
          setItemRef: (el: unknown, i: number) => void
        }) => h(FocusableRow, { ref: (el) => setItemRef(el, index) }),
      },
      global: {
        stubs: {
          ItemQuickAddRow: {
            template:
              '<button class="quick-add" @click="$emit(\'add\', { name: \'Milk\', amount: 3 })" />',
          },
        },
      },
    })

    await wrapper.find('.quick-add').trigger('click')
    await nextTick()
    await nextTick()
    expect(focusNameInput).not.toHaveBeenCalled()

    await wrapper.setProps({
      items: [...(wrapper.props('items') as BaseItemUI[]), { ...firstItem, id: 'item-4' }],
    })
    await nextTick()
    expect(focusNameInput).toHaveBeenCalledTimes(1)
  })
})
