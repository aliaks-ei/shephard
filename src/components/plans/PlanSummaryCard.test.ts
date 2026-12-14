import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import PlanSummaryCard from './PlanSummaryCard.vue'
import type { PlanWithItems } from 'src/api'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
  formatCurrencyWithSign: vi.fn(
    (amount: number, currency: string) =>
      `${amount < 0 ? '−' : ''}${currency} ${Math.abs(amount).toFixed(2)}`,
  ),
}))

vi.mock('src/utils/plans', () => ({
  getStatusText: vi.fn(() => 'Active'),
  getStatusColor: vi.fn(() => 'green'),
  getStatusIcon: vi.fn(() => 'eva-play-circle-outline'),
  formatDateRange: vi.fn(() => 'Jan 1 - Jan 31, 2024'),
  getPlanPace: vi.fn(() => null),
}))

vi.mock('src/composables/useCountUp', () => ({
  useCountUp: vi.fn((target: MaybeRefOrGetter<number>) => ({
    displayValue: computed(() => toValue(target)),
  })),
}))

type PlanSummaryCardProps = ComponentProps<typeof PlanSummaryCard>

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

const renderPlanSummaryCard = (props: PlanSummaryCardProps) => {
  return mount(PlanSummaryCard, {
    props,
    global: {
      stubs: {
        'q-card': { template: '<div><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-icon': {
          template: '<i class="q-icon" :data-name="name"></i>',
          props: ['name', 'size'],
        },
        'q-separator': { template: '<hr />' },
        'q-linear-progress': {
          template: '<div class="q-linear-progress" />',
          props: ['value', 'color', 'size'],
        },
      },
    },
  })
}

describe('PlanSummaryCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the remaining budget heading and date range', () => {
    const wrapper = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 500,
      stillToPay: 500,
      currency: 'USD',
    })

    expect(wrapper.text()).toContain('Remaining budget')
    expect(wrapper.text()).toContain('Jan 1 - Jan 31, 2024')
  })

  it('should display budget, spent, remaining and progress', () => {
    const wrapper = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 500,
      stillToPay: 500,
      currency: 'USD',
    })

    expect(wrapper.text()).toContain('left of')
    expect(wrapper.text()).toContain('USD 1000.00')
    expect(wrapper.text()).toContain('spent')
    expect(wrapper.text()).toContain('USD 500.00')
    expect(wrapper.text()).toContain('50%')
    expect(wrapper.find('.q-linear-progress').classes()).toContain('progress-animated')
  })

  it('should display a status pill with the plan status', () => {
    const wrapper = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 500,
      stillToPay: 500,
      currency: 'USD',
    })

    const pill = wrapper.find('.status-pill')
    expect(pill.exists()).toBe(true)
    expect(pill.text()).toContain('Active')
    expect(pill.classes()).toContain('status-pill--success')
    expect(pill.classes()).toContain('status-pill--md')
    expect(pill.find('.q-icon').attributes('data-name')).toBe('eva-play-circle-outline')
  })

  it('should fall back to a muted Unknown pill when plan is null', () => {
    const wrapper = renderPlanSummaryCard({
      plan: null,
      totalBudget: 0,
      totalSpent: 0,
      stillToPay: 0,
      currency: 'USD',
    })

    const pill = wrapper.find('.status-pill')
    expect(pill.text()).toContain('Unknown')
    expect(pill.classes()).toContain('status-pill--muted')
  })

  it('should update the animated amounts when props change', async () => {
    const wrapper = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 500,
      stillToPay: 500,
      currency: 'USD',
    })

    await wrapper.setProps({ totalSpent: 750, stillToPay: 250 })

    expect(wrapper.text()).toContain('USD 750.00')
    expect(wrapper.text()).toContain('USD 250.00')
  })

  it('should show the overspend and mark the bar and pill red only when over budget', () => {
    const under = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 500,
      stillToPay: 500,
      currency: 'USD',
    })
    expect(under.find('.plan-summary__progress--over').exists()).toBe(false)

    const over = renderPlanSummaryCard({
      plan: mockPlan,
      totalBudget: 1000,
      totalSpent: 1150,
      stillToPay: -150,
      currency: 'USD',
    })
    expect(over.find('.plan-summary__progress--over').exists()).toBe(true)
    expect(over.find('.status-pill').text()).toContain('Over budget')
    expect(over.text()).toContain('Over')
    expect(over.text()).toContain('USD 150.00')
    expect(over.text()).toContain('115%')
  })
})
