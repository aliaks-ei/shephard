<template>
  <!-- Secondary fields with defaults, in order: category, plan, currency, date -->
  <div class="expense-chips row">
    <div
      v-if="showChoices"
      class="expense-choices full-width row no-wrap"
      role="group"
      aria-label="Category"
    >
      <q-btn
        v-for="option in categoryOptions"
        :key="option.value"
        no-caps
        flat
        :disable="disable"
        :aria-pressed="option.value === categoryId"
        class="col min-w-0 expense-choice"
        @click="emit('update:categoryId', option.value)"
      >
        <q-icon
          :name="option.icon"
          size="20px"
        />
        <span>{{ option.label }}</span>
      </q-btn>
    </div>
    <q-select
      v-show="!showChoices"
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
          <span class="ellipsis">{{ selectedCategory.label }}</span>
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
          <span class="ellipsis">{{ planDisplayValue || 'Plan' }}</span>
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

    <q-btn
      v-if="!expanded"
      no-caps
      unelevated
      class="expense-chip expense-chip--button"
      aria-label="Change currency or date"
      :disable="disable"
      @click="expanded = true"
      >{{ currency }} · {{ formatDateRelative(expenseDate + 'T00:00:00') }}
      <q-icon
        name="eva-chevron-down-outline"
        size="16px"
    /></q-btn>
    <q-select
      v-if="expanded"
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

    <ExpenseDateButton
      v-if="expanded"
      :expense-date="expenseDate"
      :disable="disable"
      @update:expense-date="emit('update:expenseDate', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import ExpenseDateButton from './ExpenseDateButton.vue'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import type { PlanOption } from 'src/types'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { formatDateRelative } from 'src/utils/date'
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

const showChoices = computed(
  () =>
    !!props.planId &&
    !props.categoryReadonly &&
    !props.categoryDisable &&
    props.categoryOptions.length >= 2 &&
    props.categoryOptions.length <= 3 &&
    props.categoryStatus === 'idle' &&
    props.categoryOptions.every((option) => option.label.length <= 20),
)
const expanded = ref(false)
const selectedCategory = computed(() =>
  props.categoryOptions.find((option) => option.value === props.categoryId),
)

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
// Keep secondary fields reachable when labels get longer.
.expense-chips {
  min-width: 0;
  max-width: 100%;
  gap: 6px;
  flex-wrap: wrap;
  row-gap: 8px;
  align-items: center;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.expense-choices {
  gap: 6px;
}
.expense-choice {
  border-radius: var(--radius-field);
  background: hsl(var(--card));
  color: hsl(var(--ink));
  padding: 8px 3px;
  font-size: 12px;
  line-height: 1.2;
  min-height: 60px;
  overflow-wrap: anywhere;
  :deep(.q-btn__content) {
    flex-direction: column;
    gap: 4px;
  }
  &[aria-pressed='true'] {
    color: hsl(var(--primary));
    background: hsl(var(--primary) / 0.11);
    box-shadow: inset 0 0 0 1px currentColor;
  }
}
.expense-chips > * {
  flex: none;
}

// Each field reads as a tappable pill: value inside, picker on tap
.expense-chip {
  :deep(.q-field__control),
  &.expense-chip--button {
    min-height: 42px;
    height: 42px;
    padding: 0 12px;
    border: 1px solid hsl(var(--border));
    border-radius: var(--radius-full);
    background: hsl(var(--card));
    box-shadow: none;
  }

  :deep(.q-field__native) {
    min-height: 42px;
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

.expense-chip--category,
.expense-chip--plan {
  max-width: min(100%, 260px);
  :deep(.q-field__native > span) {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.expense-chip--category :deep(.q-field__control) {
  background: hsl(var(--primary) / 0.09);
  border-color: hsl(var(--primary) / 0.32);
  font-weight: 600;
}

.expense-chip--needs :deep(.q-field__control) {
  border-color: hsl(var(--over));
  background: hsl(var(--over) / 0.08);
}

.expense-chip--needs :deep(.q-field__native) {
  color: hsl(var(--over));
}
</style>
