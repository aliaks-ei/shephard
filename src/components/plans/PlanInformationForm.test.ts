import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanInformationForm from './PlanInformationForm.vue'

installQuasarPlugin()

vi.mock('src/utils/plans', () => ({
  calculateEndDate: vi.fn((startDate: Date, duration: string) => {
    const endDate = new Date(startDate)
    if (duration === 'weekly') endDate.setDate(endDate.getDate() + 7)
    else if (duration === 'monthly') endDate.setMonth(endDate.getMonth() + 1)
    else if (duration === 'yearly') endDate.setFullYear(endDate.getFullYear() + 1)
    return endDate
  }),
}))

type PlanInformationFormProps = ComponentProps<typeof PlanInformationForm>

const renderPlanInformationForm = (props: PlanInformationFormProps) => {
  return mount(PlanInformationForm, {
    props,
    global: {
      stubs: {
        SectionHeader: { template: '<div class="section-header"><slot /></div>' },
        'q-card': { template: '<div><slot /></div>' },
        'q-input': {
          template:
            '<div class="q-input"><input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /></div>',
          props: ['modelValue', 'label', 'outlined', 'readonly', 'rules'],
          emits: ['update:modelValue'],
        },
        'q-icon': { template: '<i />' },
        'q-popup-proxy': { template: '<div><slot /></div>' },
        'q-date': {
          template: '<div class="q-date" />',
          props: ['modelValue', 'mask'],
          emits: ['update:modelValue'],
        },
        'q-btn': {
          template: '<button @click="$emit(\'click\')"><slot /></button>',
          props: ['label', 'color', 'flat'],
        },
      },
    },
  })
}

describe('PlanInformationForm', () => {
  it('displays the current form values', () => {
    const wrapper = renderPlanInformationForm({
      modelValue: { name: 'Test Plan', startDate: '2024-01-01', endDate: '2024-01-31' },
    })

    const values = wrapper
      .findAll('.q-input input')
      .map((input) => (input.element as HTMLInputElement).value)
    expect(values).toEqual(['Test Plan', '2024-01-01', '2024-01-31'])
  })

  it('emits the updated form when the name changes', async () => {
    const wrapper = renderPlanInformationForm({
      modelValue: { name: '', startDate: '', endDate: '' },
    })

    await wrapper.findAll('.q-input input')[0]?.setValue('New Plan')

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual({
      name: 'New Plan',
      startDate: '',
      endDate: '',
    })
  })

  it('auto-calculates the end date from the template duration', async () => {
    const wrapper = renderPlanInformationForm({
      modelValue: { name: 'Test', startDate: '', endDate: '' },
      templateDuration: 'monthly',
    })

    await wrapper.findAll('.q-input input')[1]?.setValue('2024-01-01')

    const emitted = wrapper.emitted('update:modelValue') as unknown[][]
    const lastEmit = emitted.at(-1)?.[0] as { endDate: string }
    expect(lastEmit.endDate).toBeTruthy()
  })
})
