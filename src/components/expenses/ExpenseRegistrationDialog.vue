<template>
  <AppDialogShell
    :model-value="modelValue"
    title="Add expense"
    body-class="q-pa-none"
    :body-scrollable="false"
    persistent-desktop
    :discard-confirm="hasUnsavedInput ? 'Discard expense?' : undefined"
    :footer-separator="false"
    :primary-action-label="hasNoPlans ? undefined : submitLabel"
    :primary-action-icon="submitButtonIcon"
    :primary-action-loading="isLoading"
    :primary-action-disable="!canSubmit"
    @update:model-value="emit('update:modelValue', $event)"
    @hide="handleDialogHide"
    @primary="void handleSubmit()"
  >
    <template #mobile-header-extra>
      <q-btn
        v-if="quickSelectPhase === 'finalize'"
        label="Back"
        flat
        dense
        no-caps
        :disable="isLoading"
        @click="goBackToSelection"
      />
    </template>

    <div
      v-if="!hasNoPlans && quickSelectPhase === 'selection'"
      class="full-width q-px-md q-pb-sm"
    >
      <q-tabs
        v-tab-pill
        :model-value="currentMode"
        dense
        no-caps
        align="justify"
        active-color="primary"
        indicator-color="transparent"
        @update:model-value="switchMode"
      >
        <q-tab
          name="custom-entry"
          label="New expense"
          :disable="isLoading"
        />
        <q-tab
          name="quick-select"
          :label="fixedLabel"
          :disable="isLoading"
        />
      </q-tabs>
    </div>
    <q-form
      ref="formRef"
      data-pwa-update-blocker="form"
      class="expense-dialog__form column no-wrap flex-fill-min-h-0"
      @submit="handleSubmit"
    >
      <div
        v-if="hasNoPlans"
        class="col column items-center justify-center q-pa-lg text-center"
      >
        <div class="text-subtitle1 text-weight-medium">No plan to add to</div>
        <p class="text-muted q-mt-xs q-mb-md">Expenses belong to a plan. Create one first.</p>
        <q-btn
          to="/plans/new"
          label="Create plan"
          color="primary"
          unelevated
          no-caps
          @click="closeDialog"
        />
      </div>

      <CustomEntryPanel
        v-else-if="currentMode === 'custom-entry'"
        v-model:plan-id="form.planId"
        v-model:category-id="form.categoryId"
        v-model:name="form.name"
        v-model:amount="form.amount"
        v-model:currency="form.currency"
        v-model:expense-date="form.expenseDate"
        v-model:plan-item-id="form.planItemId"
        class="col"
        :selected-plan="selectedPlan"
        :plan-options="planOptions"
        :plan-display-value="planDisplayValue"
        :category-options="categoryOptions"
        :suggestions="expenseSuggestions"
        :name-rules="nameRules"
        :amount-rules="amountRules"
        :default-expense-currency="defaultExpenseCurrency"
        :readonly="!!defaultPlanId"
        :loading="isLoading"
        :is-loading-categories="isLoadingCategories"
        :default-category-id="defaultCategoryId ?? null"
        @plan-selected="handlePlanSelected"
        @apply-suggestion="applySuggestion"
        @open-plan-items="openPlanItems"
      />

      <div
        v-else
        class="col overflow-auto"
      >
        <div
          v-if="selectedPlan"
          class="row items-center justify-between q-px-md q-pb-sm expense-dialog__summary"
        >
          <ExpenseDateButton
            v-model:expense-date="form.expenseDate"
            :disable="isLoading"
          />
          <q-btn
            v-if="selectedPlanItems.length && quickSelectPhase === 'selection'"
            flat
            no-caps
            color="primary"
            :disable="isLoading"
            :label="reviewLabel"
            @click="proceedToFinalize"
          />
        </div>
        <QuickSelectPanel
          ref="quickSelectPanelRef"
          :phase="quickSelectPhase"
          v-model:plan-id="form.planId"
          :selected-plan="selectedPlan"
          :plan-options="planOptions"
          :plan-display-value="planDisplayValue"
          :plan-items="planItems"
          :selected-plan-items="selectedPlanItems"
          :selected-items-total="selectedItemsTotal"
          :readonly="!!defaultPlanId"
          :loading="isLoading"
          :show-auto-select-hint="false"
          :is-loading-plan-items="isLoadingPlanItems"
          :selected-category-id="defaultCategoryId ?? null"
          @plan-selected="handlePlanSelected"
          @items-selected="onItemsSelected"
          @selection-changed="onSelectionChanged"
          @remove-item="handleRemoveItem"
        />
      </div>
    </q-form>

    <template #footer>
      <q-btn
        label="Cancel"
        flat
        dense
        no-caps
        :disable="isLoading"
        @click="closeDialog"
      />
      <q-btn
        v-if="quickSelectPhase === 'finalize'"
        label="Back"
        flat
        dense
        no-caps
        :disable="isLoading"
        class="q-mr-sm"
        @click="goBackToSelection"
      />
      <q-btn
        v-if="!hasNoPlans"
        :label="submitLabel"
        color="primary"
        unelevated
        dense
        no-caps
        :loading="isLoading"
        :disable="!canSubmit"
        @click="void handleSubmit()"
      />
    </template>
  </AppDialogShell>
</template>

