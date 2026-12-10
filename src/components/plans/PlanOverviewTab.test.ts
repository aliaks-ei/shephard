import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'
import { ref } from 'vue'

import PlanOverviewTab from './PlanOverviewTab.vue'
import type { PlanWithItems } from 'src/api'

installQuasarPlugin()

vi.mock('src/composables/usePlanOverview', () => ({
  usePlanOverview: vi.fn(() => ({
    categoryBudgets: ref([]),
    recentExpenses: ref([]),
    historyExpenses: ref([]),
    categoryExpenses: ref([]),
    historyQuery: {
      isPending: ref(false),
      isError: ref(false),
      isFetching: ref(false),
      isFetchingNextPage: ref(false),
      hasNextPage: ref(false),
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    },
    categoryHistoryQuery: {
      isPending: ref(false),
      isError: ref(false),
      isFetching: ref(false),
      isFetchingNextPage: ref(false),
      hasNextPage: ref(false),
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    },
    totalBudget: ref(0),
    totalSpent: ref(0),
    remainingBudget: ref(0),
  })),
}))

type PlanOverviewTabProps = ComponentProps<typeof PlanOverviewTab>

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
  plan_items: [],
}

const renderPlanOverviewTab = (props: PlanOverviewTabProps) => {
  return mount(PlanOverviewTab, {
    props,
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: true,
        }),
      ],
      stubs: {
        PlanSummaryCard: { template: '<div class="plan-summary-card" />' },
        RecentExpensesList: { template: '<div class="recent-expenses-list" />' },
        CategoryExpensesDialog: { template: '<div class="category-expenses-dialog" />' },
        AllExpensesDialog: { template: '<div class="all-expenses-dialog" />' },
        CategoryIcon: { template: '<div />' },
        'q-card': { template: '<div><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-icon': { template: '<i />' },
      },
    },
  })
}

describe('PlanOverviewTab', () => {
  it('shows the plan summary and recent expenses', () => {
    const wrapper = renderPlanOverviewTab({
      plan: mockPlan,
      isOwner: true,
      isEditMode: true,
      canAddExpenses: true,
    })

    expect(wrapper.find('.plan-summary-card').exists()).toBe(true)
    expect(wrapper.find('.recent-expenses-list').exists()).toBe(true)
  })
})
