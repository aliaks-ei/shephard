import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import PlanItemSelector from './PlanItemSelector.vue'
import { createMockPlanItem } from 'test/fixtures/plans'
import { createMockCategories } from 'test/fixtures/categories'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: ref(createMockCategories()),
    getCategoryById: vi.fn((id: string) => createMockCategories().find((c) => c.id === id)),
    isPending: ref(false),
    categoriesMap: ref(new Map()),
    sortedCategories: ref([]),
    categoryCount: ref(0),
    data: ref(null),
  })),
}))

describe('PlanItemSelector', () => {
  const defaultProps = {
    planItems: [
      createMockPlanItem({ id: 'item-1', name: 'Milk', category_id: 'cat-1', amount: 5.99 }),
      createMockPlanItem({ id: 'item-2', name: 'Bread', category_id: 'cat-1', amount: 3.5 }),
      createMockPlanItem({ id: 'item-3', name: 'Gas', category_id: 'cat-2', amount: 50 }),
    ],
    currency: 'USD' as const,
    isLoading: false,
  }

  it('should display loading skeleton when isLoading is true', () => {
    const wrapper = mount(PlanItemSelector, {
      props: {
        ...defaultProps,
        isLoading: true,
      },
    })

    expect(wrapper.find('.q-skeleton').exists()).toBe(true)
  })

  it('filters unpaid items without discarding the selection', async () => {
    const wrapper = mount(PlanItemSelector, { props: defaultProps })
    await wrapper.findAllComponents({ name: 'QCheckbox' })[0]!.vm.$emit('update:modelValue', true)
    const input = wrapper.get('input[placeholder="Search unpaid items"]')
    await input.setValue('Gas')
    expect(wrapper.text()).not.toContain('Milk')
    await input.setValue('')
    expect(wrapper.text()).toContain('1 selected')
  })

  it('should display empty state when no plan items available', () => {
    const wrapper = mount(PlanItemSelector, {
      props: {
        ...defaultProps,
        planItems: [],
      },
    })

    expect(wrapper.text()).toContain('No unpaid fixed items in this plan')
  })

  it('should group items by category with counts, amounts and a checkbox per item', () => {
    const wrapper = mount(PlanItemSelector, {
      props: defaultProps,
    })

    expect(wrapper.findAllComponents({ name: 'QExpansionItem' })).toHaveLength(2)
    expect(wrapper.findAllComponents({ name: 'QCheckbox' })).toHaveLength(3)
    expect(wrapper.text()).toContain('Food')
    expect(wrapper.text()).toContain('Transport')
    expect(wrapper.text()).toContain('2 items available')
    expect(wrapper.text()).toContain('1 item available')
    expect(wrapper.text()).toContain('$5.99')
    expect(wrapper.text()).toContain('$3.50')
    expect(wrapper.text()).toContain('$50.00')
  })

  it('should sort categories with selectedCategoryId first', () => {
    const wrapper = mount(PlanItemSelector, {
      props: {
        ...defaultProps,
        selectedCategoryId: 'cat-2',
      },
    })

    const expansionItems = wrapper.findAllComponents({ name: 'QExpansionItem' })
    expect(expansionItems[0]?.text()).toContain('Transport')
  })

  it('emits the selection on check and an empty selection after deselectItem or clearSelection', async () => {
    const wrapper = mount(PlanItemSelector, {
      props: defaultProps,
    })
    const [milk] = defaultProps.planItems

    await wrapper.findAllComponents({ name: 'QCheckbox' })[0]?.vm.$emit('update:modelValue', true)
    expect(wrapper.emitted('item-selected')?.at(-1)).toEqual([[milk]])
    expect(wrapper.emitted('selection-changed')?.at(-1)).toEqual([[milk]])

    wrapper.vm.deselectItem('item-1')
    expect(wrapper.emitted('selection-changed')?.at(-1)).toEqual([[]])

    await wrapper.findAllComponents({ name: 'QCheckbox' })[0]?.vm.$emit('update:modelValue', true)
    wrapper.vm.clearSelection()
    expect(wrapper.emitted('selection-changed')?.at(-1)).toEqual([[]])
  })
})
