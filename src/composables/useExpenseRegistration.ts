import { ref, computed, type Ref } from 'vue'
import { usePlansQuery, usePlanItemsQuery } from 'src/queries/plans'
import { useCategoriesQuery } from 'src/queries/categories'
import {
  useExpenseSummaryQuery,
  useCreateExpenseMutation,
  useCreateExpensesBatchMutation,
  useLastExpenseForPlanQuery,
  useRecentPlanExpensesQuery,
} from 'src/queries/expenses'
import { useUserStore } from 'src/stores/user'
import { useBanner } from 'src/composables/useBanner'
import { useInstallPromptGate } from 'src/composables/useInstallPromptGate'
import { getPlanStatus } from 'src/utils/plans'
import { convertCurrency } from 'src/api/currency'
import { parseDecimalInput } from 'src/utils/decimal'
import { formatDateInput } from 'src/utils/date'
import type { PlanItem } from 'src/api/plans'
import type { PlanOption } from 'src/types'
import type { CurrencyCode } from 'src/utils/currency'

export interface ExpenseRegistrationForm {
  planId: string | null
  categoryId: string | null
  name: string
  amount: number | null
  currency: string | null
  expenseDate: string
  planItemId: string | null
}

export type ExpenseMode = 'quick-select' | 'custom-entry'
export type QuickSelectPhase = 'selection' | 'finalize'

// One-tap fill for the form: an unpaid plan item or a recent expense
export type ExpenseSuggestion = {
  key: string
  kind: 'plan-item' | 'recent'
  name: string
  amount: number
  currency: string
  categoryId: string
  planItemId: string | null
}

const RECENT_SUGGESTION_LIMIT = 5

