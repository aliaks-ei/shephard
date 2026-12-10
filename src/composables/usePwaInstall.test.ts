import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'

const IOS_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1'

// The composable keeps module-level state, so every test loads a fresh copy.
async function mountComposable() {
  const { usePwaInstall } = await import('./usePwaInstall')
  const wrapper = mount(
    defineComponent({
      template: '<div></div>',
      setup() {
        return usePwaInstall()
      },
    }),
  )
  await nextTick()
  return wrapper
}

function createPromptEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  return Object.assign(new Event('beforeinstallprompt'), {
    preventDefault: vi.fn(),
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  })
}

async function firePrompt(event = createPromptEvent()) {
  window.dispatchEvent(event)
  await nextTick()
  return event
}

describe('usePwaInstall', () => {
  let mockMediaQueryList: { matches: boolean }

  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    localStorage.clear()

    mockMediaQueryList = { matches: false }
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => mockMediaQueryList),
    })
    Object.defineProperty(window.navigator, 'standalone', { writable: true, value: undefined })
    Object.defineProperty(window.navigator, 'platform', { writable: true, value: 'Linux x86_64' })
    Object.defineProperty(window.navigator, 'userAgent', { writable: true, value: 'Mozilla/5.0' })
    Object.defineProperty(window.navigator, 'maxTouchPoints', { writable: true, value: 0 })
  })

  describe('isInstalled', () => {
    it('is true when running in standalone mode', async () => {
      mockMediaQueryList.matches = true
      const wrapper = await mountComposable()
      expect(wrapper.vm.isInstalled).toBe(true)
    })

    it('is true for iOS standalone mode', async () => {
      Object.defineProperty(window.navigator, 'standalone', { writable: true, value: true })
      const wrapper = await mountComposable()
      expect(wrapper.vm.isInstalled).toBe(true)
    })

    it('is false in a browser tab', async () => {
      const wrapper = await mountComposable()
      expect(wrapper.vm.isInstalled).toBe(false)
    })
  })

  describe('iOS install guidance', () => {
    it('is available for mobile Safari when the app is not installed', async () => {
      Object.defineProperty(window.navigator, 'userAgent', { writable: true, value: IOS_SAFARI_UA })
      const wrapper = await mountComposable()
      expect(wrapper.vm.isIosInstallGuidanceAvailable).toBe(true)
    })

    it('stays available after the toast was dismissed, so Settings can show it', async () => {
      Object.defineProperty(window.navigator, 'userAgent', { writable: true, value: IOS_SAFARI_UA })
      localStorage.setItem('pwa-install-dismissed', String(Date.now()))

      const wrapper = await mountComposable()

      expect(wrapper.vm.isIosInstallGuidanceAvailable).toBe(true)
      expect(wrapper.vm.isPromptDismissed).toBe(true)
    })

    it('is not available inside the installed app', async () => {
      Object.defineProperty(window.navigator, 'userAgent', { writable: true, value: IOS_SAFARI_UA })
      Object.defineProperty(window.navigator, 'standalone', { writable: true, value: true })
      const wrapper = await mountComposable()
      expect(wrapper.vm.isIosInstallGuidanceAvailable).toBe(false)
    })
  })

  describe('beforeinstallprompt event', () => {
    it('stores the prompt and blocks the mini-infobar', async () => {
      const wrapper = await mountComposable()
      const event = createPromptEvent()
      const preventDefault = vi.spyOn(event, 'preventDefault')
      await firePrompt(event)

      expect(preventDefault).toHaveBeenCalled()
      expect(wrapper.vm.isInstallable).toBe(true)
    })

    it('does not offer install when already installed', async () => {
      mockMediaQueryList.matches = true
      const wrapper = await mountComposable()
      await firePrompt()

      expect(wrapper.vm.isInstallable).toBe(false)
    })

    it('stores the prompt when the toast was dismissed recently', async () => {
      localStorage.setItem('pwa-install-dismissed', String(Date.now()))
      const wrapper = await mountComposable()
      await firePrompt()

      expect(wrapper.vm.isInstallable).toBe(true)
      expect(wrapper.vm.isPromptDismissed).toBe(true)
    })

    it('treats a dismissal older than 30 days as expired', async () => {
      localStorage.setItem('pwa-install-dismissed', String(Date.now() - 31 * 24 * 60 * 60 * 1000))
      const wrapper = await mountComposable()
      expect(wrapper.vm.isPromptDismissed).toBe(false)
    })

    it('shares the prompt with a component mounted later', async () => {
      await mountComposable()
      await firePrompt()

      const { usePwaInstall } = await import('./usePwaInstall')
      const later = mount(
        defineComponent({
          template: '<div></div>',
          setup: () => usePwaInstall(),
        }),
      )

      expect(later.vm.isInstallable).toBe(true)
    })
  })

  describe('promptInstall', () => {
    it('returns accepted and clears the used prompt', async () => {
      const wrapper = await mountComposable()
      const event = await firePrompt(createPromptEvent('accepted'))

      const result = await wrapper.vm.promptInstall()

      expect(event.prompt).toHaveBeenCalled()
      expect(result).toBe('accepted')
      expect(wrapper.vm.isInstallable).toBe(false)
    })

    it('returns dismissed and snoozes the toast', async () => {
      const wrapper = await mountComposable()
      await firePrompt(createPromptEvent('dismissed'))

      const result = await wrapper.vm.promptInstall()

      expect(result).toBe('dismissed')
      expect(wrapper.vm.isPromptDismissed).toBe(true)
    })

    it('returns error when no prompt exists', async () => {
      const wrapper = await mountComposable()
      expect(await wrapper.vm.promptInstall()).toBe('error')
    })

    it('returns error when the prompt throws', async () => {
      const wrapper = await mountComposable()
      const promptError = new Error('Failed')
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const event = createPromptEvent()
      event.prompt.mockRejectedValue(promptError)
      await firePrompt(event)

      expect(await wrapper.vm.promptInstall()).toBe('error')
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error showing install prompt:', promptError)
    })
  })

  describe('dismissInstall', () => {
    it('snoozes the toast but keeps install available for Settings', async () => {
      const wrapper = await mountComposable()
      await firePrompt()

      wrapper.vm.dismissInstall()
      await nextTick()

      expect(wrapper.vm.isPromptDismissed).toBe(true)
      expect(wrapper.vm.isInstallable).toBe(true)
      expect(localStorage.getItem('pwa-install-dismissed')).toBeTruthy()
    })
  })

  describe('appinstalled event', () => {
    it('marks the app installed and clears the prompt', async () => {
      const wrapper = await mountComposable()
      await firePrompt()

      window.dispatchEvent(new Event('appinstalled'))
      await nextTick()

      expect(wrapper.vm.isInstalled).toBe(true)
      expect(wrapper.vm.isInstallable).toBe(false)
    })
  })
})
