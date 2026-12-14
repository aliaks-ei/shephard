<template>
  <!-- The amount leads the form: large and centred, with the currency symbol in front -->
  <div class="expense-amount row no-wrap items-center justify-center q-mt-sm q-mb-xs">
    <span
      class="expense-amount__symbol text-amount"
      aria-hidden="true"
    >
      {{ currencySymbol }}
    </span>

    <!-- Touch: the in-app keypad types here, so no system keyboard opens -->
    <button
      v-if="keypad"
      id="expense-amount-input"
      ref="displayRef"
      type="button"
      class="expense-amount__display text-amount"
      :class="{
        'expense-amount__display--empty': !amountText,
        'expense-amount__display--active': keypadActive,
      }"
      :aria-label="`Amount, ${amountText || 'empty'}`"
      :disabled="disable"
      @click="emit('activate')"
      @keydown="handleKeydown"
    >
      {{ amountText || '0' }}
    </button>

    <template v-else>
      <label
        for="expense-amount-input"
        class="sr-only"
      >
        Amount
      </label>
      <q-input
        for="expense-amount-input"
        :model-value="displayAmount"
        placeholder="0,00"
        type="text"
        borderless
        no-error-icon
        inputmode="decimal"
        autocomplete="off"
        :autofocus="autofocus"
        :rules="amountRules"
        lazy-rules="ondemand"
        :disable="disable"
        class="expense-amount__input"
        input-class="expense-amount__native text-amount"
        :input-style="{ width: inputWidth }"
        @update:model-value="emit('update:amount', $event)"
      />
    </template>
  </div>

  <div
    v-if="shouldShowConversion"
    class="q-mb-sm text-center text-caption"
  >
    <span v-if="isConverting">
      <q-spinner
        size="12px"
        class="q-mr-xs"
      />
      Converting...
    </span>
    <span
      v-else-if="hasConversionError"
      class="text-negative"
    >
      <q-icon
        name="eva-alert-circle-outline"
        size="14px"
        class="q-mr-xs"
      />
      {{ conversionError }}
    </span>
    <span
      v-else-if="conversionResult"
      class="text-muted"
    >
      ≈ <span class="text-weight-bold text-amount">{{ convertedAmountDisplay }}</span> in plan
      currency
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { keyFromKeyboardEvent, type KeypadKey } from 'src/utils/amount-keypad'

type ConversionResult = {
  convertedAmount: number
  rate: number
}

const props = defineProps<{
  displayAmount: number | ''
  amountText?: string
  amountRules: ((val: number) => boolean | string)[]
  currencySymbol: string
  keypad?: boolean
  keypadActive?: boolean
  disable: boolean
  shouldShowConversion: boolean
  isConverting: boolean
  hasConversionError: boolean
  conversionError: string
  conversionResult: ConversionResult | null
  convertedAmountDisplay: string
  autofocus?: boolean
}>()

const emit = defineEmits<{
  'update:amount': [value: number | string | null]
  activate: []
  key: [key: KeypadKey]
}>()

const displayRef = ref<HTMLButtonElement | null>(null)

// Grow the input with its value so the symbol stays next to the number
const inputWidth = computed(() => `${Math.max(String(props.displayAmount).length, 4) + 0.5}ch`)

// Hardware keyboards still type into the keypad display
function handleKeydown(event: KeyboardEvent) {
  const key = keyFromKeyboardEvent(event)
  if (!key) return
  event.preventDefault()
  emit('key', key)
}

defineExpose({
  focus: () => displayRef.value?.focus(),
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

.expense-amount {
  gap: 4px;
  min-height: 64px;
}

.expense-amount__symbol {
  font-size: 30px;
  font-weight: 600;
  color: hsl(var(--muted-foreground));
}

.expense-amount__display {
  position: relative;
  padding: 0 2px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 46px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.03em;
  color: hsl(var(--ink));
  cursor: text;
  outline: none;

  &--empty {
    color: hsl(var(--muted-foreground) / 0.5);
  }

  // Caret while the keypad is the active input
  &--active::after {
    content: '';
    display: inline-block;
    width: 2px;
    height: 0.8em;
    margin-left: 2px;
    vertical-align: -0.05em;
    background: hsl(var(--primary));
    // Motion-token exception: a text caret blinks at the platform cadence, not on a curve
    animation: expense-amount-caret 1s steps(1) infinite;
  }

  &:focus-visible {
    border-radius: var(--radius-sm);
    box-shadow: 0 0 0 2px hsl(var(--ring));
  }
}

@media (max-height: 700px) {
  .expense-amount {
    min-height: 48px;
  }

  .expense-amount__display {
    font-size: 36px;
  }

  .expense-amount__symbol {
    font-size: 24px;
  }
}

@keyframes expense-amount-caret {
  50% {
    opacity: 0;
  }
}

// The caret blink is a cursor, not motion: show a steady caret instead.
@media (prefers-reduced-motion: reduce) {
  .expense-amount__display--active::after {
    animation: none;
  }
}

.expense-amount__input {
  flex: none;

  :deep(.q-field__control) {
    height: 64px;
    background: transparent;
    box-shadow: none;
  }
}

// iOS zooms inputs under 16px; this one is far larger
.expense-amount__input :deep(.expense-amount__native) {
  font-size: 46px !important;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.03em;
  color: hsl(var(--ink));

  &::placeholder {
    color: hsl(var(--muted-foreground) / 0.5);
  }
}
</style>
