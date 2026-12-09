import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import AppInstallSettingsSection from './AppInstallSettingsSection.vue'

installQuasarPlugin()

const mockIsInstalled = ref(false)
const mockIsInstallable = ref(false)
const mockIsIosInstallGuidanceAvailable = ref(false)
const mockPromptInstall = vi.fn()

vi.mock('src/composables/usePwaInstall', () => ({
  usePwaInstall: () => ({
    isInstalled: mockIsInstalled,
    isInstallable: mockIsInstallable,
    isIosInstallGuidanceAvailable: mockIsIosInstallGuidanceAvailable,
    isPromptDismissed: ref(false),
    promptInstall: mockPromptInstall,
    dismissInstall: vi.fn(),
  }),
}))

describe('AppInstallSettingsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsInstalled.value = false
    mockIsInstallable.value = false
    mockIsIosInstallGuidanceAvailable.value = false
  })

  it('renders nothing when the browser cannot install the app', () => {
    const wrapper = mount(AppInstallSettingsSection)
    expect(wrapper.find('[data-testid="app-install-row"]').exists()).toBe(false)
  })

  it('shows the installed state inside the installed app, without an install button', () => {
    mockIsInstalled.value = true
    mockIsInstallable.value = true

    const wrapper = mount(AppInstallSettingsSection)

    expect(wrapper.find('[data-testid="app-install-row"]').attributes('data-state')).toBe(
      'installed',
    )
    expect(wrapper.text()).toContain('App installed')
    expect(wrapper.find('[data-testid="app-install-button"]').exists()).toBe(false)
  })

  it('opens the browser install prompt from the Install button', async () => {
    mockIsInstallable.value = true

    const wrapper = mount(AppInstallSettingsSection)
    await wrapper.find('[data-testid="app-install-button"]').trigger('click')

    expect(mockPromptInstall).toHaveBeenCalled()
  })

  it('shows Add to Home Screen steps on iOS Safari', () => {
    mockIsIosInstallGuidanceAvailable.value = true

    const wrapper = mount(AppInstallSettingsSection)

    expect(wrapper.text()).toContain('Tap Share, then Add to Home Screen.')
    expect(wrapper.find('[data-testid="app-install-button"]').exists()).toBe(false)
  })
})
