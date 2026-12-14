<template>
  <q-item
    :clickable="clickable"
    :dense="dense"
    class="compact-display-item q-px-sm q-py-xs"
    :class="{
      'compact-display-item--interactive': clickable,
      'compact-display-item--muted': muted,
      'text-strike': strike,
    }"
    @click="emit('click')"
  >
    <q-item-section
      v-if="$slots.leading"
      avatar
      class="min-w-auto q-pr-sm"
    >
      <slot name="leading" />
    </q-item-section>

    <q-item-section class="compact-display-item__content min-w-0 overflow-hidden">
      <q-item-label
        class="compact-display-item__name ellipsis"
        :class="nameClass"
      >
        {{ name }}
      </q-item-label>
      <q-item-label
        v-if="caption"
        caption
        class="ellipsis"
        >{{ caption }}</q-item-label
      >
    </q-item-section>

    <q-item-section
      side
      class="compact-display-item__amount-section q-pl-sm"
    >
      <q-item-label
        class="compact-display-item__amount text-right text-no-wrap text-amount"
        :class="amountClass"
      >
        {{ formattedAmount }}
      </q-item-label>
    </q-item-section>
    <q-item-section
      v-if="$slots.trailing"
      side
      class="q-pl-xs"
    >
      <slot name="trailing" />
    </q-item-section>
  </q-item>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'

const { format } = useMoneyFormat()

const emit = defineEmits<{
  (e: 'click'): void
}>()

const props = withDefaults(
  defineProps<{
    name: string
    caption?: string
    amount: number
    currency: CurrencyCode
    clickable?: boolean
    dense?: boolean
    muted?: boolean
    strike?: boolean
  }>(),
  {
    clickable: false,
    dense: false,
    muted: false,
    strike: false,
  },
)

const formattedAmount = computed(() => format(props.amount, props.currency))

const nameClass = computed(() => {
  if (props.muted) {
    return props.strike ? 'text-faint' : 'text-muted'
  }

  return props.strike ? 'text-muted' : 'text-weight-medium'
})

const amountClass = computed(() => {
  if (props.muted) {
    return props.strike ? 'text-faint' : 'text-muted'
  }

  // A completed item reads as done: amount muted like its name
  return props.strike ? 'text-muted' : ''
})
</script>

<style scoped lang="scss">
.compact-display-item__content {
  flex: 1 1 auto;
}

.compact-display-item__name {
  line-height: 1.25;
}

.compact-display-item__amount-section {
  min-width: 88px;
}

.compact-display-item__amount {
  line-height: 1.25;
}

.compact-display-item--muted {
  opacity: 0.9;
}

@media (min-width: 1024px) {
  .compact-display-item {
    min-height: 32px;
  }

  .compact-display-item__amount-section {
    min-width: 108px;
  }
}
</style>
