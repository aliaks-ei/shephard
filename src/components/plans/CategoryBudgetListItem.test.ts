import { createTestingPinia } from '@pinia/testing'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import CategoryBudgetListItem from './CategoryBudgetListItem.vue'
import type { CategoryBudget } from 'src/types'
import { usePreferencesStore } from 'src/stores/preferences'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

const category = (overrides: Partial<CategoryBudget>): CategoryBudget => ({
  categoryId: 'cat-1',
  categoryName: 'Entertainment',
  categoryColor: '#e879f9',
  categoryIcon: 'eva-tv-outline',
  plannedAmount: 25,
  actualAmount: 10,
  remainingAmount: 15,
  expenseCount: 1,
  ...overrides,
})

const render = (overrides: Partial<CategoryBudget>) =>
  mount(CategoryBudgetListItem, { props: { category: category(overrides), currency: 'USD' } })

describe('CategoryBudgetListItem', () => {
  it('shows what is left while under budget', () => {
    expect(render({}).text()).toContain('$15.00 left')
  })

  it('shows the overspend and a red tail even when remaining reports zero', () => {
    const wrapper = render({ actualAmount: 25.98, remainingAmount: 0 })

    expect(wrapper.text()).toContain('$0.98 over')
    expect(wrapper.find('.category-budget-row__overflow').exists()).toBe(true)
  })

  it('shows All used when the budget is spent exactly', () => {
    const wrapper = render({ actualAmount: 25, remainingAmount: 0 })

    expect(wrapper.text()).toContain('All used')
    expect(wrapper.find('.category-budget-row__overflow').exists()).toBe(false)
  })

  it('masks every amount in privacy mode and reveals them again when it is turned off', async () => {
    const wrapper = render({})
    const store = usePreferencesStore()

    store.preferences.isPrivacyModeEnabled = true
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('$**** left')
    expect(wrapper.text()).toContain('$**** of $****')
    expect(wrapper.text()).not.toMatch(/\d/)

    store.preferences.isPrivacyModeEnabled = false
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('$15.00 left')
  })
})
