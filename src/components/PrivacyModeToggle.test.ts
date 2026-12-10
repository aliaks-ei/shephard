import { mount } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createTestingPinia } from '@pinia/testing'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import PrivacyModeToggle from './PrivacyModeToggle.vue'
import { usePreferencesStore } from 'src/stores/preferences'

installQuasarPlugin()

const createWrapper = (initialPrivacyMode = false) => {
  const pinia = createTestingPinia({
    createSpy: vi.fn,
    stubActions: false,
    initialState: {
      preferences: {
        preferences: {
          theme: 'light',
          pushNotificationsEnabled: false,
          currency: 'EUR',
          isPrivacyModeEnabled: initialPrivacyMode,
        },
      },
    },
  })

  return mount(PrivacyModeToggle, {
    global: {
      plugins: [pinia],
    },
  })
}

describe('PrivacyModeToggle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    [false, 'Hide amounts'],
    [true, 'Show amounts'],
  ])('with privacy mode %s labels the button %s', (enabled, label) => {
    const wrapper = createWrapper(enabled)

    const button = wrapper.find('button')
    expect(button.attributes('aria-label')).toBe(label)
    expect(button.attributes('aria-pressed')).toBe(String(enabled))
    expect(wrapper.findComponent({ name: 'QTooltip' }).exists()).toBe(true)
  })

  it('should call togglePrivacyMode when button is clicked', async () => {
    const wrapper = createWrapper()
    const preferencesStore = usePreferencesStore()

    const toggleSpy = vi.spyOn(preferencesStore, 'togglePrivacyMode')

    await wrapper.find('button').trigger('click')

    expect(toggleSpy).toHaveBeenCalledOnce()
  })
})
