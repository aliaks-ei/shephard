<template>
  <div
    v-if="readonly"
    class="editable-item-row editable-item-row--readonly row no-wrap items-center"
  >
    <div class="col ellipsis editable-item-row__text">{{ modelValue.name }}</div>
    <span
      v-if="modelValue.isFixedPayment"
      class="editable-item-row__fixed"
    >
      Fixed
    </span>
    <div class="editable-item-row__amount-text text-amount text-ink text-weight-medium">
      {{ formattedAmount }}
    </div>
  </div>

  <component
    :is="swipeEnabled ? QSlideItem : 'div'"
    v-else
    v-bind="swipeAttrs"
    class="editable-item-row-wrapper"
  >
    <template
      v-if="swipeEnabled"
      #right
    >
      <div class="row items-center q-gutter-sm">
        <q-icon
          name="eva-trash-2-outline"
          size="20px"
        />
        <span class="text-weight-medium">Delete</span>
      </div>
    </template>

    <div class="editable-item-row row no-wrap items-start">
      <q-input
        ref="nameInputRef"
        :model-value="modelValue.name"
        :rules="nameRules"
        class="col editable-item-row__name"
        placeholder="Item name"
        aria-label="Item name"
        inputmode="text"
        borderless
        dense
        no-error-icon
        hide-bottom-space
        @update:model-value="updateName"
      />

      <span
        v-if="modelValue.isFixedPayment"
        class="editable-item-row__fixed editable-item-row__fixed--editable"
      >
        Fixed
      </span>

      <q-input
        :model-value="displayAmount"
        :rules="amountRules"
        :prefix="currencySymbol"
        class="editable-item-row__amount"
        input-class="text-amount text-weight-medium"
        placeholder="Amount"
        aria-label="Amount"
        type="text"
        inputmode="decimal"
        borderless
        dense
        no-error-icon
        hide-bottom-space
        @update:model-value="updateAmount"
      />

      <q-btn
        flat
        round
        dense
        icon="eva-more-vertical-outline"
        class="editable-item-row__menu-btn mobile-touch-target text-muted"
        aria-haspopup="menu"
        :aria-label="menuLabel"
      >
        <q-menu
          anchor="bottom right"
          self="top right"
        >
          <q-list class="menu-list--wide">
            <q-item
              v-close-popup
              clickable
              role="menuitemcheckbox"
              :aria-checked="fixedAriaChecked"
              class="editable-item-row__fixed-option"
              @click="toggleFixedPayment"
            >
              <q-item-section
                side
                class="editable-item-row__menu-icon"
              >
                <q-icon
                  v-if="modelValue.isFixedPayment"
                  name="eva-checkmark-outline"
                  color="primary"
                  size="20px"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label>Fixed payment</q-item-label>
                <q-item-label caption>Due every period</q-item-label>
              </q-item-section>
            </q-item>

            <q-separator />

            <q-item
              v-close-popup
              clickable
              role="menuitem"
              class="editable-item-row__delete-option text-destructive-strong"
              @click="emit('remove')"
            >
              <q-item-section
                side
                class="editable-item-row__menu-icon text-destructive-strong"
              >
                <q-icon
                  name="eva-trash-2-outline"
                  size="20px"
                />
              </q-item-section>
              <q-item-section>Delete</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>
  </component>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { QSlideItem, useQuasar, type QInput } from 'quasar'
import { formatCurrency, getCurrencySymbol, type CurrencyCode } from 'src/utils/currency'
import { parseDecimalInput } from 'src/utils/decimal'
import type { BaseItemUI } from 'src/types'

const emit = defineEmits<{
  (e: 'update:modelValue', item: BaseItemUI): void
  (e: 'remove'): void
}>()

const props = withDefaults(
  defineProps<{
    modelValue: BaseItemUI
    currency: CurrencyCode
    readonly?: boolean
  }>(),
  {
    readonly: false,
  },
)

const $q = useQuasar()
const nameInputRef = ref<QInput | null>(null)

const currencySymbol = computed(() => getCurrencySymbol(props.currency))
const formattedAmount = computed(() => formatCurrency(props.modelValue.amount, props.currency))
const displayAmount = computed(() => (props.modelValue.amount ? props.modelValue.amount : ''))
const fixedAriaChecked = computed(() => String(props.modelValue.isFixedPayment))
const menuLabel = computed(() => `Actions for ${props.modelValue.name.trim() || 'unnamed item'}`)

// Swipe is a touch shortcut only: the row menu keeps delete reachable by keyboard and screen reader
const swipeEnabled = computed(() => $q.screen.lt.md)
const swipeAttrs = computed(() =>
  swipeEnabled.value ? { rightColor: 'negative', onRight: handleSwipeRemove } : {},
)

const nameRules = [(val: string | null | undefined) => !!val?.trim() || 'Item name is required']
const amountRules = [
  (val: string | number | null | undefined) => parseDecimalInput(val) !== null || 'Enter an amount',
  (val: string | number | null | undefined) =>
    (parseDecimalInput(val) ?? 0) > 0 || 'Must be above 0',
]

function emitUpdate(changes: Partial<BaseItemUI>): void {
  emit('update:modelValue', { ...props.modelValue, ...changes })
}

function updateName(name: string | number | null): void {
  if (typeof name !== 'string') return
  emitUpdate({ name })
}

function updateAmount(amount: string | number | null): void {
  emitUpdate({ amount: parseDecimalInput(amount) ?? 0 })
}

function toggleFixedPayment(): void {
  emitUpdate({ isFixedPayment: !props.modelValue.isFixedPayment })
}

function handleSwipeRemove({ reset }: { reset: () => void }): void {
  reset()
  emit('remove')
}

function focusNameInput(): void {
  nameInputRef.value?.focus()
}

defineExpose({
  focusNameInput,
})
</script>

<style scoped lang="scss">
.editable-item-row {
  min-height: 44px;
  gap: 4px;
  padding: 2px 0 2px 8px;
  border-bottom: 1px solid hsl(var(--border));
  transition: background-color var(--duration-fast) ease;

  &:focus-within {
    background: hsl(var(--primary) / 0.06);
  }

  // Quasar's negative red is below 4.5:1 for small text on white
  :deep(.q-field--error .q-field__bottom) {
    color: hsl(var(--destructive-soft-fg));
  }
}

.editable-item-row--readonly {
  min-height: 40px;
  gap: 8px;
  padding: 0 4px 0 8px;
}

.editable-item-row__name,
.editable-item-row__amount {
  font-size: 15px;
}

.editable-item-row__amount {
  flex: 0 0 104px;
  width: 104px;
}

.editable-item-row__text {
  font-size: 15px;
}

.editable-item-row__amount-text {
  min-width: 88px;
  text-align: right;
  font-size: 15px;
}

.editable-item-row__fixed {
  flex: none;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 0.1);
}

.editable-item-row__fixed--editable {
  margin-top: 12px;
}

.editable-item-row__menu-btn {
  flex: none;
}

.editable-item-row__menu-icon {
  min-width: 28px;
}

.editable-item-row-wrapper.q-slide-item {
  min-height: 0;
  padding: 0;
  background: inherit;

  :deep(.q-slide-item__content) {
    background: inherit;
  }
}
</style>
