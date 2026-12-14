import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { Platform, Screen } from 'quasar'
import CustomEntryPanel from './CustomEntryPanel.vue'
import { createMockCategories } from 'test/fixtures/categories'
import type * as AiApi from 'src/api/ai'
import type { PlanOption } from 'src/types'
import type { ExpenseSuggestion } from 'src/composables/useExpenseRegistration'

installQuasarPlugin()

const { mockSuggestExpenseCategory } = vi.hoisted(() => ({
  mockSuggestExpenseCategory: vi.fn(),
}))

vi.mock('src/api/ai', async (importOriginal) => ({
  ...(await importOriginal<typeof AiApi>()),
  suggestExpenseCategory: mockSuggestExpenseCategory,
}))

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

const mockCategoryOptions = [
  {
    label: 'Food',
    value: 'cat-1',
    color: '#FF5722',
    icon: 'eva-pricetags-outline',
    plannedAmount: 100,
    actualAmount: 50,
    remainingAmount: 50,
  },
  {
    label: 'Home',
    value: 'cat-2',
    color: '#3F51B5',
    icon: 'eva-home-outline',
    plannedAmount: 1000,
    actualAmount: 0,
    remainingAmount: 1000,
  },
]

const mockSuggestions: ExpenseSuggestion[] = [
  {
    key: 'plan-item:item-1',
    name: 'Rent',
    amount: 950,
    currency: 'USD',
    categoryId: 'cat-2',
    planItemId: 'item-1',
  },
  {
    key: 'plan-item:item-2',
    name: 'Groceries',
    amount: 120,
    currency: 'USD',
    categoryId: 'cat-1',
    planItemId: 'item-2',
  },
]

const defaultProps = {
  planId: null,
  selectedPlan: null,
  planOptions: mockPlanOptions,
  planDisplayValue: '',
  categoryId: null,
  categoryOptions: [],
  name: '',
  amount: null,
  currency: null,
  expenseDate: '2024-01-15',
  nameRules: [(val: string) => !!val || 'Required'],
  amountRules: [(val: number) => !!val || 'Required'],
}

const planProps = {
  ...defaultProps,
  planId: 'plan-1',
  selectedPlan: mockPlan,
  planDisplayValue: 'Weekly Grocery',
  categoryOptions: mockCategoryOptions,
}

function mountPanel(
  props: Record<string, unknown> = {},
  { privacyMode = false }: { privacyMode?: boolean } = {},
) {
  return mount(CustomEntryPanel, {
    props: { ...defaultProps, ...props },
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          initialState: { preferences: { preferences: { isPrivacyModeEnabled: privacyMode } } },
        }),
      ],
    },
  })
}

function chip(wrapper: ReturnType<typeof mountPanel>, name: string) {
  return wrapper
    .findAllComponents({ name: 'QSelect' })
    .find((select) => select.classes().includes(`expense-chip--${name}`))!
}

function nameInput(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper
    .findAllComponents({ name: 'QInput' })
    .find((input) => input.props('for') === 'expense-name-input')!
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
})

it('shows the amount and the name field first', () => {
  const wrapper = mountPanel()

  expect(wrapper.find('#expense-amount-input').exists()).toBe(true)
  expect(nameInput(wrapper).find('input').attributes('placeholder')).toBe('What was it?')
})

it('shows the currency symbol in front of the amount', () => {
  const wrapper = mountPanel({ ...planProps, currency: 'EUR' })

  expect(wrapper.find('.expense-amount__symbol').text()).toBe('€')
})

