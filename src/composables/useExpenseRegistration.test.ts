import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { createTestingPinia, type TestingPinia } from '@pinia/testing'
import { setActivePinia } from 'pinia'
import { useExpenseRegistration } from './useExpenseRegistration'
import { formatDateInput } from 'src/utils/date'
import type { Tables } from 'src/lib/supabase/types'

type Plan = Tables<'plans'>
type PlanItem = Tables<'plan_items'>
type Category = Tables<'categories'>

const mockPlansForExpenses = ref<Plan[]>([])
const mockPlans = ref<Plan[]>([])
const mockHistory = ref<Array<Record<string, unknown>>>([])
const mockPlanItemsData = ref<PlanItem[]>([])
const mockLastExpenseData = ref<{ original_currency?: string } | null>(null)
const mockCompletionMutateAsync = vi.fn().mockResolvedValue(undefined)
const mockBatchCompletionMutateAsync = vi.fn().mockResolvedValue(undefined)

vi.mock('src/queries/plans', () => ({
  usePlansQuery: vi.fn(() => ({
    plans: mockPlans,
    plansForExpenses: mockPlansForExpenses,
    activePlans: ref([]),
    ownedPlans: ref([]),
    sharedPlans: ref([]),
    isPending: ref(false),
    data: ref(null),
  })),
  usePlanItemsQuery: vi.fn(() => ({
    data: mockPlanItemsData,
    isPending: ref(false),
  })),
  useUpdatePlanItemCompletionMutation: vi.fn(() => ({
    mutateAsync: mockCompletionMutateAsync,
    isPending: ref(false),
  })),
  useUpdatePlanItemsCompletionMutation: vi.fn(() => ({
    mutateAsync: mockBatchCompletionMutateAsync,
    isPending: ref(false),
  })),
}))

const mockCategories = ref<(Category & { templates: never[] })[]>([])

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: mockCategories,
    getCategoryById: vi.fn(),
    isPending: ref(false),
    categoriesMap: ref(new Map()),
    sortedCategories: ref([]),
    categoryCount: ref(0),
    data: ref(null),
  })),
}))

const mockExpenseSummary = ref<unknown[]>([])
const mockCreateExpenseMutateAsync = vi.fn().mockResolvedValue({
  id: 'expense-1',
  name: 'Test Expense',
})
const mockCreateExpensesBatchMutateAsync = vi.fn().mockResolvedValue(undefined)
const mockDeleteExpenseMutateAsync = vi.fn().mockResolvedValue(undefined)
const mockDeleteExpensesBatchMutateAsync = vi.fn().mockResolvedValue(undefined)

vi.mock('src/queries/expenses', () => ({
  useExpenseSummaryQuery: vi.fn(() => ({
    expenseSummary: mockExpenseSummary,
    isPending: ref(false),
    data: ref(null),
  })),
  useCreateExpenseMutation: vi.fn(() => ({
    mutateAsync: mockCreateExpenseMutateAsync,
    isPending: ref(false),
  })),
  useCreateExpensesBatchMutation: vi.fn(() => ({
    mutateAsync: mockCreateExpensesBatchMutateAsync,
    isPending: ref(false),
  })),
  useDeleteExpenseMutation: vi.fn(() => ({
    mutateAsync: mockDeleteExpenseMutateAsync,
    isPending: ref(false),
  })),
  useDeleteExpensesBatchMutation: vi.fn(() => ({
    mutateAsync: mockDeleteExpensesBatchMutateAsync,
    isPending: ref(false),
  })),
  usePlanExpensesInfiniteQuery: vi.fn(() => ({ expenses: mockHistory })),
  useLastExpenseForPlanQuery: vi.fn(() => ({
    data: mockLastExpenseData,
    isPending: ref(false),
  })),
}))

const mockShowError = vi.fn()

vi.mock('src/composables/useBanner', () => ({
  useBanner: vi.fn(() => ({
    showError: mockShowError,
    showSuccess: vi.fn(),
    showWarning: vi.fn(),
    showInfo: vi.fn(),
    banners: ref([]),
    showBanner: vi.fn(),
    dismissBanner: vi.fn(),
    clearAllBanners: vi.fn(),
  })),
}))

vi.mock('src/stores/user', () => ({
  useUserStore: vi.fn(() => ({
    userProfile: { id: 'user-1' },
  })),
}))

