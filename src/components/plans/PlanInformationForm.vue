<template>
  <q-card
    class="q-pa-md"
    flat
  >
    <SectionHeader
      icon="eva-info-outline"
      title="Plan information"
      icon-size="24px"
    />

    <div class="q-mb-md">
      <label
        for="plan-name-label"
        class="form-label form-label--required"
      >
        Plan Name
      </label>
      <q-input
        for="plan-name-label"
        :model-value="modelValue.name"
        placeholder="e.g., March Budget"
        dense
        outlined
        no-error-icon
        inputmode="text"
        :readonly="readonly"
        :rules="[(val) => !!val || 'Plan name is required']"
        hide-bottom-space
        @update:model-value="(val) => updateField('name', String(val ?? ''))"
      />
    </div>

    <div class="plan-dates">
      <div class="min-w-0">
        <label
          for="plan-start-date-label"
          class="form-label form-label--required"
        >
          Start date
        </label>
        <q-input
          for="plan-start-date-label"
          :model-value="modelValue.startDate"
          placeholder="YYYY-MM-DD"
          dense
          outlined
          no-error-icon
          inputmode="none"
          :readonly="readonly"
          :rules="startDateRules"
          hide-bottom-space
          @update:model-value="(val) => handleStartDateUpdate(String(val ?? ''))"
        >
          <template #append>
            <q-icon
              name="eva-calendar-outline"
              class="cursor-pointer"
            >
              <q-popup-proxy
                cover
                transition-show="scale"
                transition-hide="scale"
              >
                <q-date
                  :model-value="modelValue.startDate"
                  mask="YYYY-MM-DD"
                  @update:model-value="handleStartDateUpdate"
                >
                  <div class="row items-center justify-end">
                    <q-btn
                      v-close-popup
                      label="Cancel"
                      color="primary"
                      flat
                      dense
                      no-caps
                    />
                  </div>
                </q-date>
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>
      </div>
      <div class="min-w-0">
        <label
          for="plan-end-date-label"
          class="form-label form-label--required"
        >
          End date
        </label>
        <q-input
          for="plan-end-date-label"
          :model-value="modelValue.endDate"
          placeholder="YYYY-MM-DD"
          dense
          no-error-icon
          outlined
          readonly
          :rules="[(val: string) => !!val || 'End date is required']"
          hint="Auto-calculated from template"
          :hide-bottom-space="false"
        />
      </div>
    </div>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionHeader from 'src/components/shared/SectionHeader.vue'
import { calculateEndDate } from 'src/utils/plans'
import { formatDateInput, parseDateInput } from 'src/utils/date'

interface PlanFormData {
  name: string
  startDate: string
  endDate: string
}

const props = withDefaults(
  defineProps<{
    modelValue: PlanFormData
    templateDuration?: string
    readonly?: boolean
  }>(),
  {
    templateDuration: '',
    readonly: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: PlanFormData): void
}>()

const startDateRules = computed(() => [
  (val: string) => !!val || 'Start date is required',
  (val: string) => {
    if (!val) return true
    const parsed = parseDateInput(val)
    if (!parsed) {
      return 'Date must be in YYYY-MM-DD format'
    }
    return true
  },
])

function updateField(field: keyof PlanFormData, value: string): void {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}

function handleStartDateUpdate(newDate: string): void {
  const updatedForm = { ...props.modelValue, startDate: newDate }

  if (props.templateDuration && newDate) {
    const startDate = parseDateInput(newDate)
    if (startDate) {
      const endDate = calculateEndDate(
        startDate,
        props.templateDuration as 'weekly' | 'monthly' | 'yearly',
      )
      updatedForm.endDate = formatDateInput(endDate)
    }
  }

  emit('update:modelValue', updatedForm)
}
</script>

<style scoped lang="scss">
.plan-dates {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
  gap: 12px;
}
</style>
