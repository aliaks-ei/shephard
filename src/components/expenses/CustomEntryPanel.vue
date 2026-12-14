<template>
  <div class="custom-entry column no-wrap">
    <div class="custom-entry__scroll col min-h-0 overflow-auto">
      <div class="custom-entry__fields q-px-md q-pb-sm">
        <ExpenseAmountCurrencyFields
          ref="amountFieldRef"
          :display-amount="displayAmount"
          :amount-text="amountText"
          :amount-rules="amountRules"
          :currency-symbol="currencySymbol"
          :keypad="useKeypad"
          :keypad-active="isKeypadActive"
          :disable="loading ?? false"
          :should-show-conversion="shouldShowConversion"
          :is-converting="isConverting"
          :has-conversion-error="hasConversionError"
          :conversion-error="conversionError ?? ''"
          :conversion-result="conversionResult"
          :converted-amount-display="convertedAmountDisplay"
          :autofocus="!useKeypad"
          @update:amount="handleUpdateAmount"
          @activate="activateKeypad"
          @key="handleKeypadKey"
        />

        <label
          class="block q-mt-sm"
          for="expense-name-input"
        >
          <span class="sr-only">What was it?</span>
          <q-input
            for="expense-name-input"
            :model-value="name"
            placeholder="What was it?"
            outlined
            no-error-icon
            inputmode="text"
            enterkeyhint="done"
            autocomplete="off"
            :rules="nameRules"
            :disable="loading ?? false"
            hide-bottom-space
            class="custom-entry__name"
            @update:model-value="handleUpdateName"
            @focus="isTypingName = true"
            @blur="isTypingName = false"
          >
            <template #append>
              <q-btn
                flat
                round
                dense
                icon="eva-camera-outline"
                aria-label="Scan receipt"
                aria-controls="receipt-photo-panel"
                :aria-expanded="String(isReceiptOpen)"
                :color="isReceiptOpen ? 'primary' : undefined"
                :disable="loading ?? false"
                class="custom-entry__scan"
                @click="toggleReceipt"
              />
            </template>
          </q-input>
        </label>

        <ExpensePhotoAnalysisSection
          ref="photoAnalysisSectionRef"
          v-model:open="isReceiptOpen"
          :plan-id="planId"
          :selected-plan-currency="selectedPlan?.currency ?? null"
          :default-category-id="defaultCategoryId ?? null"
          @analysis-applied="handlePhotoAnalysisApplied"
        />

        <ExpenseFieldChips
          class="q-mt-sm"
          :category-id="categoryId"
          :category-options="categoryOptions"
          :category-status="categoryStatus"
          :category-empty-label="categoryEmptyLabel"
          :category-disable="!selectedPlan || isLoadingCategories || (loading ?? false)"
          :category-readonly="!!defaultCategoryId"
          :plan-id="planId"
          :plan-options="planOptions"
          :plan-display-value="planDisplayValue"
          :plan-readonly="readonly ?? false"
          :plan-currency="planCurrency"
          :currency="selectedCurrency"
          :currency-options="currencyOptions"
          :expense-date="expenseDate ?? ''"
          :disable="loading ?? false"
          @update:category-id="handleUpdateCategoryId"
          @update:plan-id="handlePlanSelected"
          @update:currency="selectedCurrency = $event"
          @update:expense-date="emit('update:expenseDate', $event)"
        />

        <BudgetImpactCard
          v-if="!loading && categoryId && selectedCategoryOption"
          class="q-mt-md"
          :category-id="categoryId"
          :amount="effectiveAmount"
          :currency="(selectedPlan?.currency as CurrencyCode) ?? null"
          :category-option="selectedCategoryOption ?? null"
        />
      </div>

      <section
        v-if="planSuggestions.length"
        class="custom-entry__plan column no-wrap q-px-md q-pt-sm"
        aria-labelledby="custom-entry-plan-title"
      >
        <div class="custom-entry__plan-header row items-center no-wrap">
          <h2
            id="custom-entry-plan-title"
            class="custom-entry__plan-title"
          >
            {{ hasRecent ? 'Suggestions' : 'Planned' }}
          </h2>
          <span class="custom-entry__plan-count text-muted q-ml-sm">{{ planCountLabel }}</span>
          <q-space />
          <q-btn
            no-caps
            flat
            dense
            color="primary"
            v-if="hasFixed"
            label="Pick several"
            class="custom-entry__all-items"
            :disable="loading ?? false"
            @click="emit('open-plan-items')"
          />
        </div>

        <div class="custom-entry__plan-list">
          <button
            v-for="suggestion in visibleSuggestions"
            :key="suggestion.key"
            type="button"
            class="custom-entry__plan-item"
            :class="{
              'custom-entry__plan-item--selected': suggestion.key === selectedSuggestionKey,
            }"
            :aria-pressed="suggestion.key === selectedSuggestionKey"
            :disabled="loading ?? false"
            @click="handleSuggestionClick(suggestion)"
          >
            <span
              v-if="suggestion.key === selectedSuggestionKey"
              class="custom-entry__plan-check"
              aria-hidden="true"
            >
              <q-icon
                name="eva-checkmark-outline"
                size="20px"
              />
            </span>
            <CategoryIcon
              v-else
              :color="categoryFor(suggestion)?.color ?? 'grey'"
              :icon="categoryFor(suggestion)?.icon ?? 'eva-pricetags-outline'"
            />
            <span class="custom-entry__plan-text">
              <span class="custom-entry__plan-name ellipsis">{{ suggestion.name }}</span>
              <span class="custom-entry__plan-category text-muted ellipsis">
                {{ categoryFor(suggestion)?.label
                }}<template v-if="hasRecent">
                  · {{ suggestion.planItemId ? 'Fixed' : 'Recent' }}</template
                >
              </span>
            </span>
            <span class="custom-entry__plan-amount text-amount">
              {{ suggestionAmountLabel(suggestion) }}
            </span>
          </button>
          <p
            v-if="!visibleSuggestions.length"
            class="custom-entry__plan-empty text-muted"
          >
            No planned item matches “{{ name.trim() }}”. It will be saved as a new expense.
          </p>
        </div>
      </section>
    </div>
    <div class="custom-entry__bottom col-auto q-px-md q-pt-sm">
      <AmountKeypad
        v-if="isKeypadActive"
        class="q-pb-sm"
        :disable="loading ?? false"
        @key="handleKeypadKey"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, ref, toRef, watchEffect, defineAsyncComponent } from 'vue'