it('keeps category and plan first and expands currency and date on request', async () => {
  const wrapper = mountPanel(planProps)

  const details = wrapper.get('[aria-label="Change currency or date"]')
  expect(details.text()).toContain('15 Jan 2024')
  expect(wrapper.find('.expense-chip--currency').exists()).toBe(false)
  await details.trigger('click')
  expect(wrapper.get('.expense-chip--currency').isVisible()).toBe(true)
  expect(wrapper.get('.expense-chip--date').isVisible()).toBe(true)
  const chips = wrapper.findAll('.expense-chips > .expense-chip').map((el) => el.classes())
  expect(
    chips.map((c) => c.find((name) => /^expense-chip--(category|plan|currency|date)$/.test(name))),
  ).toEqual([
    'expense-chip--category',
    'expense-chip--plan',
    'expense-chip--currency',
    'expense-chip--date',
  ])
  expect(wrapper.find('.expense-chip--date').text()).toContain('15 Jan 2024')
})

it('disables the category chip when no plan is selected', () => {
  const wrapper = mountPanel()

  expect(chip(wrapper, 'category').props('disable')).toBe(true)
})

it('enables the category chip when a plan is selected', () => {
  const wrapper = mountPanel(planProps)

  expect(chip(wrapper, 'category').props('disable')).toBe(false)
})

it('makes the category chip readonly when defaultCategoryId is set', () => {
  const wrapper = mountPanel({ ...planProps, defaultCategoryId: 'cat-1' })

  expect(chip(wrapper, 'category').props('readonly')).toBe(true)
})

it('makes the plan chip readonly when the plan is fixed', () => {
  const wrapper = mountPanel({ ...planProps, readonly: true })

  expect(chip(wrapper, 'plan').props('readonly')).toBe(true)
})

it('emits update:planId and plan-selected when the plan chip changes', async () => {
  const wrapper = mountPanel(planProps)

  await chip(wrapper, 'plan').vm.$emit('update:modelValue', 'plan-2')

  expect(wrapper.emitted('update:planId')).toContainEqual(['plan-2'])
  expect(wrapper.emitted('plan-selected')).toContainEqual(['plan-2'])
})

it('emits update:currency when the currency chip changes', async () => {
  const wrapper = mountPanel(planProps)

  await wrapper.get('[aria-label="Change currency or date"]').trigger('click')
  await chip(wrapper, 'currency').vm.$emit('update:modelValue', 'EUR')

  expect(wrapper.emitted('update:currency')).toContainEqual(['EUR'])
})

it('emits update:name and update:amount from the inputs', async () => {
  const wrapper = mountPanel()

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Coffee')
  const amountInput = wrapper
    .findAllComponents({ name: 'QInput' })
    .find((input) => input.props('for') === 'expense-amount-input')!
  await amountInput.vm.$emit('update:modelValue', '15,50')

  expect(wrapper.emitted('update:name')).toContainEqual(['Coffee'])
  expect(wrapper.emitted('update:amount')).toContainEqual([15.5])
})

it('waits for categories to load before applying a detected category', async () => {
  vi.useFakeTimers()
  mockSuggestExpenseCategory.mockResolvedValue({
    status: 'selected',
    suggestion: {
      categoryId: 'cat-1',
      categoryName: 'Food',
      confidence: 0.95,
      reasoning: 'Matched a planned item.',
      source: 'plan_item',
    },
  })
  const wrapper = mountPanel({ ...planProps, categoryOptions: [], isLoadingCategories: true })

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Groceries')
  expect(mockSuggestExpenseCategory).not.toHaveBeenCalled()

  await wrapper.setProps({ isLoadingCategories: false, categoryOptions: mockCategoryOptions })
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()

  expect(mockSuggestExpenseCategory).toHaveBeenCalledWith('Groceries', 'plan-1')
  expect(wrapper.emitted('update:categoryId')).toContainEqual(['cat-1'])
})

it('shows the category chip loading while a category is being detected', async () => {
  vi.useFakeTimers()
  let resolveSuggestion: (value: unknown) => void = () => undefined
  mockSuggestExpenseCategory.mockReturnValue(
    new Promise((resolve) => {
      resolveSuggestion = resolve
    }),
  )
  const wrapper = mountPanel(planProps)

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Groceries')
  await vi.advanceTimersByTimeAsync(300)

  expect(wrapper.find('.expense-chip--category').text()).toContain('Finding category')

  resolveSuggestion({ status: 'unavailable', reason: 'no_matching_category' })
  await flushPromises()

  expect(wrapper.find('.expense-chip--category').text()).not.toContain('Finding category')
})

