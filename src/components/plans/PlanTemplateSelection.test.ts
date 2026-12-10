import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanTemplateSelection from './PlanTemplateSelection.vue'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
}))

type PlanTemplateSelectionProps = ComponentProps<typeof PlanTemplateSelection>

const mockTemplate = {
  id: 'template-1',
  name: 'Monthly Budget',
  duration: 'monthly',
  total: 1000,
  currency: 'USD',
  permission_level: 'edit',
  template_items: [],
  owner_id: 'user-1',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

const renderPlanTemplateSelection = (props: PlanTemplateSelectionProps) => {
  return mount(PlanTemplateSelection, {
    props,
    global: {
      stubs: {
        SectionHeader: { template: '<div />' },
        TemplateCard: { template: '<div class="template-card" />' },
        'q-card': { template: '<div><slot /></div>' },
        'q-select': {
          template:
            '<select @change="$emit(\'update:modelValue\', $event.target.value)"><slot /></select>',
          props: ['modelValue', 'options', 'loading', 'error'],
          emits: ['update:modelValue'],
        },
        'q-item': { template: '<div><slot /></div>' },
        'q-item-section': { template: '<div><slot /></div>' },
        'q-badge': { template: '<span><slot /></span>' },
        'q-icon': { template: '<i />' },
      },
    },
  })
}

describe('PlanTemplateSelection', () => {
  it('shows the template card only when a template is selected', () => {
    const empty = renderPlanTemplateSelection({
      modelValue: null,
      templateOptions: [],
      selectedTemplate: null,
    })
    expect(empty.find('.template-card').exists()).toBe(false)

    const selected = renderPlanTemplateSelection({
      modelValue: 'template-1',
      templateOptions: [],
      selectedTemplate: mockTemplate,
    })
    expect(selected.find('.template-card').exists()).toBe(true)
  })
})
