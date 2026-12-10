import { it, expect, vi, afterEach } from 'vitest'
import { nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import ExpenseRegistrationDialog from './ExpenseRegistrationDialog.vue'

installQuasarPlugin()

const mountedWrappers: ReturnType<typeof mount>[] = []
const currentModeMock = ref<'custom-entry' | 'quick-select'>('custom-entry')
const hasNoPlansMock = ref(false)

function mountExpenseRegistrationDialog(
  component: typeof ExpenseRegistrationDialog,
  options: Parameters<typeof mount<typeof ExpenseRegistrationDialog>>[1] = {},
) {
  const wrapper = mount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [createTestingPinia({ createSpy: vi.fn })],
    },
  })
  mountedWrappers.push(wrapper)
  return wrapper
}

afterEach(() => {
  for (const wrapper of mountedWrappers) {
    wrapper.unmount()
  }
  mountedWrappers.length = 0
  currentModeMock.value = 'custom-entry'
  hasNoPlansMock.value = false
})

const initializeMock = vi.fn()

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: ref([]),
    getCategoryById: vi.fn(),
    isPending: ref(false),
    categoriesMap: ref(new Map()),
    sortedCategories: ref([]),
    categoryCount: ref(0),
    data: ref(null),
  })),
}))

vi.mock('src/queries/plans', () => ({
  usePlansQuery: vi.fn(() => ({
    plans: ref([]),
    plansForExpenses: ref([]),
    activePlans: ref([]),
    ownedPlans: ref([]),
    sharedPlans: ref([]),
    isPending: ref(false),
    data: ref(null),
  })),
}))

vi.mock('src/queries/expenses', () => ({
  useExpenseSummaryQuery: vi.fn(() => ({
    expenseSummary: ref([]),
    isPending: ref(false),
    data: ref(null),
  })),
  useCreateExpenseMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
}))

vi.mock('src/stores/user', () => ({
  useUserStore: vi.fn(() => ({
    userProfile: { id: 'user-1' },
  })),
}))

vi.mock('src/composables/useExpenseRegistration', () => ({
  useExpenseRegistration: vi.fn(() => ({
    form: ref({
      planId: null,
      categoryId: null,
      name: '',
      amount: null,
      currency: null,
      expenseDate: '2024-01-15',
      planItemId: null,
    }),
    isLoading: ref(false),
    isLoadingPlanItems: ref(false),
    hasNoPlans: hasNoPlansMock,
    didAutoSelectPlan: ref(false),
    currentMode: currentModeMock,
    quickSelectPhase: ref('selection'),
    planItems: ref([]),
    selectedPlanItems: ref([]),
    planOptions: ref([]),
    selectedPlan: ref(null),
    planDisplayValue: ref(''),
    defaultExpenseCurrency: ref(null),
    categoryOptions: ref([]),
    expenseSuggestions: ref([]),
    selectedItemsTotal: ref(0),
    nameRules: ref([]),
    amountRules: ref([]),
    getSubmitButtonLabel: ref('Continue'),
    canSubmit: ref(false),
    showBackButton: ref(false),
    onPlanSelected: vi.fn(),
    onItemsSelected: vi.fn(),
    onSelectionChanged: vi.fn(),
    goBackToSelection: vi.fn(),
    openPlanItems: vi.fn(),
    applySuggestion: vi.fn(),
    proceedToFinalize: vi.fn(),
    removeSelectedItem: vi.fn(),
    resetForm: vi.fn(),
    handleQuickSelectSubmit: vi.fn(),
    handleCustomEntrySubmit: vi.fn(),
    initialize: initializeMock,
  })),
}))

const defaultProps = {
  modelValue: true,
}

it('should initialize on first mount when dialog is initially open', () => {
  mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: {
      modelValue: true,
      autoSelectRecentPlan: true,
    },
  })

  expect(initializeMock).toHaveBeenCalledWith(true)
})

it('mounts only the active expense mode panel', async () => {
  const wrapper = mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: defaultProps,
    global: {
      stubs: {
        AppDialogShell: {
          template: '<div><slot /><slot name="footer" /></div>',
        },
        CustomEntryPanel: {
          name: 'CustomEntryPanel',
          template: '<div data-testid="custom-entry-panel" />',
        },
        QuickSelectPanel: {
          name: 'QuickSelectPanel',
          template: '<div data-testid="quick-select-panel" />',
        },
      },
    },
  })

  expect(wrapper.find('[data-testid="custom-entry-panel"]').exists()).toBe(true)
  expect(wrapper.find('[data-testid="quick-select-panel"]').exists()).toBe(false)

  currentModeMock.value = 'quick-select'
  await nextTick()

  expect(wrapper.find('[data-testid="custom-entry-panel"]').exists()).toBe(false)
  expect(wrapper.find('[data-testid="quick-select-panel"]').exists()).toBe(true)
})

it('shows a create-plan prompt instead of the form when there are no plans', () => {
  hasNoPlansMock.value = true
  const wrapper = mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: defaultProps,
    global: {
      stubs: {
        AppDialogShell: { template: '<div><slot /><slot name="footer" /></div>' },
        CustomEntryPanel: { template: '<div data-testid="custom-entry-panel" />' },
      },
    },
  })

  expect(wrapper.text()).toContain('No plan to add to')
  expect(wrapper.find('[data-testid="custom-entry-panel"]').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Continue')
})

it.each([true, false])('passes modelValue %s to the dialog', (modelValue) => {
  const wrapper = mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: { modelValue },
  })

  expect(wrapper.findComponent({ name: 'QDialog' }).props('modelValue')).toBe(modelValue)
})

it('should emit update:modelValue when dialog is closed', async () => {
  const wrapper = mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: defaultProps,
  })

  const dialog = wrapper.findComponent({ name: 'QDialog' })
  await dialog.vm.$emit('update:modelValue', false)

  expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
})

it('should set persistent prop on dialog', () => {
  const wrapper = mountExpenseRegistrationDialog(ExpenseRegistrationDialog, {
    props: defaultProps,
  })

  const dialog = wrapper.findComponent({ name: 'QDialog' })
  expect(dialog.props('persistent')).toBe(true)
})