import { useQuasar } from 'quasar'
import type { PlanOption } from 'src/types'
import ExpenseAmountCurrencyFields from './ExpenseAmountCurrencyFields.vue'
import ExpenseFieldChips, { type CategoryStatus } from './ExpenseFieldChips.vue'
import AmountKeypad from './AmountKeypad.vue'
import BudgetImpactCard from './BudgetImpactCard.vue'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import type { ExpenseSuggestion } from 'src/composables/useExpenseRegistration'
import { getCurrencySymbol, isValidCurrencyCode, type CurrencyCode } from 'src/utils/currency'
import { parseDecimalInput } from 'src/utils/decimal'
import { amountToKeypadText, applyKeypadKey, type KeypadKey } from 'src/utils/amount-keypad'
import { useAICategorization } from 'src/composables/useAICategorization'
import { useCurrencyConversion } from 'src/composables/useCurrencyConversion'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'

type Plan = {
  id: string
  name: string
  currency: string | null
}

type CategoryOption = {
  label: string
  value: string
  color: string
  icon: string
  plannedAmount: number
  actualAmount: number
  remainingAmount: number
}

type Props = {
  planId: string | null
  selectedPlan: Plan | null
  planOptions: PlanOption[]
  planDisplayValue: string
  categoryId: string | null
  categoryOptions: CategoryOption[]
  name: string
  amount: number | null
  currency: string | null
  expenseDate?: string
  planItemId?: string | null
  suggestions?: ExpenseSuggestion[]
  nameRules: ((val: string) => boolean | string)[]
  amountRules: ((val: number) => boolean | string)[]
  readonly?: boolean
  loading?: boolean
  isLoadingCategories?: boolean
  defaultCategoryId?: string | null
  defaultExpenseCurrency?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  readonly: false,
  loading: false,
  defaultCategoryId: null,
  expenseDate: '',
  planItemId: null,
  suggestions: () => [],
})

const emit = defineEmits<{
  'update:planId': [value: string | null]
  'update:categoryId': [value: string | null]
  'update:name': [value: string]
  'update:amount': [value: number | null]
  'update:currency': [value: string | null]
  'update:expenseDate': [value: string]
  'update:planItemId': [value: string | null]
  'plan-selected': [value: string | null]
  'apply-suggestion': [value: ExpenseSuggestion]
  'open-plan-items': []
}>()

