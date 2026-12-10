import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import PlanSelectorField from './PlanSelectorField.vue'
import type { PlanOption } from 'src/types'

installQuasarPlugin()

describe('PlanSelectorField', () => {
  const mockPlanOptions: PlanOption[] = [
    {
      label: 'Weekly Grocery',
      value: 'plan-1',
      status: 'active',
      startDate: '2024-01-01',
      endDate: '2024-01-07',
      currency: 'USD',
    },
    {
      label: 'Monthly Budget',
      value: 'plan-2',
      status: 'completed',
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      currency: 'EUR',
    },
  ]

  const defaultProps = {
    modelValue: null,
    planOptions: mockPlanOptions,
  }

  it('emits update:modelValue and plan-selected when a plan is selected', async () => {
    const wrapper = mount(PlanSelectorField, {
      props: defaultProps,
    })

    await wrapper.findComponent({ name: 'QSelect' }).vm.$emit('update:modelValue', 'plan-1')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['plan-1'])
    expect(wrapper.emitted('plan-selected')?.[0]).toEqual(['plan-1'])
  })

  it.each([true, false])(
    'shows the auto-select hint only when showAutoSelectHint is %s',
    (hint) => {
      const wrapper = mount(PlanSelectorField, {
        props: { ...defaultProps, showAutoSelectHint: hint },
      })

      expect(wrapper.text().includes('Most recently used plan selected')).toBe(hint)
    },
  )

  it('forwards value, options and state to the select', () => {
    const wrapper = mount(PlanSelectorField, {
      props: {
        ...defaultProps,
        modelValue: 'plan-1',
        readonly: true,
        loading: true,
        displayValue: 'Custom Display',
      },
    })

    const select = wrapper.findComponent({ name: 'QSelect' })
    expect(select.props()).toMatchObject({
      modelValue: 'plan-1',
      options: mockPlanOptions,
      readonly: true,
      loading: true,
      displayValue: 'Custom Display',
    })
  })

  it('should require plan selection via rules', () => {
    const wrapper = mount(PlanSelectorField, {
      props: defaultProps,
    })

    const rules = wrapper.findComponent({ name: 'QSelect' }).props('rules') as ((
      val: string | null,
    ) => boolean | string)[]

    expect(rules[0]?.(null)).toBe('Plan is required')
    expect(rules[0]?.('plan-1')).toBe(true)
  })
})
