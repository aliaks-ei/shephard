import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanCard from './PlanCard.vue'
import type { PlanWithPermission } from 'src/api'
import { useUserStore } from 'src/stores/user'
import * as currencyUtils from 'src/utils/currency'

installQuasarPlugin()

vi.mock('src/stores/user', () => ({
  useUserStore: vi.fn(),
}))

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn(
    (amount: number, currency: string) => `${currency} ${amount?.toFixed(2) ?? '0.00'}`,
  ),
  formatCurrencyPrivate: vi.fn((currency: string) => `${currency}****`),
}))

vi.mock('src/utils/plans', () => ({
  getPlanStatus: vi.fn(() => 'active'),
  getStatusText: vi.fn(() => '5 days left'),
  getStatusColor: vi.fn(() => 'green'),
  getStatusIcon: vi.fn(() => 'eva-play-circle-outline'),
  formatDateRange: vi.fn(() => 'Jan 1 - Jan 31, 2024'),
  getPlanPace: vi.fn(() => ({ status: 'ahead', dailyAllowance: 10, elapsedRatio: 0.1 })),
}))

type PlanCardProps = ComponentProps<typeof PlanCard>

const mockPlan: PlanWithPermission = {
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
  permission_level: 'edit',
  is_shared: true,
}

const renderPlanCard = (
  props: PlanCardProps,
  userProfile = { id: 'user-1' },
  isPrivacyModeEnabled = false,
) => {
  vi.mocked(useUserStore).mockReturnValue({
    userProfile,
  } as unknown as ReturnType<typeof useUserStore>)

  return mount(PlanCard, {
    props,
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: true,
          initialState: {
            preferences: {
              preferences: {
                theme: 'light',
                pushNotificationsEnabled: false,
                currency: 'EUR',
                isPrivacyModeEnabled,
              },
            },
          },
        }),
      ],
      stubs: {
        PlanCardMenu: {
          name: 'PlanCardMenu',
          template: '<div class="plan-card-menu" />',
          props: ['modelValue', 'id', 'canEdit', 'canShare', 'planStatus'],
          emits: ['update:modelValue'],
        },
        'q-dialog': {
          template: '<div v-if="modelValue"><slot /></div>',
          props: ['modelValue', 'persistent'],
        },
        'q-card': { template: '<div><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-card-actions': { template: '<div><slot /></div>' },
        'q-btn': {
          template:
            '<button class="q-btn" v-bind="$attrs" @click.stop="$emit(\'click\', $event)"><slot /></button>',
          props: ['flat', 'label', 'color', 'unelevated'],
          emits: ['click'],
        },
        'q-tooltip': { template: '<div />' },
        DeleteDialog: { template: '<div />', props: ['modelValue'] },
        'q-icon': {
          template: '<i></i>',
          props: ['name', 'size'],
        },
      },
    },
  })
}

describe('PlanCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the plan name, total, date range and status pill', () => {
    const wrapper = renderPlanCard({ plan: mockPlan })

    expect(wrapper.text()).toContain(mockPlan.name)
    expect(wrapper.text()).toContain('USD 1000.00')
    expect(wrapper.text()).toContain('Jan 1 - Jan 31, 2024')
    expect(wrapper.find('.text-amount').classes()).not.toContain('text-primary')

    const pill = wrapper.find('.status-pill')
    expect(pill.text()).toContain('5 days left')
    expect(pill.classes()).toContain('status-pill--success')
  })

  it('emits edit when the card is clicked, but not from the overflow actions button', async () => {
    const wrapper = renderPlanCard({ plan: mockPlan })

    await wrapper.find('button[aria-label="Actions for Test Plan"]').trigger('click')
    expect(wrapper.emitted('edit')).toBeFalsy()

    await wrapper.find('.q-item').trigger('click')
    expect(wrapper.emitted('edit')?.[0]).toEqual([mockPlan.id])
  })

  it('exposes menu semantics on the overflow actions button, also for view-only plans', () => {
    const wrapper = renderPlanCard({
      plan: { ...mockPlan, owner_id: 'different-user', permission_level: 'view' },
    })

    const actionsButton = wrapper.find('button[aria-label="Actions for Test Plan"]')
    expect(actionsButton.attributes('aria-haspopup')).toBe('menu')
    expect(actionsButton.attributes('aria-expanded')).toBe('false')
    expect(actionsButton.attributes('aria-controls')).toBe(`plan-actions-${mockPlan.id}`)
    expect(wrapper.find('.plan-card-menu').exists()).toBe(true)
  })

  it.each([
    ['the owner', 'user-1', true],
    ['a collaborator', 'owner-2', false],
  ])('lets %s share from the card menu: %s', async (_label, ownerId, canShare) => {
    const wrapper = renderPlanCard({
      plan: { ...mockPlan, owner_id: ownerId, permission_level: 'edit' },
    })

    await wrapper.find('button[aria-label="Actions for Test Plan"]').trigger('click')

    expect(wrapper.findComponent({ name: 'PlanCardMenu' }).props('canShare')).toBe(canShare)
  })

  it.each([
    ['edit', 'text-info'],
    ['view', 'text-warning'],
  ] as const)('marks a shared plan with %s access as %s', (permission_level, toneClass) => {
    const wrapper = renderPlanCard({
      plan: { ...mockPlan, owner_id: 'different-user', permission_level },
    })

    expect(wrapper.html()).toContain(toneClass)
  })

  it.each([
    [false, 'formatCurrency', 'formatCurrencyPrivate'],
    [true, 'formatCurrencyPrivate', 'formatCurrency'],
  ] as const)('with privacy mode %s formats amounts with %s', (privacy, used, unused) => {
    renderPlanCard({ plan: mockPlan }, { id: 'user-1' }, privacy)

    expect(vi.mocked(currencyUtils[used])).toHaveBeenCalled()
    expect(vi.mocked(currencyUtils[unused])).not.toHaveBeenCalled()
  })

  it('shows spend progress and the pace status when spent is known', () => {
    const wrapper = renderPlanCard({ plan: mockPlan, spent: 400 })

    expect(wrapper.text()).toContain('USD 400.00')
    expect(wrapper.text()).toContain('of')
    expect(wrapper.text()).toContain('Ahead of plan')
  })

  it('shows the overspend amount when spent passes the budget', () => {
    const wrapper = renderPlanCard({ plan: mockPlan, spent: 1012.4 })

    expect(wrapper.text()).toContain('USD 12.40 over')
  })

  it('shows member initials and folds extra members into a count', () => {
    const wrapper = renderPlanCard({ plan: mockPlan, memberInitials: ['J', 'S', 'D', 'B'] })

    const members = wrapper.findAll('.plan-card__member').map((member) => member.text())
    expect(members).toEqual(['J', 'S', '+2'])
    expect(wrapper.find('.plan-card__members').attributes('aria-label')).toBe(
      'Shared with 4 people',
    )
  })
})