const $q = useQuasar()
const { format } = useMoneyFormat()

const ExpensePhotoAnalysisSection = defineAsyncComponent(
  () => import('./ExpensePhotoAnalysisSection.vue'),
)

const photoAnalysisSectionRef = ref<{ reset: () => void } | null>(null)
const amountFieldRef = ref<{ focus: () => void } | null>(null)
const isReceiptOpen = ref(false)

function toggleReceipt() {
  isReceiptOpen.value = !isReceiptOpen.value
}

// Touch sheets type the amount on an in-app keypad: iOS opens no keyboard for an input
// focused without a tap, and the keypad avoids the keyboard resizing the sheet
const useKeypad = computed(() => $q.platform.has.touch && $q.screen.lt.md)
const isTypingName = ref(false)
const isKeypadActive = computed(() => useKeypad.value && !isTypingName.value)
const amountText = ref(amountToKeypadText(props.amount))

function activateKeypad() {
  const active = document.activeElement
  if (active instanceof HTMLElement && active.id !== 'expense-amount-input') active.blur()
  isTypingName.value = false
}

function handleKeypadKey(key: KeypadKey) {
  amountText.value = applyKeypadKey(amountText.value, key)
  emit('update:amount', parseDecimalInput(amountText.value))
}

// Keep the keypad text in step when the amount comes from a suggestion or a receipt
watch(
  () => props.amount,
  (amount) => {
    if (parseDecimalInput(amountText.value) !== amount) {
      amountText.value = amountToKeypadText(amount)
    }
  },
)

const planIdRef = toRef(props, 'planId')

const aiCategorization = useAICategorization(planIdRef)
const aiSelectedCategoryId = ref<string | null>(null)
const latestExpenseName = ref(props.name)
const pendingCategorizationName = ref<string | null>(null)
const needsCategoryChoice = ref(false)

const {
  convertWithDebounce,
  conversionResult,
  isConverting,
  hasConversionError,
  conversionError,
  reset: resetConversion,
} = useCurrencyConversion()

const selectedCurrency = computed({
  get: () =>
    props.currency ||
    props.defaultExpenseCurrency ||
    (props.selectedPlan?.currency as CurrencyCode) ||
    'EUR',
  set: (value: string) => emit('update:currency', value),
})

const currencySymbol = computed(() =>
  isValidCurrencyCode(selectedCurrency.value) ? getCurrencySymbol(selectedCurrency.value) : '',
)

const currencyOptions = [
  { label: 'EUR', value: 'EUR' },
  { label: 'USD', value: 'USD' },
  { label: 'GBP', value: 'GBP' },
  { label: 'JPY', value: 'JPY' },
]

const shouldShowConversion = computed(() => {
  return Boolean(
    props.selectedPlan &&
    props.amount !== null &&
    props.amount > 0 &&
    selectedCurrency.value !== (props.selectedPlan.currency as CurrencyCode),
  )
})

const effectiveAmount = computed(() => {
  if (conversionResult.value && shouldShowConversion.value) {
    return conversionResult.value.convertedAmount
  }
  return props.amount
})

watchEffect(() => {
  if (shouldShowConversion.value && props.selectedPlan) {
    convertWithDebounce(
      selectedCurrency.value as CurrencyCode,
      props.selectedPlan.currency as CurrencyCode,
      props.amount!,
    )
  } else {
    resetConversion()
  }
})

const isAiSelected = computed(() => {
  return aiSelectedCategoryId.value === props.categoryId && !!props.categoryId
})

const isLoadingCategories = computed(() => props.isLoadingCategories ?? false)
const canCategorize = computed(
  () =>
    Boolean(props.selectedPlan) && !isLoadingCategories.value && props.categoryOptions.length > 0,
)

const categoryStatus = computed((): CategoryStatus => {
  if (props.categoryId) return 'idle'
  if (aiCategorization.isCategorizing.value) return 'loading'
  return needsCategoryChoice.value ? 'needs-choice' : 'idle'
})

const categoryEmptyLabel = computed(() => {
  if (isLoadingCategories.value) return 'Loading categories...'
  if (props.selectedPlan) return 'No categories in selected plan'
  return 'Select a plan first'
})

const selectedCategoryOption = computed(() => {
  return props.categoryOptions.find((opt) => opt.value === props.categoryId)
})

