import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect } from 'vitest'

import ItemQuickAddRow from './ItemQuickAddRow.vue'

installQuasarPlugin()

const stubs = {
  'q-input': {
    name: 'QInput',
    props: ['modelValue', 'error', 'errorMessage', 'prefix'],
    template:
      '<div class="field"><input class="q-input" :value="modelValue" @input="$emit(\'update:model-value\', $event.target.value)" @keydown="$emit(\'keydown\', $event)" /><span v-if="error" class="error">{{ errorMessage }}</span></div>',
    methods: { focus() {} },
  },
  'q-btn': {
    props: ['disable'],
    template: '<button class="submit" :disabled="disable" @click="$emit(\'click\')" />',
  },
}

const renderRow = () =>
  mount(ItemQuickAddRow, {
    props: { currency: 'EUR' },
    global: { stubs },
    attachTo: document.body,
  })

const fill = async (wrapper: ReturnType<typeof renderRow>, name: string, amount: string) => {
  const [nameInput, amountInput] = wrapper.findAll('.q-input')
  await nameInput?.setValue(name)
  await amountInput?.setValue(amount)
}

describe('ItemQuickAddRow', () => {
  it('adds the typed item on Enter in the amount field and clears the row', async () => {
    const wrapper = renderRow()
    await fill(wrapper, '  Netflix ', '12,5')

    await wrapper.findAll('.q-input')[1]?.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('add')?.[0]).toEqual([{ name: 'Netflix', amount: 12.5 }])
    expect(
      wrapper.findAll('.q-input').map((input) => (input.element as HTMLInputElement).value),
    ).toEqual(['', ''])
    wrapper.unmount()
  })

  it('adds with the check button', async () => {
    const wrapper = renderRow()
    await fill(wrapper, 'Rent', '900')

    await wrapper.find('.submit').trigger('click')

    expect(wrapper.emitted('add')?.[0]).toEqual([{ name: 'Rent', amount: 900 }])
    wrapper.unmount()
  })

  it('does nothing and disables the button while the row is empty', async () => {
    const wrapper = renderRow()

    expect(wrapper.find('.submit').attributes('disabled')).toBeDefined()
    await wrapper.findAll('.q-input')[1]?.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('add')).toBeUndefined()
    expect(wrapper.find('.error').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows inline errors for a missing name or an invalid amount', async () => {
    const wrapper = renderRow()

    await fill(wrapper, '', '5')
    await wrapper.find('.submit').trigger('click')
    expect(wrapper.find('.error').text()).toBe('Item name is required')

    await fill(wrapper, 'Gym', '0')
    expect(wrapper.find('.error').exists()).toBe(false)
    await wrapper.find('.submit').trigger('click')
    expect(wrapper.find('.error').text()).toBe('Must be above 0')

    await fill(wrapper, 'Gym', '')
    await wrapper.find('.submit').trigger('click')
    expect(wrapper.find('.error').text()).toBe('Enter an amount')

    expect(wrapper.emitted('add')).toBeUndefined()
    wrapper.unmount()
  })

  it('keeps a complete draft when focus leaves the row', async () => {
    const wrapper = renderRow()
    await fill(wrapper, 'Spotify', '12')

    await wrapper.trigger('focusout', { relatedTarget: null })

    expect(wrapper.emitted('add')?.[0]).toEqual([{ name: 'Spotify', amount: 12 }])
    wrapper.unmount()
  })

  it('keeps an incomplete draft and ignores focus moves inside the row', async () => {
    const wrapper = renderRow()
    await fill(wrapper, 'Spotify', '')
    await wrapper.trigger('focusout', { relatedTarget: null })

    await fill(wrapper, 'Spotify', '12')
    const amountInput = wrapper.findAll('.q-input')[1]?.element
    await wrapper.trigger('focusout', { relatedTarget: amountInput })

    expect(wrapper.emitted('add')).toBeUndefined()
    wrapper.unmount()
  })
})