it('asks the user to choose a category when detection finds no match', async () => {
  vi.useFakeTimers()
  mockSuggestExpenseCategory.mockResolvedValue({
    status: 'unavailable',
    reason: 'no_matching_category',
  })
  const wrapper = mountPanel(planProps)

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Birthday gift')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()

  expect(wrapper.find('.expense-chip--category').text()).toContain('Choose category')
  expect(wrapper.find('.expense-chip--needs').exists()).toBe(true)
})

it('asks the user to choose a category when detection fails, for example offline', async () => {
  vi.useFakeTimers()
  mockSuggestExpenseCategory.mockRejectedValue(new Error('Failed to fetch'))
  const wrapper = mountPanel(planProps)

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Bakery')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()

  expect(wrapper.find('.expense-chip--category').text()).toContain('Choose category')
})

it('ignores a detected category that is not in the plan', async () => {
  vi.useFakeTimers()
  mockSuggestExpenseCategory.mockResolvedValue({
    status: 'selected',
    suggestion: {
      categoryId: 'missing-category',
      categoryName: 'Missing',
      confidence: 0.95,
      reasoning: 'Matched by category detection.',
      source: 'model',
    },
  })
  const wrapper = mountPanel(planProps)

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Unexpected merchant')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()

  expect(mockSuggestExpenseCategory).toHaveBeenCalled()
  expect(wrapper.emitted('update:categoryId')).toBeUndefined()
  expect(wrapper.text()).not.toContain("Couldn't apply")
})

it('shows no AI indicator after a category is detected', async () => {
  vi.useFakeTimers()
  mockSuggestExpenseCategory.mockResolvedValue({
    status: 'selected',
    suggestion: {
      categoryId: 'cat-1',
      categoryName: 'Food',
      confidence: 0.95,
      reasoning: 'Matched a planned item.',
      source: 'plan_item',
    },
  })
  const wrapper = mountPanel(planProps)

  await nameInput(wrapper).vm.$emit('update:modelValue', 'Groceries')
  await vi.advanceTimersByTimeAsync(300)
  await flushPromises()

  expect(wrapper.emitted('update:categoryId')).toContainEqual(['cat-1'])
  expect(wrapper.text()).not.toContain('automatically')
  expect(wrapper.text()).not.toContain('AI')
})

it('shows the selected category with its icon', () => {
  const wrapper = mountPanel({ ...planProps, categoryId: 'cat-1' })

  expect(wrapper.find('.expense-chip--category').text()).toContain('Food')
  expect(wrapper.findComponent({ name: 'CategoryIcon' }).exists()).toBe(true)
})

it('shows the budget impact once category and amount are set', () => {
  const wrapper = mountPanel({ ...planProps, categoryId: 'cat-1', amount: 25 })

  expect(wrapper.text()).toContain('left in Food after this')
  expect(wrapper.text()).toContain('$25.00')
})

it('hides the budget impact without an amount or while saving', () => {
  expect(mountPanel({ ...planProps, categoryId: 'cat-1', amount: null }).text()).not.toContain(
    'after this',
  )
  expect(mountPanel({ ...planProps, categoryId: 'cat-1', amount: 0 }).text()).not.toContain(
    'after this',
  )
  expect(
    mountPanel({ ...planProps, categoryId: 'cat-1', amount: 25, loading: true }).text(),
  ).not.toContain('after this')
})

it('masks the budget impact amount in privacy mode', () => {
  const wrapper = mountPanel(
    { ...planProps, categoryId: 'cat-1', amount: 25 },
    { privacyMode: true },
  )

  expect(wrapper.text()).toContain('$****')
  expect(wrapper.text()).not.toContain('$25.00')
})

function planList(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper.find('.custom-entry__plan')
}