<script setup lang="ts">
import { computed, ref, watch, toRef } from 'vue'
import ExpenseDateButton from './ExpenseDateButton.vue'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import type { CurrencyCode } from 'src/utils/currency'
import AppDialogShell from 'src/components/shared/AppDialogShell.vue'
import QuickSelectPanel from './QuickSelectPanel.vue'
import CustomEntryPanel from './CustomEntryPanel.vue'
import { useExpenseRegistration } from 'src/composables/useExpenseRegistration'
import { Notify, type QForm } from 'quasar'

const props = defineProps<{
  modelValue: boolean
  defaultPlanId?: string | null
  defaultItemId?: string | null
  defaultCategoryId?: string | null
  autoSelectRecentPlan?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'expense-created': []
}>()

const formRef = ref<QForm>()
const quickSelectPanelRef = ref()

const defaultPlanIdRef = toRef(props, 'defaultPlanId')

const {
  form,
  isLoading,
  isLoadingCategories,
  isLoadingPlanItems,
  hasNoPlans,
  currentMode,
  quickSelectPhase,
  planItems,
  selectedPlanItems,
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
} = useExpenseRegistration(defaultPlanIdRef)

const { format } = useMoneyFormat()
const fixedLabel = computed(() =>
  planItems.value.length ? `Fixed items (${planItems.value.length})` : 'Fixed items',
)
const reviewLabel = computed(() => `Review (${selectedPlanItems.value.length})`)
const submitLabel = computed(() => {
  if (currentMode.value !== 'quick-select' || !selectedPlanItems.value.length)
    return getSubmitButtonLabel.value
  const total = format(
    selectedItemsTotal.value,
    (selectedPlan.value?.currency || 'USD') as CurrencyCode,
  )
  return `${getSubmitButtonLabel.value} · ${total}`
})
function switchMode(mode: string) {
  if (isLoading.value || mode === currentMode.value) return
  if (mode === 'quick-select') openPlanItems()
  else goBackToSelection()
}
const submitButtonIcon = computed(() => {
  if (currentMode.value === 'custom-entry') {
    return 'eva-plus-circle-outline'
  }

  return 'eva-checkmark-circle-2-outline'
})

// Ask before a swipe or tap outside throws away what the user typed
const hasUnsavedInput = computed(
  () => selectedPlanItems.value.length > 0 || !!form.value.name || !!form.value.amount,
)

function closeDialog() {
  emit('update:modelValue', false)
}

function handleDialogHide() {
  resetForm()
}

function handlePlanSelected(planId: string | null) {
  const planItemSelector = quickSelectPanelRef.value?.planItemSelectorRef
  onPlanSelected(planId, planItemSelector)
}

function handleRemoveItem(itemId: string) {
  const planItemSelector = quickSelectPanelRef.value?.planItemSelectorRef
  removeSelectedItem(itemId, planItemSelector)
}

function applyDefaultCategory() {
  if (!props.modelValue || !props.defaultCategoryId || !form.value.planId) {
    return
  }

  const categoryExists = categoryOptions.value.some((c) => c.value === props.defaultCategoryId)
  if (categoryExists) {
    form.value.categoryId = props.defaultCategoryId
  }
}

const hasDefaultCategoryOption = computed(() =>
  props.defaultCategoryId
    ? categoryOptions.value.some((category) => category.value === props.defaultCategoryId)
    : false,
)

function notifyAdded(message: string) {
  Notify.create({
    type: 'positive',
    message,
    icon: 'eva-checkmark-circle-2-outline',
    timeout: 2000,
  })
}

async function handleSubmit() {
  if (!formRef.value || isLoading.value || !canSubmit.value) return

  isLoading.value = true

  try {
    if (currentMode.value === 'quick-select') {
      const count = selectedPlanItems.value.length
      await handleQuickSelectSubmit(() => {
        emit('expense-created')
        closeDialog()
        notifyAdded(count === 1 ? 'Expense added' : 'Expenses added')
      })
    } else {
      const isValid = await formRef.value.validate()
      await handleCustomEntrySubmit(isValid, () => {
        emit('expense-created')
        closeDialog()
        notifyAdded('Expense added')
      })
    }
  } finally {
    isLoading.value = false
  }
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      if (props.defaultItemId) initialize(false, props.defaultItemId)
      else initialize(props.autoSelectRecentPlan || false)
      applyDefaultCategory()
    }
  },
  { immediate: true },
)

watch(
  [() => props.defaultCategoryId, () => form.value.planId, hasDefaultCategoryOption],
  () => {
    applyDefaultCategory()
  },
  { immediate: true },
)
</script>

<style lang="scss" scoped>
// The shell body is a wrapping flex column, so a flex line takes its widest child's width.
// A fixed width keeps the sideways chip and suggestion rows from widening the sheet.
.expense-dialog__summary {
  position: sticky;
  top: 0;
  z-index: 2;
  background: hsl(var(--background));
  gap: 4px;
}

.expense-dialog__form {
  width: 100%;
  min-width: 0;
}

// Desktop: one fixed height for the form and the plan item list, so switching does not resize
// the dialog. Each view scrolls inside it. Mobile sheets already have a fixed height.
@media (min-width: $breakpoint-md-min) {
  .expense-dialog__form {
    height: min(620px, calc(100dvh - 260px));
  }
}
</style>
