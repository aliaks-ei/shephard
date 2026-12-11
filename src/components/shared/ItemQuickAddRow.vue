<template>
  <div
    ref="rootRef"
    class="item-quick-add row no-wrap items-start"
    @focusout="handleFocusOut"
  >
    <q-icon
      name="eva-plus-outline"
      color="primary"
      size="20px"
      class="item-quick-add__icon"
    />

    <q-input
      ref="nameInputRef"
      v-model="name"
      class="col item-quick-add__name"
      placeholder="Add item"
      aria-label="New item name"
      enterkeyhint="next"
      inputmode="text"
      borderless
      dense
      no-error-icon
      hide-bottom-space
      :error="!!nameError"
      :error-message="nameError"
      @keydown.enter.prevent="focusAmountInput"
    />

    <q-input
      ref="amountInputRef"
      v-model="amount"
      :prefix="currencySymbol"
      class="item-quick-add__amount"
      input-class="text-amount text-weight-medium"
      placeholder="Amount"
      aria-label="New item amount"
      type="text"
      enterkeyhint="done"
      inputmode="decimal"
      borderless
      dense
      no-error-icon
      hide-bottom-space
      :error="!!amountError"
      :error-message="amountError"
      @keydown.enter.prevent="submit"
    />

    <q-btn
      unelevated
      round
      size="sm"
      color="primary"
      icon="eva-checkmark-outline"
      class="item-quick-add__submit"
      aria-label="Add item"
      :disable="isEmpty"
      @click="submit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import type { QInput } from 'quasar'
import { getCurrencySymbol, type CurrencyCode } from 'src/utils/currency'
import { parseDecimalInput } from 'src/utils/decimal'
import type { ItemDraft } from 'src/types'

const emit = defineEmits<{
  (e: 'add', draft: ItemDraft): void
}>()

const props = defineProps<{
  currency: CurrencyCode
}>()

const rootRef = ref<HTMLElement | null>(null)
const nameInputRef = ref<QInput | null>(null)
const amountInputRef = ref<QInput | null>(null)

const name = ref('')
const amount = ref<string | number | null>('')
const nameError = ref('')
const amountError = ref('')

const currencySymbol = computed(() => getCurrencySymbol(props.currency))
const trimmedName = computed(() => name.value.trim())
const parsedAmount = computed(() => parseDecimalInput(amount.value))
const isEmpty = computed(() => !trimmedName.value && parsedAmount.value === null)
const isValid = computed(() => !!trimmedName.value && (parsedAmount.value ?? 0) > 0)

watch(name, () => {
  nameError.value = ''
})

watch(amount, () => {
  amountError.value = ''
})

function focusNameInput(): void {
  nameInputRef.value?.focus()
}

function focusAmountInput(): void {
  amountInputRef.value?.focus()
}

function commit(refocus: boolean): void {
  emit('add', { name: trimmedName.value, amount: parsedAmount.value ?? 0 })
  name.value = ''
  amount.value = ''

  if (refocus) {
    void nextTick(focusNameInput)
  }
}

function submit(): void {
  if (isEmpty.value) return

  if (!trimmedName.value) {
    nameError.value = 'Item name is required'
    focusNameInput()
    return
  }

  if (parsedAmount.value === null || parsedAmount.value <= 0) {
    amountError.value = parsedAmount.value === null ? 'Enter an amount' : 'Must be above 0'
    focusAmountInput()
    return
  }

  commit(true)
}

// A complete draft is kept when focus leaves the row, so a tap on Save does not lose it
function handleFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget
  if (nextTarget instanceof Node && rootRef.value?.contains(nextTarget)) return
  if (isValid.value) commit(false)
}

defineExpose({
  focusNameInput,
})
</script>

<style scoped lang="scss">
.item-quick-add {
  min-height: 44px;
  gap: 4px;
  padding: 2px 0 2px 8px;

  // Only a focused field tints the row; a touch on the menu button moves focus too
  &:has(.q-field--focused) {
    background: hsl(var(--primary) / 0.06);
  }

  // Quasar's negative red is below 4.5:1 for small text on white
  :deep(.q-field--error .q-field__bottom) {
    color: hsl(var(--destructive-soft-fg));
  }

  // Matches the 64px item rows above it on mobile (the submit button is 42px with margins)
  @media (max-width: $breakpoint-sm-max) {
    padding-block: 11px;
  }
}

.item-quick-add__icon {
  margin-top: 10px;
}

.item-quick-add__name,
.item-quick-add__amount {
  font-size: 15px;
}

.item-quick-add__amount {
  flex: 0 0 104px;
  width: 104px;
}

.item-quick-add__submit {
  flex: none;
  margin: 6px;
}
</style>
