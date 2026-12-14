import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import { ref } from 'vue'
import PlanItemsTrackingTab from './PlanItemsTrackingTab.vue'
import type { PlanWithItems } from 'src/api'

installQuasarPlugin()

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
}))

const updateCompletion = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('src/queries/plans', () => ({
  useUpdatePlanItemCompletionMutation: vi.fn(() => ({
    mutateAsync: updateCompletion,
    isPending: ref(false),
  })),
}))

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: ref([]),
    getCategoryById: vi.fn((id: string) =>
      id === 'cat-1'
        ? {
            id: 'cat-1',
            name: 'Food',
            color: '#ff0000',
            icon: 'eva-pricetags-outline',
          }
        : null,
    ),
    isPending: ref(false),
    categoriesMap: ref(new Map()),
    sortedCategories: ref([]),
    categoryCount: ref(0),
    data: ref(null),
  })),
}))

vi.mock('src/queries/expenses', () => ({
  usePlanItemExpenseIds: vi.fn(() => ({
    fetchExpenseIds: vi.fn().mockResolvedValue([]),
  })),
  useCreateExpenseMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
  useDeleteExpenseMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
  useDeleteExpensesBatchMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
}))

type PlanItemsTrackingTabProps = ComponentProps<typeof PlanItemsTrackingTab>

const mockPlan: PlanWithItems = {
  id: 'plan-1',
  name: 'Test Plan',
  owner_id: 'user-1',
  currency: 'USD',
  total: 1000,
  start_date: '2024-01-01',
  end_date: '2024-01-31',
  status: 'active',
  template_id: 'template-1',
  created_at: '2023-12-01T00:00:00Z',
  updated_at: '2023-12-01T00:00:00Z',
  plan_items: [
    {
      id: 'item-1',
      plan_id: 'plan-1',
      category_id: 'cat-1',
      name: 'Test Item',
      amount: 100,
      is_completed: false,
      is_fixed_payment: true,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    },
  ],
}

const renderPlanItemsTrackingTab = (props: PlanItemsTrackingTabProps) => {
  return mount(PlanItemsTrackingTab, {
    props,
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: true,
        }),
      ],
      stubs: {
        DeleteDialog: {
          template: `<div><button class="cancel" @click="$emit('update:modelValue', false)" /><button class="confirm" @click="$emit('confirm')" /></div>`,
        },
        CategoryIcon: { template: '<div class="category-icon" />' },
        CompactDisplayItemRow: {
          template:
            '<div class="compact-row" @click="$emit(\'click\')"><slot name="leading" />{{ name }} {{ amount }}<slot name="trailing" /></div>',
          props: ['name', 'amount', 'currency', 'clickable', 'dense', 'strike', 'muted'],
        },
        'q-card': { template: '<div><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-linear-progress': { template: '<div class="q-linear-progress" />' },
        'q-skeleton': { template: '<div class="q-skeleton" />' },
        'q-icon': { template: '<i />' },
      },
    },
  })
}

describe('PlanItemsTrackingTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should display plan items with a progress bar', () => {
    const wrapper = renderPlanItemsTrackingTab({
      plan: mockPlan,
      canEdit: true,
      currency: 'USD',
    })

    expect(wrapper.text()).toContain('Test Item')
    expect(wrapper.find('.compact-row').exists()).toBe(true)
    expect(wrapper.find('.q-linear-progress').exists()).toBe(true)
  })

  it('only offers expense registration with permission and emits the fixed item id', async () => {
    const wrapper = renderPlanItemsTrackingTab({ plan: mockPlan, canEdit: true, currency: 'USD' })
    const selector = '[aria-label="Record expense for Test Item"]'
    expect(wrapper.find(selector).exists()).toBe(false)
    await wrapper.setProps({ canAddExpenses: true })
    await wrapper.get(selector).trigger('click')
    expect(wrapper.emitted('add-expense')).toEqual([['cat-1', 'item-1']])
  })

  it('only reverses a payment after confirmation', async () => {
    const wrapper = renderPlanItemsTrackingTab({
      plan: { ...mockPlan, plan_items: [{ ...mockPlan.plan_items[0]!, is_completed: true }] },
      canEdit: true,
      currency: 'USD',
    })
    const undo = wrapper.get('[aria-label="Undo payment for Test Item"]')
    await undo.trigger('click')
    await wrapper.get('.cancel').trigger('click')
    expect(wrapper.find('.confirm').exists()).toBe(false)
    await undo.trigger('click')
    expect(updateCompletion).not.toHaveBeenCalled()
    await wrapper.get('.confirm').trigger('click')
    expect(updateCompletion).toHaveBeenCalledTimes(1)
  })

  it('separates unpaid, paid and flexible items without exposing payment actions to viewers', () => {
    const base = mockPlan.plan_items[0]!
    const wrapper = renderPlanItemsTrackingTab({
      plan: {
        ...mockPlan,
        plan_items: [
          { ...base, id: 'paid', name: 'Paid rent', is_completed: true },
          { ...base, id: 'flex', name: 'Travel', is_fixed_payment: false },
          base,
        ],
      },
      canEdit: false,
      currency: 'USD',
    })
    const groups = wrapper.findAll('section')
    expect(groups.map((group) => group.get('h3').text())).toEqual([
      'Unpaid',
      'Paid',
      'Flexible items',
    ])
    expect(groups[0]!.text()).toContain('Test Item')
    expect(groups[1]!.text()).toContain('Paid rent')
    expect(groups[2]!.text()).toContain('Travel')
    expect(wrapper.find('[aria-label^="Undo payment"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label^="Record expense"]').exists()).toBe(false)
  })

  it('should show empty state when no items', () => {
    const emptyPlan = { ...mockPlan, plan_items: [] }
    const wrapper = renderPlanItemsTrackingTab({
      plan: emptyPlan,
      canEdit: true,
      currency: 'USD',
    })

    expect(wrapper.text()).toContain('No Items to Track')
  })

  it('should show loading state when plan is null', () => {
    const wrapper = renderPlanItemsTrackingTab({
      plan: null,
      canEdit: true,
      currency: 'USD',
    })

    const skeletons = wrapper.findAll('.q-skeleton')
    expect(skeletons.length).toBeGreaterThan(0)
  })
})