const planCurrency = computed(() =>
  props.selectedPlan?.currency ? (props.selectedPlan.currency as CurrencyCode) : null,
)

// Keep fixed and recent suggestions within the available categories.
const selectedSuggestionKey = ref<string | null>(null)

const planSuggestions = computed(() =>
  props.suggestions.filter((suggestion) => {
    if (props.defaultCategoryId && suggestion.categoryId !== props.defaultCategoryId) return false
    return props.categoryOptions.some((option) => option.value === suggestion.categoryId)
  }),
)

const visibleSuggestions = computed(() => {
  const query = props.name.trim().toLowerCase()
  return planSuggestions.value.filter(
    (suggestion) =>
      suggestion.key === selectedSuggestionKey.value ||
      !query ||
      suggestion.name.toLowerCase().includes(query),
  )
})

const hasFixed = computed(() => planSuggestions.value.some((item) => item.planItemId))
const hasRecent = computed(() => planSuggestions.value.some((item) => !item.planItemId))
const planCountLabel = computed(() =>
  props.name.trim()
    ? `${visibleSuggestions.value.length} of ${planSuggestions.value.length}`
    : hasRecent.value
      ? ''
      : `${planSuggestions.value.length} unpaid`,
)

function categoryFor(suggestion: ExpenseSuggestion) {
  return props.categoryOptions.find((option) => option.value === suggestion.categoryId)
}

function suggestionAmountLabel(suggestion: ExpenseSuggestion): string {
  const currencyCode = isValidCurrencyCode(suggestion.currency) ? suggestion.currency : 'EUR'
  return format(suggestion.amount, currencyCode)
}

function resetAiState(name: string) {
  aiCategorization.clearSuggestion()
  aiSelectedCategoryId.value = null
  pendingCategorizationName.value = null
  needsCategoryChoice.value = false
  latestExpenseName.value = name
}

function handleSuggestionClick(suggestion: ExpenseSuggestion) {
  if (suggestion.key === selectedSuggestionKey.value) {
    // Tap again to unlink; the filled values stay
    selectedSuggestionKey.value = null
    emit('update:planItemId', null)
    return
  }

  selectedSuggestionKey.value = suggestion.key
  resetAiState(suggestion.name)
  emit('apply-suggestion', suggestion)
}

function handlePhotoAnalysisApplied(result: {
  expenseName: string
  amount: number
  categoryId: string | null
}) {
  emit('update:name', result.expenseName)
  emit('update:amount', result.amount)
  if (result.categoryId) {
    emit('update:categoryId', result.categoryId)
    aiSelectedCategoryId.value = result.categoryId
  }
}

const handlePlanSelected = (planId: string | null) => {
  aiCategorization.clearSuggestion()
  aiSelectedCategoryId.value = null
  needsCategoryChoice.value = false
  selectedSuggestionKey.value = null
  pendingCategorizationName.value =
    latestExpenseName.value.trim().length >= 3 ? latestExpenseName.value : null
  photoAnalysisSectionRef.value?.reset()
  emit('update:planId', planId)
  emit('plan-selected', planId)
}

const handleUpdateCategoryId = (value: string | null) => {
  aiCategorization.clearSuggestion()
  pendingCategorizationName.value = null
  if (value !== aiSelectedCategoryId.value) {
    aiSelectedCategoryId.value = null
  }
  emit('update:categoryId', value)
}

async function runCategorization(expenseName: string): Promise<void> {
  if (
    !canCategorize.value ||
    props.defaultCategoryId ||
    expenseName !== latestExpenseName.value ||
    expenseName.trim().length < 3
  ) {
    return
  }

  pendingCategorizationName.value = null
  const result = await aiCategorization.debouncedCategorize(expenseName)

  if (expenseName !== latestExpenseName.value) {
    return
  }

  // Apply the detected category silently; the user can still change it
  const suggestion = result?.status === 'selected' ? result.suggestion : null
  if (suggestion && props.categoryOptions.some((o) => o.value === suggestion.categoryId)) {
    aiSelectedCategoryId.value = suggestion.categoryId
    emit('update:categoryId', suggestion.categoryId)
    return
  }

  // No confident match, offline, or an error: the user picks the category
  if (!props.categoryId) {
    needsCategoryChoice.value = true
  }
}

