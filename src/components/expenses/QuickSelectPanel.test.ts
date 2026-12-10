import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import QuickSelectPanel from './QuickSelectPanel.vue'
import { createMockPlanItem } from 'test/fixtures/plans'
import { createMockCategories } from 'test/fixtures/categories'
import type { PlanOption } from 'src/types'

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

const mockPlanOptions: PlanOption[] = [
  {
    label: 'Weekly Grocery',
    value: 'plan-1',
    status: 'active',
    startDate: '2024-01-01',
    endDate: '2024-01-07',
    currency: 'USD',
  },
]

const mockPlan = {
  id: 'plan-1',
  name: 'Weekly Grocery',
  currency: 'USD',
}

const mockPlanItems = [
  createMockPlanItem({ id: 'item-1', name: 'Milk', category_id: 'cat-1', amount: 5.99 }),
  createMockPlanItem({ id: 'item-2', name: 'Bread', category_id: 'cat-1', amount: 3.5 }),
]

const defaultProps = {
  phase: 'selection' as const,
  planId: null,
  selectedPlan: null,
  planOptions: mockPlanOptions,
  planDisplayValue: '',
  planItems: [],
  selectedPlanItems: [],
  selectedItemsTotal: 0,
}

it('shows the plan item selector only once a plan is selected', () => {
  const withoutPlan = mount(QuickSelectPanel, {
    props: { ...defaultProps, phase: 'selection' },
  })
  expect(withoutPlan.findComponent({ name: 'PlanSelectorField' }).exists()).toBe(true)
  expect(withoutPlan.findComponent({ name: 'PlanItemSelector' }).exists()).toBe(false)

  const withPlan = mount(QuickSelectPanel, {
    props: {
      ...defaultProps,
      planId: 'plan-1',
      selectedPlan: mockPlan,
      planItems: mockPlanItems,
    },
  })
  expect(withPlan.findComponent({ name: 'PlanItemSelector' }).exists()).toBe(true)
})

it('forwards plan selection events from the plan selector', async () => {
  const wrapper = mount(QuickSelectPanel, {
    props: defaultProps,
  })

  const planSelector = wrapper.findComponent({ name: 'PlanSelectorField' })
  await planSelector.vm.$emit('update:modelValue', 'plan-1')
  await planSelector.vm.$emit('plan-selected', 'plan-1')

  expect(wrapper.emitted('update:planId')).toBeTruthy()
  expect(wrapper.emitted('plan-selected')).toBeTruthy()
})

it('forwards readonly, loading and the selected category to the child selectors', () => {
  const wrapper = mount(QuickSelectPanel, {
    props: {
      ...defaultProps,
      readonly: true,
      loading: true,
      planId: 'plan-1',
      selectedPlan: mockPlan,
      planItems: mockPlanItems,
      selectedCategoryId: 'cat-1',
    },
  })

  const planSelector = wrapper.findComponent({ name: 'PlanSelectorField' })
  expect(planSelector.props('readonly')).toBe(true)
  expect(planSelector.props('loading')).toBe(true)
  expect(wrapper.findComponent({ name: 'PlanItemSelector' }).props('selectedCategoryId')).toBe(
    'cat-1',
  )
})

describe('finalize phase', () => {
  const finalizeProps = {
    ...defaultProps,
    phase: 'finalize' as const,
    planId: 'plan-1',
    selectedPlan: mockPlan,
    selectedPlanItems: mockPlanItems,
    selectedItemsTotal: 9.49,
  }

  it('shows the plan, the selected items and their total', () => {
    const wrapper = mount(QuickSelectPanel, { props: finalizeProps })

    expect(wrapper.text()).toContain('Review & Finalize')
    expect(wrapper.text()).toContain('Weekly Grocery')
    expect(wrapper.text()).toContain('Selected Items (2)')
    expect(wrapper.text()).toContain('Milk')
    expect(wrapper.text()).toContain('Bread')
    expect(wrapper.text()).toContain('$9.49')
  })

  it('emits remove-item when remove button is clicked', async () => {
    const wrapper = mount(QuickSelectPanel, { props: finalizeProps })

    const removeButtons = wrapper
      .findAllComponents({ name: 'QBtn' })
      .filter((btn) => btn.props('icon') === 'eva-close-outline')
    await removeButtons[0]?.trigger('click')

    expect(wrapper.emitted('remove-item')).toBeTruthy()
  })
})
