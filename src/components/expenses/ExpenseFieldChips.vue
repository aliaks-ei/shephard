<template>
  <!-- Secondary fields with defaults, in order: category, plan, currency, date -->
  <div class="expense-chips row no-wrap">
    <q-select
      for="expense-category-input"
      :model-value="categoryId"
      :options="categoryOptions"
      option-label="label"
      option-value="value"
      borderless
      dense
      emit-value
      map-options
      options-dense
      hide-dropdown-icon
      hide-bottom-space
      aria-label="Category"
      class="expense-chip expense-chip--category"
      :class="{ 'expense-chip--needs': categoryStatus === 'needs-choice' }"
      :disable="categoryDisable"
      :readonly="categoryReadonly"
      @update:model-value="emit('update:categoryId', $event)"
    >
      <template #selected>
        <span
          v-if="categoryStatus === 'loading'"
          class="row no-wrap items-center text-muted"
        >
          <q-spinner
            size="14px"
            class="q-mr-xs"
          />
          Finding category…
        </span>
        <span
          v-else-if="selectedCategory"
          class="row no-wrap items-center"
        >
          <CategoryIcon
            :color="selectedCategory.color"
            :icon="selectedCategory.icon"
            size="xs"
            class="q-mr-xs"
          />
          {{ selectedCategory.label }}
        </span>
        <span v-else-if="categoryStatus === 'needs-choice'">Choose category</span>
        <span
          v-else
          class="text-muted"
          >Category</span
        >
      </template>
      <template #option="scope">
        <q-item
          v-bind="scope.itemProps"
          class="q-py-xs q-px-md"
        >
          <q-item-section avatar>
            <CategoryIcon
              :color="scope.opt.color"
              :icon="scope.opt.icon"
              size="sm"
            />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ scope.opt.label }}</q-item-label>
            <q-item-label
              v-if="planCurrency"
              caption
              class="text-amount"
              :class="{ 'text-over': isCategoryOver(scope.opt) }"
            >
              {{ categoryBalanceLabel(scope.opt) }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </template>
      <template #no-option>
        <q-item class="q-py-xs q-px-md">
          <q-item-section class="text-muted">{{ categoryEmptyLabel }}</q-item-section>
        </q-item>
      </template>
    </q-select>

    <q-select
      for="expense-plan-input"
      :model-value="planId"
      :options="planOptions"
      option-label="label"
      option-value="value"
      borderless
      dense
      emit-value
      map-options
      options-dense
      hide-dropdown-icon
      hide-bottom-space
      aria-label="Plan"
      class="expense-chip expense-chip--plan"
      :readonly="planReadonly"
      :disable="disable"
      @update:model-value="emit('update:planId', $event)"
    >
      <template #selected>
        <span class="row no-wrap items-center">
          <q-icon
            name="eva-calendar-outline"
            size="16px"
            class="q-mr-xs"
          />
          {{ planDisplayValue || 'Plan' }}
        </span>
      </template>
      <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section>
            <q-item-label>{{ scope.opt.label }}</q-item-label>
            <q-item-label caption>
              {{ formatDateRange(scope.opt.startDate, scope.opt.endDate) }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <q-select
      for="expense-currency-input"
      :model-value="currency"
      :options="currencyOptions"
      borderless
      dense
      emit-value
      map-options
      options-dense
      hide-dropdown-icon
      hide-bottom-space
      aria-label="Currency"
      class="expense-chip expense-chip--currency"
      :disable="disable"
      @update:model-value="emit('update:currency', $event)"
    >
      <template #selected>
        <span>{{ currency }}</span>
      </template>
    </q-select>

    <q-btn
      id="expense-date-input"
      no-caps
      unelevated
      class="expense-chip expense-chip--button expense-chip--date"
      :aria-label="`Date, ${dateLabel}`"
      :disable="disable"
    >
      {{ dateLabel }}
      <q-popup-proxy
        ref="datePopupRef"
        cover
        transition-show="scale"
        transition-hide="scale"
      >
        <q-date
          :model-value="expenseDate"
          mask="YYYY-MM-DD"
          :options="isSelectableDate"
          @update:model-value="handleDateSelected"
        />
      </q-popup-proxy>
    </q-btn>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { QPopupProxy } from 'quasar'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import type { PlanOption } from 'src/types'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { formatDateInput, formatDateRelative } from 'src/utils/date'
import { formatDateRange } from 'src/utils/plans'

type CategoryOption = {
  label: string
  value: string
  color: string
  icon: string
  plannedAmount: number
  actualAmount: number
  remainingAmount: number
}

export type CategoryStatus = 'idle' | 'loading' | 'needs-choice'

const props = defineProps<{
  categoryId: string | null
  categoryOptions: CategoryOption[]
  categoryStatus: CategoryStatus
  categoryEmptyLabel: string
  categoryDisable: boolean
  categoryReadonly: boolean
  planId: string | null
  planOptions: PlanOption[]
  planDisplayValue: string
  planReadonly: boolean
  planCurrency: CurrencyCode | null
  currency: string
  currencyOptions: { label: string; value: string }[]
  expenseDate: string
  disable: boolean
}>()

const { format } = useMoneyFormat()

const emit = defineEmits<{
  'update:categoryId': [value: string | null]
  'update:planId': [value: string | null]
  'update:currency': [value: string]
  'update:expenseDate': [value: string]
}>()

const datePopupRef = ref<QPopupProxy | null>(null)

const selectedCategory = computed(() =>
  props.categoryOptions.find((option) => option.value === props.categoryId),
)

const dateLabel = computed(() => formatDateRelative(`${props.expenseDate}T00:00:00`))

// Expenses are logged when they happen, so future days are not offered
function isSelectableDate(day: string): boolean {
  return day <= formatDateInput(new Date()).replace(/-/g, '/')
}

function handleDateSelected(value: string | null) {
  if (!value) return
  emit('update:expenseDate', value)
  datePopupRef.value?.hide()
}

// Over is spent vs planned: remainingAmount counts only unpaid fixed items
function isCategoryOver(option: CategoryOption): boolean {
  return option.actualAmount > option.plannedAmount
}

function categoryBalanceLabel(option: CategoryOption): string {
  const currencyCode = props.planCurrency ?? 'EUR'
  if (isCategoryOver(option)) {
    return `${format(option.actualAmount - option.plannedAmount, currencyCode)} over`
  }
  return `${format(Math.max(option.remainingAmount, 0), currencyCode)} left`
}
</script>

<style lang="scss" scoped>
// One row that scrolls sideways; the least important chip (date) sits last
.expense-chips {
  min-width: 0;
  max-width: 100%;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.expense-chips > * {
  flex: none;
}

// Each field reads as a tappable pill: value inside, picker on tap
.expense-chip {
  :deep(.q-field__control),
  &.expense-chip--button {
    min-height: 34px;
    height: 34px;
    padding: 0 12px;
    border: 1px solid hsl(var(--border));
    border-radius: var(--radius-full);
    background: hsl(var(--card));
    box-shadow: none;
  }

  :deep(.q-field__native) {
    min-height: 34px;
    padding: 0;
    font-size: 13px !important;
    font-weight: 500;
    color: hsl(var(--ink));
    white-space: nowrap;
  }

  :deep(.q-field__control::before),
  :deep(.q-field__control::after) {
    display: none;
  }

  &.q-field--focused :deep(.q-field__control) {
    border-color: hsl(var(--primary));
  }
}

.expense-chip--button {
  font-size: 13px;
  font-weight: 500;
  color: hsl(var(--ink));

  :deep(.q-btn__content) {
    line-height: 1;
  }
}

.expense-chip--needs :deep(.q-field__control) {
  border-color: hsl(var(--over));
  background: hsl(var(--over) / 0.08);
}

.expense-chip--needs :deep(.q-field__native) {
  color: hsl(var(--over));
}
</style>
