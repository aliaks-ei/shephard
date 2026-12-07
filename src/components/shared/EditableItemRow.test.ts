import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as Quasar from 'quasar'

import EditableItemRow from './EditableItemRow.vue'
import type { BaseItemUI } from 'src/types'
import { usePreferencesStore } from 'src/stores/preferences'

const { mockScreen } = vi.hoisted(() => ({
  mockScreen: { lt: { md: false } },
}))

vi.mock('quasar', async (importOriginal) => {
  const actual = await importOriginal<typeof Quasar>()
  return {
    ...actual,
    useQuasar: () => ({ ...actual.useQuasar(), screen: mockScreen }),
  }
})

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

const baseItem: BaseItemUI = {
  id: 'i1',
  name: 'Netflix',
  categoryId: 'c1',
  amount: 12,
  color: '#111',
  isFixedPayment: true,
}

const stubs = {
  'q-input': {
    name: 'QInput',
    props: ['modelValue', 'rules', 'prefix'],
    template:
      '<input class="q-input" :value="modelValue" @input="$emit(\'update:model-value\', $event.target.value)" />',
  },
  'q-btn': {
    props: ['icon'],
    template: '<div class="menu-btn" :aria-label="$attrs[\'aria-label\']"><slot /></div>',
  },
  'q-menu': { template: '<div class="q-menu"><slot /></div>' },
  'q-item': {
    emits: ['click'],
    template: '<button class="q-item" @click="$emit(\'click\')"><slot /></button>',
  },
  'q-slide-item': {
    name: 'QSlideItem',
    emits: ['right'],
    template:
      '<div class="q-slide-item"><button class="swipe-right" @click="$emit(\'right\', { reset: () => {} })" /><slot name="right" /><slot /></div>',
  },
}

const renderRow = (props: Partial<InstanceType<typeof EditableItemRow>['$props']> = {}) =>
  mount(EditableItemRow, {
    props: { modelValue: baseItem, currency: 'EUR', ...props },
    global: { stubs },
  })

describe('EditableItemRow', () => {
  beforeEach(() => {
    mockScreen.lt.md = false
  })

  it('emits the renamed item', async () => {
    const wrapper = renderRow()
    await wrapper.findAll('.q-input')[0]?.setValue('Spotify')

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toEqual({ ...baseItem, name: 'Spotify' })
  })

  it('emits the parsed amount and accepts a decimal comma', async () => {
    const wrapper = renderRow()
    await wrapper.findAll('.q-input')[1]?.setValue('12,5')

    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toMatchObject({ amount: 12.5 })
  })

  it('validates an empty name and a missing or zero amount', () => {
    const wrapper = renderRow()
    const [nameInput, amountInput] = wrapper.findAllComponents({ name: 'QInput' })
    const nameRules = nameInput?.props('rules') as ((val: unknown) => true | string)[]
    const amountRules = amountInput?.props('rules') as ((val: unknown) => true | string)[]

    expect(nameRules[0]?.('  ')).toBe('Item name is required')
    expect(nameRules[0]?.('Rent')).toBe(true)
    expect(amountRules.map((rule) => rule(''))).toContain('Enter an amount')
    expect(amountRules.map((rule) => rule('0'))).toContain('Must be above 0')
    expect(amountRules.every((rule) => rule('9,99') === true)).toBe(true)
  })

  it('masks the amount in privacy mode until the field is focused', async () => {
    const wrapper = renderRow()
    usePreferencesStore().preferences.isPrivacyModeEnabled = true
    await wrapper.vm.$nextTick()
    const amountInput = wrapper.findAll('.q-input')[1]

    expect((amountInput?.element as HTMLInputElement).value).toBe('****')

    await amountInput?.trigger('focus')
    expect((amountInput?.element as HTMLInputElement).value).toBe('12')

    await amountInput?.trigger('blur')
    expect((amountInput?.element as HTMLInputElement).value).toBe('****')
  })

  it('validates the real amount behind the mask', () => {
    const wrapper = renderRow({ modelValue: { ...baseItem, amount: 0 } })
    const amountRules = wrapper.findAllComponents({ name: 'QInput' })[1]?.props('rules') as ((
      val: unknown,
    ) => true | string)[]

    expect(amountRules.map((rule) => rule('****'))).toContain('Must be above 0')
  })

  it('shows the Fixed badge only for fixed payments', async () => {
    const wrapper = renderRow()
    expect(wrapper.find('.editable-item-row__fixed').exists()).toBe(true)

    await wrapper.setProps({ modelValue: { ...baseItem, isFixedPayment: false } })
    expect(wrapper.find('.editable-item-row__fixed').exists()).toBe(false)
  })

  it('toggles the fixed payment from the row menu as a checkbox item', async () => {
    const wrapper = renderRow()
    const option = wrapper.find('.editable-item-row__fixed-option')

    expect(option.attributes('role')).toBe('menuitemcheckbox')
    expect(option.attributes('aria-checked')).toBe('true')

    await option.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toMatchObject({ isFixedPayment: false })
  })

  it('deletes from the row menu', async () => {
    const wrapper = renderRow()
    await wrapper.find('.editable-item-row__delete-option').trigger('click')

    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('names the item in the menu button label', () => {
    expect(renderRow().find('.menu-btn').attributes('aria-label')).toBe('Actions for Netflix')
    expect(
      renderRow({ modelValue: { ...baseItem, name: ' ' } })
        .find('.menu-btn')
        .attributes('aria-label'),
    ).toBe('Actions for unnamed item')
  })

  it('deletes on swipe on small screens only', async () => {
    expect(renderRow().find('.q-slide-item').exists()).toBe(false)

    mockScreen.lt.md = true
    const wrapper = renderRow()
    await wrapper.find('.swipe-right').trigger('click')

    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('renders read-only text without inputs, menu or swipe', () => {
    mockScreen.lt.md = true
    const wrapper = renderRow({ readonly: true })

    expect(wrapper.find('.q-input').exists()).toBe(false)
    expect(wrapper.find('.menu-btn').exists()).toBe(false)
    expect(wrapper.find('.q-slide-item').exists()).toBe(false)
    expect(wrapper.text()).toContain('Netflix')
    expect(wrapper.text()).toContain('Fixed')
    expect(wrapper.text()).toContain('€12,00')
  })

  it('exposes focusNameInput for the category focus helpers', () => {
    const wrapper = renderRow()
    expect(typeof wrapper.vm.focusNameInput).toBe('function')
  })
})