it('lists the unpaid plan items with category and amount', () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions })

  const items = wrapper.findAll('.custom-entry__plan-item')
  expect(items).toHaveLength(2)
  expect(items[0]!.text()).toContain('Rent')
  expect(items[0]!.text()).toContain('Home')
  expect(items[0]!.text()).toContain('$950.00')
  expect(planList(wrapper).text()).toContain('2 unpaid')
  expect(planList(wrapper).text()).toContain('Pick several')
})

it('hides the plan list when the plan has no unpaid items', () => {
  const wrapper = mountPanel(planProps)

  expect(planList(wrapper).exists()).toBe(false)
})

it('filters plan items by the typed name', () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions, name: 'groc' })

  const items = wrapper.findAll('.custom-entry__plan-item')
  expect(items.map((item) => item.find('.custom-entry__plan-name').text())).toEqual(['Groceries'])
  expect(planList(wrapper).text()).toContain('1 of 2')
})

it('says a name with no matching plan item is saved as a new expense', () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions, name: 'Taxi' })

  expect(wrapper.findAll('.custom-entry__plan-item')).toHaveLength(0)
  expect(planList(wrapper).text()).toContain('No planned item matches “Taxi”')
})

it('only lists items in the preset category', () => {
  const wrapper = mountPanel({
    ...planProps,
    suggestions: mockSuggestions,
    defaultCategoryId: 'cat-1',
  })

  const text = planList(wrapper).text()
  expect(text).toContain('Groceries')
  expect(text).not.toContain('Rent')
})

it('masks plan item amounts in privacy mode', () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions }, { privacyMode: true })

  const text = planList(wrapper).text()
  expect(text).toContain('$****')
  expect(text).not.toContain('$950.00')
})

it('applies a suggestion on tap and unlinks it on a second tap', async () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions })
  const rent = () => wrapper.findAll('.custom-entry__plan-item')[0]!

  await rent().trigger('click')
  expect(wrapper.emitted('apply-suggestion')).toEqual([[mockSuggestions[0]]])
  expect(rent().attributes('aria-pressed')).toBe('true')

  await rent().trigger('click')
  expect(wrapper.emitted('update:planItemId')).toEqual([[null]])
  expect(rent().attributes('aria-pressed')).toBe('false')
})

it('unlinks the plan item when the user renames the expense', async () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions })

  await wrapper.findAll('.custom-entry__plan-item')[0]!.trigger('click')
  await wrapper.setProps({ name: 'Rent', planItemId: 'item-1' })
  await nameInput(wrapper).vm.$emit('update:modelValue', 'Rent and parking')

  expect(wrapper.emitted('update:planItemId')).toEqual([[null]])
})

it('opens the full plan item list', async () => {
  const wrapper = mountPanel({ ...planProps, suggestions: mockSuggestions })

  await wrapper.find('.custom-entry__all-items').trigger('click')

  expect(wrapper.emitted('open-plan-items')).toHaveLength(1)
})

it('types the amount on the keypad on touch phones', async () => {
  const hadTouch = Platform.has.touch
  Platform.has.touch = true
  Screen.setSizes({ md: 99999 })
  try {
    const wrapper = mountPanel(planProps)

    expect(wrapper.findComponent({ name: 'AmountKeypad' }).exists()).toBe(true)
    const press = (label: string) =>
      wrapper.find(`.amount-keypad__key[aria-label="${label}"]`).trigger('click')
    await press('4')
    await press('Decimal comma')
    await press('5')

    expect(wrapper.emitted('update:amount')?.at(-1)).toEqual([4.5])
    expect(wrapper.find('#expense-amount-input').text()).toBe('4,5')

    await nameInput(wrapper).vm.$emit('focus')
    expect(wrapper.findComponent({ name: 'AmountKeypad' }).exists()).toBe(false)

    await wrapper.find('#expense-amount-input').trigger('click')
    expect(wrapper.findComponent({ name: 'AmountKeypad' }).exists()).toBe(true)
  } finally {
    Platform.has.touch = hadTouch
    Screen.setSizes({ md: 1024 })
  }
})
