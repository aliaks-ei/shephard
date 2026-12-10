import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import TemplateBasicInfoSection from './TemplateBasicInfoSection.vue'

installQuasarPlugin()

type TemplateBasicInfoSectionProps = ComponentProps<typeof TemplateBasicInfoSection>

const renderComponent = (props: TemplateBasicInfoSectionProps) => {
  return mount(TemplateBasicInfoSection, {
    props,
    global: {
      stubs: {
        SectionHeader: true,
      },
    },
  })
}

describe('TemplateBasicInfoSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should show a read-only name and the duration in readonly mode', () => {
    const wrapper = renderComponent({
      modelValue: { name: 'Test Template', duration: 'weekly', currency: 'EUR' },
      readonly: true,
    })
    expect(wrapper.findComponent({ name: 'QInput' }).props('readonly')).toBe(true)
    expect(wrapper.text()).toContain('weekly')
  })

  it('should emit the new name and clear the name error when the name changes', async () => {
    const wrapper = renderComponent({
      modelValue: { name: 'Test Template', duration: 'weekly', currency: 'EUR' },
    })
    const nameInput = wrapper.findComponent({ name: 'QInput' })
    await nameInput.vm.$emit('update:modelValue', 'Updated Template')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')?.[0]?.[0] as {
      name: string
      duration: string
    }
    expect(emitted.name).toBe('Updated Template')
    expect(wrapper.emitted('clear-name-error')).toBeTruthy()
  })

  it('should emit update:modelValue when duration changes', async () => {
    const wrapper = renderComponent({
      modelValue: { name: 'Test Template', duration: 'weekly', currency: 'EUR' },
    })
    const durationSelect = wrapper.findComponent({ name: 'QSelect' })
    await durationSelect.vm.$emit('update:modelValue', 'monthly')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')?.[0]?.[0] as {
      name: string
      duration: string
    }
    expect(emitted.duration).toBe('monthly')
  })

  it('should show the name error on the name input', () => {
    const wrapper = renderComponent({
      modelValue: { name: '', duration: 'weekly', currency: 'EUR' },
      nameError: true,
      nameErrorMessage: 'Name is required',
    })
    const nameInput = wrapper.findComponent({ name: 'QInput' })
    expect(nameInput.props('error')).toBe(true)
    expect(nameInput.props('errorMessage')).toBe('Name is required')
  })

  it('should require a name of at most 100 characters', () => {
    const wrapper = renderComponent({
      modelValue: { name: '', duration: 'weekly', currency: 'EUR' },
    })
    const nameInput = wrapper.findComponent({ name: 'QInput' })
    const [rule] = nameInput.props('rules') as Array<(val: string) => boolean | string>
    expect(rule?.('')).toBe('Template name is required')
    expect(rule?.('a'.repeat(101))).toBe('Template name must be 100 characters or less')
    expect(rule?.('Groceries')).toBe(true)
  })
})