async function handleUpdateName(value: string | number | null) {
  const nameValue = String(value || '')
  latestExpenseName.value = nameValue
  needsCategoryChoice.value = false
  emit('update:name', nameValue)

  const selected = props.suggestions.find((s) => s.key === selectedSuggestionKey.value)
  if (selected && selected.name !== nameValue) {
    selectedSuggestionKey.value = null
    if (props.planItemId) emit('update:planItemId', null)
  }

  // Skip AI categorization if category is preselected
  if (props.defaultCategoryId) {
    return
  }

  aiCategorization.clearSuggestion()
  pendingCategorizationName.value = null

  if (isAiSelected.value) {
    aiSelectedCategoryId.value = null
    emit('update:categoryId', null)
  }

  if (!props.selectedPlan || nameValue.trim().length < 3) {
    return
  }

  pendingCategorizationName.value = nameValue

  if (canCategorize.value) {
    await runCategorization(nameValue)
  }
}

const displayAmount = computed(() => {
  return props.amount !== null ? props.amount : ''
})

const convertedAmountDisplay = computed(() => {
  if (!conversionResult.value || !props.selectedPlan?.currency) {
    return ''
  }

  return format(conversionResult.value.convertedAmount, props.selectedPlan.currency as CurrencyCode)
})

const handleUpdateAmount = (value: number | string | null) => {
  const numValue = parseDecimalInput(value)
  emit('update:amount', numValue)
}

watch([() => props.planId, canCategorize], ([planId, ready], [previousPlanId]) => {
  if (planId !== previousPlanId) {
    aiCategorization.clearSuggestion()
    aiSelectedCategoryId.value = null
    needsCategoryChoice.value = false
    pendingCategorizationName.value =
      latestExpenseName.value.trim().length >= 3 ? latestExpenseName.value : null
    photoAnalysisSectionRef.value?.reset()
  }

  if (ready && pendingCategorizationName.value) {
    void runCategorization(pendingCategorizationName.value)
  }
})

defineExpose({
  focusAmount: () => amountFieldRef.value?.focus(),
})
</script>

<style lang="scss" scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.custom-entry {
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 0;
}

.custom-entry__fields,
.custom-entry__bottom {
  min-width: 0;
}

.custom-entry__scroll {
  overflow-x: hidden;
  overscroll-behavior: contain;
}
.custom-entry__name :deep(.q-field__control) {
  border-radius: var(--radius-field);
  background: hsl(var(--card));
}

.custom-entry__scan {
  min-width: 44px;
  min-height: 44px;
}

.custom-entry__all-items {
  min-height: 36px;
  font-size: 13px;
}

.custom-entry__plan-header {
  flex: none;
  min-height: 36px;
  margin-bottom: 4px;
}

.custom-entry__plan-title {
  margin: 0;
  color: hsl(var(--ink));
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
}

.custom-entry__plan-count {
  font-size: 13px;
}

.custom-entry__plan-list {
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius-xl);
  background: hsl(var(--card));
}

.custom-entry__plan-item {
  @media (prefers-reduced-motion: no-preference) {
    transition:
      background-color var(--duration-fast),
      transform var(--duration-fast) var(--ease-out-quint);
    &:active:not(:disabled) {
      transform: scale(0.985);
    }
    &[aria-pressed='true'] .custom-entry__plan-check {
      animation: wallet-check var(--duration-base) var(--ease-out-quint);
    }
  }

  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 8px 14px;
  border: 0;
  border-bottom: 1px solid hsl(var(--border));
  background: transparent;
  color: hsl(var(--ink));
  font: inherit;
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;

  &:last-child {
    border-bottom: 0;
  }

  &:active {
    background: hsl(var(--primary) / 0.06);
  }

  &:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: -2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }

  &--selected {
    background: hsl(var(--primary) / 0.1);
  }
}

.custom-entry__plan-check {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 30%;
  background: hsl(var(--primary));
  color: hsl(var(--primary-foreground));
}

.custom-entry__plan-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.custom-entry__plan-name {
  font-size: 15px;
  font-weight: 500;
}

.custom-entry__plan-category {
  font-size: 12px;
}

.custom-entry__plan-amount {
  flex: none;
  font-size: 15px;
  font-weight: 500;
}

.custom-entry__plan-empty {
  margin: 0;
  padding: 16px;
  font-size: 14px;
  text-align: center;
}

// Pinned to the bottom when there is no plan list to fill the space
.custom-entry__bottom {
  margin-top: auto;
}
</style>
