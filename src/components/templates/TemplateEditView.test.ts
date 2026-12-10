import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import TemplateEditView from './TemplateEditView.vue'
import { createMockCategories } from 'test/fixtures'
import type { TemplateItemUI } from 'src/types'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

type TemplateEditViewProps = ComponentProps<typeof TemplateEditView>

const mockCategoryGroups = [
  {
    categoryId: 'cat-1',
    categoryName: 'Food',
    categoryColor: '#FF0000',
    categoryIcon: 'eva-pricetags-outline',
    subtotal: 8,
    items: [
      { id: 'item-1', name: 'Milk', categoryId: 'cat-1', amount: 5, color: '#FF0000' },
      { id: 'item-2', name: 'Bread', categoryId: 'cat-1', amount: 3, color: '#FF0000' },
    ] as TemplateItemUI[],
  },
]

const mockSetCategoryRef = vi.fn()

const renderComponent = (props: TemplateEditViewProps) => {
  return mount(TemplateEditView, {
    props,
    global: {
      stubs: {
        TemplateBasicInfoSection: true,
        CategoryItemsManager: true,
        TemplateCategory: true,
      },
    },
  })
}

describe('TemplateEditView', () => {
  const baseProps: TemplateEditViewProps = {
    form: { name: 'Test', duration: 'weekly', currency: 'EUR' },
    categoryGroups: mockCategoryGroups,
    categories: createMockCategories(),
    totalAmount: 100,
    currency: 'USD',
    allExpanded: false,
    hasDuplicates: false,
    nameError: false,
    nameErrorMessage: '',
    lastAddedCategoryId: null,
    setCategoryRef: mockSetCategoryRef,
  }

  it('should emit submit event when form is submitted', async () => {
    const wrapper = renderComponent(baseProps)

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('wires the basic info section to the form and name error', async () => {
    const wrapper = renderComponent({
      ...baseProps,
      nameError: true,
      nameErrorMessage: 'Template name already exists',
    })
    const basicInfo = wrapper.findComponent({ name: 'TemplateBasicInfoSection' })
    expect(basicInfo.props('nameError')).toBe(true)
    expect(basicInfo.props('nameErrorMessage')).toBe('Template name already exists')

    await basicInfo.vm.$emit('update:modelValue', { name: 'Updated', duration: 'monthly' })
    await basicInfo.vm.$emit('clear-name-error')

    expect(wrapper.emitted('update:form')?.[0]).toEqual([{ name: 'Updated', duration: 'monthly' }])
    expect(wrapper.emitted('clear-name-error')).toBeTruthy()
  })

  it('wires the category manager to duplicates and expansion', async () => {
    const wrapper = renderComponent({ ...baseProps, hasDuplicates: true })
    const manager = wrapper.findComponent({ name: 'CategoryItemsManager' })
    expect(manager.props('hasDuplicates')).toBe(true)

    await manager.vm.$emit('toggle-expand')

    expect(wrapper.emitted('toggle-expand')).toBeTruthy()
  })

  it('offers to add the first category when there are none', async () => {
    const wrapper = renderComponent({ ...baseProps, categoryGroups: [], categories: [] })

    const addButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Add Your First Category'))
    await addButton?.trigger('click')

    expect(wrapper.emitted('open-category-dialog')).toBeTruthy()
  })
})