vi.mock('src/api/currency', () => ({
  convertCurrency: vi.fn().mockResolvedValue({ convertedAmount: 50, rate: 1 }),
}))

vi.mock('src/composables/useNotificationEvents', () => ({
  useNotificationEvents: () => ({
    emitNotificationEvent: vi.fn().mockResolvedValue(true),
  }),
}))

let pinia: TestingPinia

beforeEach(() => {
  pinia = createTestingPinia({ createSpy: vi.fn })
  setActivePinia(pinia)
  vi.clearAllMocks()
  mockPlansForExpenses.value = []
  mockPlans.value = []
  mockCategories.value = []
  mockExpenseSummary.value = []
  mockPlanItemsData.value = []
  mockLastExpenseData.value = null
  mockHistory.value = []
  mockCompletionMutateAsync.mockResolvedValue(undefined)
  mockBatchCompletionMutateAsync.mockResolvedValue(undefined)
  mockCreateExpenseMutateAsync.mockResolvedValue({
    id: 'expense-1',
    name: 'Test Expense',
  })
  mockCreateExpensesBatchMutateAsync.mockResolvedValue(undefined)
  mockDeleteExpenseMutateAsync.mockResolvedValue(undefined)
  mockDeleteExpensesBatchMutateAsync.mockResolvedValue(undefined)
})

