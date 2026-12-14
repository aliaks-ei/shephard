<template>
  <div
    class="amount-keypad"
    role="group"
    aria-label="Amount keypad"
  >
    <button
      v-for="key in keys"
      :key="key.value"
      type="button"
      class="amount-keypad__key"
      :aria-label="key.label"
      :disabled="disable ?? false"
      @pointerdown.prevent
      @click="pressKey(key.value)"
    >
      <q-icon
        v-if="key.value === 'backspace'"
        name="eva-backspace-outline"
        size="22px"
      />
      <template v-else>{{ key.value }}</template>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { KeypadKey } from 'src/utils/amount-keypad'

defineProps<{
  disable?: boolean
}>()

const emit = defineEmits<{
  key: [key: KeypadKey]
}>()

function pressKey(key: KeypadKey) {
  emit('key', key)
  if (
    typeof navigator.vibrate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    navigator.vibrate(8)
}

const keys: { value: KeypadKey; label: string }[] = [
  ...(['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const).map((value) => ({
    value,
    label: value,
  })),
  { value: ',', label: 'Decimal comma' },
  { value: '0', label: '0' },
  { value: 'backspace', label: 'Delete' },
]
</script>

<style lang="scss" scoped>
.amount-keypad {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.amount-keypad__key {
  display: grid;
  place-items: center;
  height: clamp(44px, 6dvh, 54px);
  // A card-colored key with an edge and a low shadow, so it stands off the sheet background
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius-field);
  background: hsl(var(--card));
  box-shadow: 0 1px 0 hsl(var(--ink) / 0.08);
  color: hsl(var(--ink));
  font: inherit;
  font-size: 22px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;

  &:active {
    background: hsl(var(--primary) / 0.16);
  }

  &:focus-visible {
    outline: 2px solid hsl(var(--ring));
    outline-offset: 1px;
  }

  &:disabled {
    opacity: 0.5;
  }
}

// Short phones (iPhone SE): keep the chips above the keypad in view
@media (max-height: 700px) {
  .amount-keypad {
    gap: 4px;
  }

  .amount-keypad__key {
    height: 44px;
    font-size: 20px;
  }
}
</style>