export function useExpenseRegistration(defaultPlanId?: Ref<string | null | undefined>) {
  const userStore = useUserStore()
  const { showError } = useBanner()
  const { markExpenseSaved } = useInstallPromptGate()
  const userId = computed(() => userStore.userProfile?.id)
  const { plans, plansForExpenses, isPending: isLoadingPlans } = usePlansQuery(userId)
  const { categories } = useCategoriesQuery()
  const createExpenseMutation = useCreateExpenseMutation()
  const createExpensesBatchMutation = useCreateExpensesBatchMutation()

  const currentMode = ref<ExpenseMode>('custom-entry')
  const activeSummaryPlanId = ref<string | null>(null)
  const expenseSummaryQuery = useExpenseSummaryQuery(activeSummaryPlanId)
  const { expenseSummary } = expenseSummaryQuery
  const planItemsQuery = usePlanItemsQuery(activeSummaryPlanId)
  const { expenses: recentExpenses } = useRecentPlanExpensesQuery(activeSummaryPlanId)
  const lastExpenseQuery = useLastExpenseForPlanQuery(activeSummaryPlanId)

  const isLoading = ref(false)
  const didAutoSelectPlan = ref(false)
  const quickSelectPhase = ref<QuickSelectPhase>('selection')

  const allPlanItems = computed(() => planItemsQuery.data.value ?? [])
  const isLoadingPlanItems = computed(() => planItemsQuery.isPending.value)
  const planItems = computed(() =>
    allPlanItems.value.filter(
      (item) => (item.is_fixed_payment ?? true) && !(item.is_completed ?? false),
    ),
  )
  const selectedPlanItems = ref<PlanItem[]>([])
  const lastExpenseCurrency = computed(() => lastExpenseQuery.data.value?.original_currency ?? null)
  const getTodayExpenseDate = () => formatDateInput(new Date())

  const form = ref<ExpenseRegistrationForm>({
    planId: null,
    categoryId: null,
    name: '',
    amount: null,
    currency: null,
    expenseDate: getTodayExpenseDate(),
    planItemId: null,
  })

  const mostRecentlyUsedPlan = computed(() => {
    const activePlansForExpenses = plansForExpenses.value.filter(
      (plan) => getPlanStatus(plan) === 'active',
    )

    if (!activePlansForExpenses.length) return null

    const sortedPlans = [...activePlansForExpenses].sort((a, b) => {
      const dateA = a.updated_at ? new Date(a.updated_at).getTime() : 0
      const dateB = b.updated_at ? new Date(b.updated_at).getTime() : 0
      return dateB - dateA
    })

    return sortedPlans[0] || null
  })

  const planOptions = computed((): PlanOption[] => {
    return plansForExpenses.value.map((plan) => ({
      label: plan.name,
      value: plan.id,
      status: getPlanStatus(plan),
      startDate: plan.start_date,
      endDate: plan.end_date,
      currency: plan.currency || 'USD',
    }))
  })

  const selectedPlan = computed(() => {
    if (!form.value.planId) return null
    return plans.value.find((p) => p.id === form.value.planId) || null
  })

  const planDisplayValue = computed(() => {
    const id = form.value.planId
    if (!id) return ''
    const plan = plans.value.find((p) => p.id === id)
    return plan?.name || ''
  })

  const defaultExpenseCurrency = computed(() => {
    if (!selectedPlan.value) return null

    if (lastExpenseCurrency.value) {
      return lastExpenseCurrency.value
    }

    return selectedPlan.value.currency || 'EUR'
  })

  const categoryOptions = computed(() => {
    if (!selectedPlan.value) return []

    const summary = expenseSummary.value

    return categories.value
      .filter((category) => summary.some((s) => s.category_id === category.id))
      .map((category) => {
        const categoryData = summary.find((s) => s.category_id === category.id)
        const plannedAmount = categoryData?.planned_amount || 0
        const actualAmount = categoryData?.actual_amount || 0

        return {
          label: category.name,
          value: category.id,
          color: category.color || 'grey',
          icon: category.icon || 'pricetags-outline',
          plannedAmount,
          actualAmount,
          remainingAmount: categoryData?.remaining_amount || 0,
        }
      })
  })

  const expenseSuggestions = computed((): ExpenseSuggestion[] => {
    const planCurrency = selectedPlan.value?.currency || 'EUR'
    const fromPlan = planItems.value.map(
      (item): ExpenseSuggestion => ({
        key: `plan-item:${item.id}`,
        kind: 'plan-item',
        name: item.name,
        amount: item.amount,
        currency: planCurrency,
        categoryId: item.category_id,
        planItemId: item.id,
      }),
    )

    // Recent one-off expenses, newest first, one per name
    const seenNames = new Set(fromPlan.map((s) => s.name.trim().toLowerCase()))
    const recent: ExpenseSuggestion[] = []
    for (const expense of recentExpenses.value) {
      const nameKey = expense.name.trim().toLowerCase()
      if (expense.plan_item_id || seenNames.has(nameKey)) continue
      seenNames.add(nameKey)
      recent.push({
        key: `recent:${expense.id}`,
        kind: 'recent',
        name: expense.name,
        amount: expense.original_amount ?? expense.amount,
        currency: expense.original_currency ?? planCurrency,
        categoryId: expense.category_id,
        planItemId: null,
      })
      if (recent.length >= RECENT_SUGGESTION_LIMIT) break
    }

    return [...fromPlan, ...recent]
  })

  const hasNoPlans = computed(() => !isLoadingPlans.value && plansForExpenses.value.length === 0)

  const selectedItemsTotal = computed(() => {
    return selectedPlanItems.value.reduce((total, item) => total + item.amount, 0)
  })

  const nameRules = computed(() => [
    (val: string) => !!val?.trim() || 'Expense name is required',
    (val: string) => val.length <= 100 || 'Name must be 100 characters or less',
  ])

  const amountRules = computed(() => [
    (val: string | number) => {
      const parsed = parseDecimalInput(val)
      return parsed !== null || 'Amount is required'
    },
    (val: string | number) => {
      const parsed = parseDecimalInput(val)
      return (parsed && parsed > 0) || 'Amount must be greater than 0'
    },
    (val: string | number) => {
      const parsed = parseDecimalInput(val)
      return (parsed && parsed <= 999999.99) || 'Amount too large'
    },
  ])

  const getSubmitButtonLabel = computed(() => {
    if (currentMode.value === 'quick-select') {
      if (quickSelectPhase.value === 'selection') {
        return 'Continue'
      }
      const count = selectedPlanItems.value.length
      return count > 0 ? `Add ${count} expense${count !== 1 ? 's' : ''}` : 'Add expenses'
    }
    return 'Add expense'
  })

  const canSubmit = computed(() => {
    if (currentMode.value === 'quick-select') {
      if (quickSelectPhase.value === 'selection') {
        return selectedPlanItems.value.length > 0
      }
      return selectedPlanItems.value.length > 0
    }
    return (
      !!form.value.planId && !!form.value.categoryId && !!form.value.name && !!form.value.amount
    )
  })

  const showBackButton = computed(() => currentMode.value === 'quick-select')

  function onPlanSelected(
    planId: string | null,
    planItemSelectorRef?: { clearSelection: () => void },
  ) {
    form.value.categoryId = null
    form.value.planItemId = null
    selectedPlanItems.value = []
    quickSelectPhase.value = 'selection'

    if (planId) {
      activeSummaryPlanId.value = planId
      form.value.currency = defaultExpenseCurrency.value
    }

    if (planItemSelectorRef?.clearSelection) {
      planItemSelectorRef.clearSelection()
    }
  }

  function onItemsSelected(items: PlanItem[]) {
    selectedPlanItems.value = items
  }

  function onSelectionChanged(items: PlanItem[]) {
    selectedPlanItems.value = items
  }

  // Back from the plan item list: finalize -> selection -> the expense form
  function goBackToSelection() {
    if (quickSelectPhase.value === 'finalize') {
      quickSelectPhase.value = 'selection'
      return
    }
    selectedPlanItems.value = []
    currentMode.value = 'custom-entry'
  }

  function openPlanItems() {
    selectedPlanItems.value = []
    quickSelectPhase.value = 'selection'
    currentMode.value = 'quick-select'
  }

  function applySuggestion(suggestion: ExpenseSuggestion) {
    form.value.name = suggestion.name
    form.value.amount = suggestion.amount
    form.value.currency = suggestion.currency
    form.value.categoryId = suggestion.categoryId
    form.value.planItemId = suggestion.planItemId
  }

  function proceedToFinalize() {
    if (selectedPlanItems.value.length === 0) {
      showError('Please select at least one item to continue')
      return
    }
    quickSelectPhase.value = 'finalize'
  }

  function removeSelectedItem(
    itemId: string,
    planItemSelectorRef?: { deselectItem: (id: string) => void },
  ) {
    selectedPlanItems.value = selectedPlanItems.value.filter((item) => item.id !== itemId)

    if (planItemSelectorRef?.deselectItem) {
      planItemSelectorRef.deselectItem(itemId)
    }

    if (selectedPlanItems.value.length === 0) {
      quickSelectPhase.value = 'selection'
    }
  }

  function resetForm() {
    form.value = {
      planId: null,
      categoryId: null,
      name: '',
      amount: null,
      currency: null,
      expenseDate: getTodayExpenseDate(),
      planItemId: null,
    }
    didAutoSelectPlan.value = false
    selectedPlanItems.value = []
    activeSummaryPlanId.value = null
    currentMode.value = 'custom-entry'
    quickSelectPhase.value = 'selection'
  }

  async function handleQuickSelectSubmit(onSuccess: () => void) {
    if (selectedPlanItems.value.length === 0) {
      showError('Please select at least one item')
      return
    }

    try {
      const expenseDate = getTodayExpenseDate()
      form.value.expenseDate = expenseDate

      const expensesForCreate = selectedPlanItems.value.map((item) => ({
        plan_id: item.plan_id,
        category_id: item.category_id,
        name: item.name,
        amount: item.amount,
        expense_date: expenseDate,
        plan_item_id: item.id,
      }))

      await createExpensesBatchMutation.mutateAsync(expensesForCreate)
      markExpenseSaved()

      onSuccess()
    } catch {
      showError('Failed to register expenses. Please try again.')
    }
  }

  async function handleCustomEntrySubmit(isFormValid: boolean, onSuccess: () => void) {
    if (!isFormValid) {
      showError('Please fix the form errors before submitting')
      return
    }

    if (!form.value.planId || !form.value.categoryId || !form.value.amount) {
      showError('Please fill in all required fields')
      return
    }

    try {
      const expenseCurrency = (form.value.currency || selectedPlan.value?.currency) as CurrencyCode
      const planCurrency = selectedPlan.value?.currency as CurrencyCode
      const originalAmount = form.value.amount
      const expenseDate = form.value.expenseDate || getTodayExpenseDate()

      let finalAmount = originalAmount
      let originalCurrencyToStore: string | null = null
      let originalAmountToStore: number | null = null

      if (expenseCurrency !== planCurrency) {
        const conversionResult = await convertCurrency(
          expenseCurrency,
          planCurrency,
          originalAmount,
        )
        finalAmount = conversionResult.convertedAmount
        originalCurrencyToStore = expenseCurrency
        originalAmountToStore = originalAmount
      }

      await createExpenseMutation.mutateAsync({
        plan_id: form.value.planId,
        category_id: form.value.categoryId,
        name: form.value.name.trim(),
        amount: finalAmount,
        currency: planCurrency,
        original_amount: originalAmountToStore,
        original_currency: originalCurrencyToStore,
        expense_date: expenseDate,
        plan_item_id: form.value.planItemId || null,
        completePlanItem: !!form.value.planItemId,
      })
      markExpenseSaved()

      onSuccess()
    } catch {
      showError('Failed to register expense. Please try again.')
    }
  }

  function initialize(autoSelectRecentPlan: boolean) {
    resetForm()

    if (defaultPlanId?.value) {
      form.value.planId = defaultPlanId.value
      activeSummaryPlanId.value = defaultPlanId.value
      form.value.currency = defaultExpenseCurrency.value
    } else if (autoSelectRecentPlan && mostRecentlyUsedPlan.value) {
      form.value.planId = mostRecentlyUsedPlan.value.id
      didAutoSelectPlan.value = true
      activeSummaryPlanId.value = mostRecentlyUsedPlan.value.id
      form.value.currency = defaultExpenseCurrency.value
    }
  }

  return {
    form,
    isLoading,
    isLoadingCategories: computed(() => expenseSummaryQuery.isPending.value),
    isLoadingPlanItems,
    hasNoPlans,
    didAutoSelectPlan,
    currentMode,
    quickSelectPhase,
    planItems,
    allPlanItems,
    selectedPlanItems,
    mostRecentlyUsedPlan,
    planOptions,
    selectedPlan,
    planDisplayValue,
    defaultExpenseCurrency,
    categoryOptions,
    expenseSuggestions,
    selectedItemsTotal,
    nameRules,
    amountRules,
    getSubmitButtonLabel,
    canSubmit,
    showBackButton,
    onPlanSelected,
    onItemsSelected,
    onSelectionChanged,
    goBackToSelection,
    openPlanItems,
    applySuggestion,
    proceedToFinalize,
    removeSelectedItem,
    resetForm,
    handleQuickSelectSubmit,
    handleCustomEntrySubmit,
    initialize,
  }
}
