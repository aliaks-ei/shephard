<template>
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
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import type { QPopupProxy } from 'quasar'
import { formatDateInput, formatDateRelative } from 'src/utils/date'
const props = defineProps<{ expenseDate: string; disable?: boolean }>()
const emit = defineEmits<{ 'update:expenseDate': [value: string] }>()
const datePopupRef = ref<QPopupProxy | null>(null)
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
</script>

<style scoped lang="scss">
.expense-chip--date {
  background: hsl(var(--card));
  color: hsl(var(--ink));
  border-radius: var(--radius-full);
  border: 1px solid hsl(var(--border));
  min-height: 42px;
  font-size: 13px;
}
</style>