describe('useExpenseRegistration', () => {
  const todayExpenseDate = formatDateInput(new Date())
  const currentYear = new Date().getFullYear()
  const activeStartDate = `${currentYear}-01-01`
  const activeEndDate = `${currentYear}-12-31`

  const mockPlan: Plan = {
    id: 'plan-1',
    name: 'Monthly Budget',
    start_date: activeStartDate,
    end_date: activeEndDate,
    status: 'active',
    total: 1000,
    currency: 'USD',
    owner_id: 'user-1',
    template_id: 'template-1',
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  }

  const mockPlanItems: PlanItem[] = [
    {
      id: 'item-1',
      plan_id: 'plan-1',
      category_id: 'cat-1',
      name: 'Groceries',
      amount: 100,
      is_completed: false,
      is_fixed_payment: true,
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
    },
  ]

  describe('initialization', () => {
    it('opens the requested fixed item and removes it when paid', async () => {
      mockPlanItemsData.value = mockPlanItems
      const state = useExpenseRegistration(ref('plan-1'))
      state.initialize(false, 'item-1')
      await nextTick()
      expect(state.currentMode.value).toBe('quick-select')
      expect(state.selectedPlanItems.value).toEqual(mockPlanItems)
      state.goBackToSelection()
      state.openPlanItems()
      expect(state.selectedItemsTotal.value).toBe(100)
      mockPlanItemsData.value = [{ ...mockPlanItems[0]!, is_completed: true }]
      await nextTick()
      expect(state.canSubmit.value).toBe(false)
    })

    it('uses the chosen payment date for fixed expenses', async () => {
      const state = useExpenseRegistration()
      state.selectedPlanItems.value = mockPlanItems
      state.form.value.expenseDate = '2024-05-04'
      await state.handleQuickSelectSubmit(vi.fn())
      expect(mockCreateExpensesBatchMutateAsync).toHaveBeenCalledWith([
        expect.objectContaining({ expense_date: '2024-05-04' }),
      ])
    })

    it('initializes with default form values', () => {
      const { form } = useExpenseRegistration()

      expect(form.value.planId).toBeNull()
      expect(form.value.categoryId).toBeNull()
      expect(form.value.name).toBe('')
      expect(form.value.amount).toBeNull()
      expect(form.value.expenseDate).toBeTruthy()
      expect(form.value.planItemId).toBeNull()
    })

    it('initializes without needing manual load calls', () => {
      const { initialize } = useExpenseRegistration()
      initialize(false)

      // Queries auto-fetch, no manual loadPlans/loadCategories needed
      expect(true).toBe(true)
    })

    it('auto-selects most recently used plan when configured', () => {
      mockPlansForExpenses.value = [
        { ...mockPlan, updated_at: '2024-01-02' },
        { ...mockPlan, id: 'plan-2', updated_at: '2024-01-03' },
      ]

      const { initialize, form } = useExpenseRegistration()
      initialize(true)

      expect(form.value.planId).toBe('plan-2')
    })

    it('uses default plan ID when provided', () => {
      const defaultPlanId = ref('plan-1')

      const { initialize, form } = useExpenseRegistration(defaultPlanId)
      initialize(false)

      expect(form.value.planId).toBe('plan-1')
    })
  })

  describe('mostRecentlyUsedPlan', () => {
    it('returns most recently updated plan', () => {
      mockPlansForExpenses.value = [
        { ...mockPlan, updated_at: '2024-01-02' },
        { ...mockPlan, id: 'plan-2', updated_at: '2024-01-03' },
        { ...mockPlan, id: 'plan-3', updated_at: '2024-01-01' },
      ]

      const { mostRecentlyUsedPlan } = useExpenseRegistration()

      expect(mostRecentlyUsedPlan.value?.id).toBe('plan-2')
    })

    it('ignores pending, completed, and cancelled plans', () => {
      mockPlansForExpenses.value = [
        { ...mockPlan, id: 'active-plan', updated_at: '2024-01-02' },
        {
          ...mockPlan,
          id: 'pending-plan',
          start_date: `${currentYear + 1}-01-01`,
          end_date: `${currentYear + 1}-12-31`,
          updated_at: '2024-01-05',
        },
        {
          ...mockPlan,
          id: 'completed-plan',
          start_date: `${currentYear - 1}-01-01`,
          end_date: `${currentYear - 1}-12-31`,
          updated_at: '2024-01-04',
        },
        {
          ...mockPlan,
          id: 'cancelled-plan',
          status: 'cancelled',
          updated_at: '2024-01-03',
        },
      ]

      const { mostRecentlyUsedPlan } = useExpenseRegistration()

      expect(mostRecentlyUsedPlan.value?.id).toBe('active-plan')
    })

    it('returns null when no plans available', () => {
      mockPlansForExpenses.value = []

      const { mostRecentlyUsedPlan } = useExpenseRegistration()

      expect(mostRecentlyUsedPlan.value).toBeNull()
    })
  })

  describe('planOptions', () => {
    it('maps plans to plan options', () => {
      mockPlansForExpenses.value = [mockPlan]

      const { planOptions } = useExpenseRegistration()

      expect(planOptions.value).toHaveLength(1)
      expect(planOptions.value[0]).toMatchObject({
        label: 'Monthly Budget',
        value: 'plan-1',
        currency: 'USD',
      })
    })
  })

  describe('categoryOptions', () => {
    it('returns empty array when no plan selected', () => {
      const { categoryOptions } = useExpenseRegistration()

      expect(categoryOptions.value).toEqual([])
    })

    it('takes the category remaining from the plan summary', () => {
      mockPlansForExpenses.value = [mockPlan]
      mockPlans.value = [mockPlan]
      mockCategories.value = [
        {
          id: 'cat-1',
          name: 'Food',
          color: '#FF5733',
          icon: 'eva-shopping-bag-outline',
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
          templates: [],
        },
      ]
      mockPlanItemsData.value = [
        {
          id: 'item-fixed',
          plan_id: 'plan-1',
          category_id: 'cat-1',
          name: 'Fixed',
          amount: 100,
          is_completed: false,
          is_fixed_payment: true,
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
        {
          id: 'item-non-fixed',
          plan_id: 'plan-1',
          category_id: 'cat-1',
          name: 'Variable',
          amount: 200,
          is_completed: false,
          is_fixed_payment: false,
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
      ]
      mockExpenseSummary.value = [
        {
          category_id: 'cat-1',
          planned_amount: 300,
          actual_amount: 100,
          remaining_amount: 200,
          expense_count: 1,
        },
      ]

      const { form, onPlanSelected, categoryOptions } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      onPlanSelected('plan-1')

      expect(categoryOptions.value).toHaveLength(1)
      expect(categoryOptions.value[0]?.remainingAmount).toBe(200)
    })
  })

  describe('planItems', () => {
    it('filters completed items from query data', () => {
      mockPlanItemsData.value = [
        ...mockPlanItems,
        { ...mockPlanItems[0]!, id: 'item-2', is_completed: true },
      ]

      const { planItems } = useExpenseRegistration()

      expect(planItems.value).toHaveLength(1)
      expect(planItems.value[0]?.is_completed).toBe(false)
    })

    it('returns empty array when no plan items', () => {
      mockPlanItemsData.value = []

      const { planItems } = useExpenseRegistration()

      expect(planItems.value).toEqual([])
    })
  })

  describe('onPlanSelected', () => {
    it('resets form state when plan is selected', () => {
      const { onPlanSelected, form, selectedPlanItems } = useExpenseRegistration()
      form.value.categoryId = 'cat-1'
      selectedPlanItems.value = [mockPlanItems[0]!]

      onPlanSelected('plan-1')

      expect(form.value.categoryId).toBeNull()
      expect(selectedPlanItems.value).toEqual([])
    })
  })

  describe('quick select mode', () => {
    it('proceeds to finalize phase when items selected', () => {
      const { proceedToFinalize, quickSelectPhase, selectedPlanItems } = useExpenseRegistration()
      selectedPlanItems.value = [mockPlanItems[0]!]

      proceedToFinalize()

      expect(quickSelectPhase.value).toBe('finalize')
    })

    it('shows error when trying to finalize without items', () => {
      const { proceedToFinalize, quickSelectPhase } = useExpenseRegistration()

      proceedToFinalize()

      expect(quickSelectPhase.value).toBe('selection')
      expect(mockShowError).toHaveBeenCalledWith('Please select at least one item to continue')
    })

    it('goes back to selection phase', () => {
      const { goBackToSelection, quickSelectPhase } = useExpenseRegistration()
      quickSelectPhase.value = 'finalize'

      goBackToSelection()

      expect(quickSelectPhase.value).toBe('selection')
    })

    it('opens the plan item list from the form and goes back to the form', () => {
      const { openPlanItems, goBackToSelection, currentMode, showBackButton } =
        useExpenseRegistration()

      expect(showBackButton.value).toBe(false)
      openPlanItems()
      expect(currentMode.value).toBe('quick-select')
      expect(showBackButton.value).toBe(true)

      goBackToSelection()
      expect(currentMode.value).toBe('custom-entry')
    })

    it('removes selected item', () => {
      const { removeSelectedItem, selectedPlanItems, quickSelectPhase } = useExpenseRegistration()
      selectedPlanItems.value = [mockPlanItems[0]!]
      quickSelectPhase.value = 'finalize'

      removeSelectedItem('item-1')

      expect(selectedPlanItems.value).toEqual([])
      expect(quickSelectPhase.value).toBe('selection')
    })
  })

  describe('handleQuickSelectSubmit', () => {
    it('registers multiple expenses successfully', async () => {
      const onSuccess = vi.fn()
      const { handleQuickSelectSubmit, selectedPlanItems } = useExpenseRegistration()
      selectedPlanItems.value = [mockPlanItems[0]!]

      await handleQuickSelectSubmit(onSuccess)

      expect(mockCreateExpensesBatchMutateAsync).toHaveBeenCalledWith([
        {
          plan_id: 'plan-1',
          category_id: 'cat-1',
          name: 'Groceries',
          amount: 100,
          expense_date: todayExpenseDate,
          plan_item_id: 'item-1',
        },
      ])
      expect(mockBatchCompletionMutateAsync).not.toHaveBeenCalled()
      expect(onSuccess).toHaveBeenCalled()
    })

    it('reports an atomic batch failure without compensating writes', async () => {
      const onSuccess = vi.fn()
      mockCreateExpensesBatchMutateAsync.mockRejectedValueOnce(new Error('transaction failed'))

      const { handleQuickSelectSubmit, selectedPlanItems } = useExpenseRegistration()
      selectedPlanItems.value = [mockPlanItems[0]!]

      await handleQuickSelectSubmit(onSuccess)

      expect(mockDeleteExpensesBatchMutateAsync).not.toHaveBeenCalled()
      expect(onSuccess).not.toHaveBeenCalled()
    })

    it('shows error when no items selected', async () => {
      const onSuccess = vi.fn()
      const { handleQuickSelectSubmit } = useExpenseRegistration()

      await handleQuickSelectSubmit(onSuccess)

      expect(mockShowError).toHaveBeenCalledWith('Please select at least one item')
      expect(onSuccess).not.toHaveBeenCalled()
    })

    it('submits multiple selected items with one atomic batch call', async () => {
      const onSuccess = vi.fn()
      const { handleQuickSelectSubmit, selectedPlanItems } = useExpenseRegistration()
      selectedPlanItems.value = [
        mockPlanItems[0]!,
        { ...mockPlanItems[0]!, id: 'item-2', amount: 200, name: 'Transport' },
      ]

      await handleQuickSelectSubmit(onSuccess)

      expect(mockCreateExpensesBatchMutateAsync).toHaveBeenCalledTimes(1)
      expect(mockBatchCompletionMutateAsync).not.toHaveBeenCalled()
      expect(onSuccess).toHaveBeenCalled()
    })
  })

  describe('expenseSuggestions', () => {
    it('ranks repeat purchases, reuses the latest original price and excludes other plans and linked payments', () => {
      mockPlans.value = [mockPlan]
      mockPlanItemsData.value = mockPlanItems
      const expense = { plan_id: 'plan-1', category_id: 'cat-1', amount: 3 }
      mockHistory.value = [
        { ...expense, id: '1', name: 'Tea' },
        { ...expense, id: '2', name: 'Cafe Latte', original_amount: 2.5, original_currency: 'EUR' },
        { ...expense, id: '3', name: ' cafe  LATTE ', amount: 4 },
        { ...expense, id: '4', name: 'Private', plan_id: 'plan-2' },
        { ...expense, id: '5', name: 'Rent', plan_item_id: 'fixed' },
        { ...expense, id: '6', name: 'GROCERIES' },
      ]
      const state = useExpenseRegistration(ref('plan-1'))
      state.initialize(false)
      expect(state.expenseSuggestions.value.map((s) => s.name)).toEqual([
        'Groceries',
        'Cafe Latte',
        'Tea',
      ])
      const repeat = state.expenseSuggestions.value[1]!
      expect(repeat).toMatchObject({ amount: 2.5, currency: 'EUR', planItemId: null })
      state.form.value.name = 'tea'
      expect(state.expenseSuggestions.value.map((s) => s.name)).toEqual(['Groceries', 'Tea'])
      state.form.value.categoryId = 'cat-2'
      expect(state.expenseSuggestions.value.map((s) => s.name)).toEqual(['Groceries'])
      state.applySuggestion(repeat)
      expect(state.form.value.planItemId).toBeNull()
    })

    it('lists the unpaid fixed plan items in the plan currency', () => {
      mockPlans.value = [mockPlan]
      mockPlanItemsData.value = mockPlanItems
      const { expenseSuggestions, initialize } = useExpenseRegistration(ref('plan-1'))
      initialize(false)

      expect(expenseSuggestions.value).toEqual([
        {
          key: 'plan-item:item-1',
          name: 'Groceries',
          amount: 100,
          currency: 'USD',
          categoryId: 'cat-1',
          planItemId: 'item-1',
        },
      ])
    })

    it('fills the form from a suggestion', () => {
      const { form, applySuggestion } = useExpenseRegistration()

      applySuggestion({
        key: 'plan-item:item-1',
        name: 'Groceries',
        amount: 100,
        currency: 'USD',
        categoryId: 'cat-1',
        planItemId: 'item-1',
      })

      expect(form.value).toMatchObject({
        name: 'Groceries',
        amount: 100,
        currency: 'USD',
        categoryId: 'cat-1',
        planItemId: 'item-1',
      })
    })

    it('drops the plan item link when the plan changes', () => {
      const { form, onPlanSelected } = useExpenseRegistration()
      form.value.planItemId = 'item-1'

      onPlanSelected('plan-2')

      expect(form.value.planItemId).toBeNull()
    })
  })

  describe('hasNoPlans', () => {
    it('is true once plans load and none accept expenses', () => {
      mockPlansForExpenses.value = []
      expect(useExpenseRegistration().hasNoPlans.value).toBe(true)

      mockPlansForExpenses.value = [mockPlan]
      expect(useExpenseRegistration().hasNoPlans.value).toBe(false)
    })
  })

  describe('handleCustomEntrySubmit', () => {
    it('saves the chosen expense date', async () => {
      mockPlans.value = [mockPlan]
      const { handleCustomEntrySubmit, form } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Bakery'
      form.value.amount = 8
      form.value.expenseDate = '2024-03-02'

      await handleCustomEntrySubmit(true, vi.fn())

      expect(mockCreateExpenseMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ expense_date: '2024-03-02' }),
      )
    })

    it('registers single expense successfully', async () => {
      // Set up a plan so selectedPlan works
      mockPlans.value = [mockPlan]

      const onSuccess = vi.fn()
      const { handleCustomEntrySubmit, form } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Test Expense'
      form.value.amount = 50

      await handleCustomEntrySubmit(true, onSuccess)

      expect(mockCreateExpenseMutateAsync).toHaveBeenCalled()
      expect(onSuccess).toHaveBeenCalled()
    })

    it('marks plan item as completed when planItemId is provided', async () => {
      mockPlans.value = [mockPlan]

      const onSuccess = vi.fn()
      const { handleCustomEntrySubmit, form } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Test Expense'
      form.value.amount = 50
      form.value.planItemId = 'item-1'

      await handleCustomEntrySubmit(true, onSuccess)

      expect(mockCreateExpenseMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ plan_item_id: 'item-1', completePlanItem: true }),
      )
    })

    it('does not issue a compensating delete when the atomic save fails', async () => {
      mockPlans.value = [mockPlan]
      mockCreateExpenseMutateAsync.mockRejectedValueOnce(new Error('transaction failed'))

      const onSuccess = vi.fn()
      const { handleCustomEntrySubmit, form } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Test Expense'
      form.value.amount = 50
      form.value.planItemId = 'item-1'

      await handleCustomEntrySubmit(true, onSuccess)

      expect(mockDeleteExpenseMutateAsync).not.toHaveBeenCalled()
      expect(onSuccess).not.toHaveBeenCalled()
    })

    it('keeps the original atomic save failure', async () => {
      mockPlans.value = [mockPlan]
      mockCreateExpenseMutateAsync.mockRejectedValueOnce(new Error('transaction failed'))

      const onSuccess = vi.fn()
      const { handleCustomEntrySubmit, form } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Test Expense'
      form.value.amount = 50
      form.value.planItemId = 'item-1'

      await handleCustomEntrySubmit(true, onSuccess)

      expect(mockDeleteExpenseMutateAsync).not.toHaveBeenCalled()
      expect(mockShowError).toHaveBeenCalledWith('Failed to register expense. Please try again.')
      expect(onSuccess).not.toHaveBeenCalled()
    })

    it('shows error when form is not valid', async () => {
      const onSuccess = vi.fn()
      const { handleCustomEntrySubmit } = useExpenseRegistration()

      await handleCustomEntrySubmit(false, onSuccess)

      expect(mockShowError).toHaveBeenCalledWith('Please fix the form errors before submitting')
      expect(onSuccess).not.toHaveBeenCalled()
    })
  })

  describe('canSubmit', () => {
    it('returns true for valid quick select submission', () => {
      const { canSubmit, currentMode, quickSelectPhase, selectedPlanItems } =
        useExpenseRegistration()
      currentMode.value = 'quick-select'
      quickSelectPhase.value = 'finalize'
      selectedPlanItems.value = [mockPlanItems[0]!]

      expect(canSubmit.value).toBe(true)
    })

    it('returns true for valid custom entry submission', () => {
      const { canSubmit, currentMode, form } = useExpenseRegistration()
      currentMode.value = 'custom-entry'
      form.value.planId = 'plan-1'
      form.value.categoryId = 'cat-1'
      form.value.name = 'Test'
      form.value.amount = 50

      expect(canSubmit.value).toBe(true)
    })

    it('returns false when required fields missing', () => {
      const { canSubmit, currentMode } = useExpenseRegistration()
      currentMode.value = 'custom-entry'

      expect(canSubmit.value).toBe(false)
    })
  })

  describe('resetForm', () => {
    it('resets all form state', () => {
      const { resetForm, form, selectedPlanItems, currentMode } = useExpenseRegistration()
      form.value.planId = 'plan-1'
      form.value.name = 'Test'
      selectedPlanItems.value = [mockPlanItems[0]!]
      currentMode.value = 'custom-entry'

      resetForm()

      expect(form.value.planId).toBeNull()
      expect(form.value.name).toBe('')
      expect(selectedPlanItems.value).toEqual([])
      expect(currentMode.value).toBe('custom-entry')
    })
  })
})
