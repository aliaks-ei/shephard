import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanEditTab from './PlanEditTab.vue'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

type PlanEditTabProps = ComponentProps<typeof PlanEditTab>

const renderPlanEditTab = (props: PlanEditTabProps) => {
  return mount(PlanEditTab, {
    props,
    global: {
      stubs: {
        PlanInformationForm: { template: '<div class="plan-info-form" />' },
        CategoryItemsManager: {
          template:
            '<div class="category-items-manager"><slot name="category" :category="{}" /></div>',
        },
        PlanCategory: { template: '<div class="plan-category" />' },
        'q-form': { template: '<form @submit="$emit(\'submit\')"><slot /></form>' },
        'q-card': { template: '<div><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('PlanEditTab', () => {
  it('emits submit on form submission', async () => {
    const wrapper = renderPlanEditTab({
      form: { name: 'Test', startDate: '2024-01-01', endDate: '2024-01-31' },
      templateDuration: 'monthly',
      categoryGroups: [],
      categories: [],
      totalAmount: 0,
      currency: 'USD',
      allExpanded: false,
      hasDuplicates: false,
      lastAddedCategoryId: null,
      setCategoryRef: vi.fn(),
    })

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
