import { computed, ref, shallowRef } from 'vue'
import { useStorage } from '@vueuse/core'
import { isAppleMobileSafari, isRunningStandaloneApp } from 'src/utils/pwa'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const PWA_INSTALL_DISMISSED_KEY = 'pwa-install-dismissed'
const DISMISS_DURATION_MS = 30 * 24 * 60 * 60 * 1000

// The browser fires `beforeinstallprompt` once per page load, often before the Settings
// page exists. All callers share one captured prompt, and the listeners stay for the
// page's lifetime.
const deferredPrompt = shallowRef<BeforeInstallPromptEvent | null>(null)
const isInstalled = ref(false)
let areListenersAttached = false

function handleBeforeInstallPrompt(event: Event) {
  // Prevent the default mini-infobar; the app offers install itself.
  event.preventDefault()

  if (isInstalled.value) {
    return
  }

  deferredPrompt.value = event as BeforeInstallPromptEvent
}

function handleAppInstalled() {
  isInstalled.value = true
  deferredPrompt.value = null
}

function attachListeners() {
  if (areListenersAttached || typeof window === 'undefined') {
    return
  }
  areListenersAttached = true

  isInstalled.value = isRunningStandaloneApp()
  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  window.addEventListener('appinstalled', handleAppInstalled)
}

export function usePwaInstall() {
  attachListeners()

  const dismissedTimestamp = useStorage<number | null>(PWA_INSTALL_DISMISSED_KEY, null)

  const isInstallable = computed(() => deferredPrompt.value !== null && !isInstalled.value)
  const isIosInstallGuidanceAvailable = computed(() => !isInstalled.value && isAppleMobileSafari())
  // "Not now" only snoozes the automatic install toast; Settings still offers install.
  const isPromptDismissed = computed(
    () =>
      dismissedTimestamp.value !== null &&
      Date.now() - dismissedTimestamp.value < DISMISS_DURATION_MS,
  )

  async function promptInstall(): Promise<'accepted' | 'dismissed' | 'error'> {
    const prompt = deferredPrompt.value
    if (!prompt) {
      return 'error'
    }

    try {
      await prompt.prompt()
      const choiceResult = await prompt.userChoice

      // A prompt event can be used only once.
      deferredPrompt.value = null

      if (choiceResult.outcome === 'dismissed') {
        dismissedTimestamp.value = Date.now()
      }

      return choiceResult.outcome
    } catch (error) {
      console.error('Error showing install prompt:', error)
      return 'error'
    }
  }

  function dismissInstall() {
    dismissedTimestamp.value = Date.now()
  }

  return {
    isIosInstallGuidanceAvailable,
    isInstallable,
    isInstalled,
    isPromptDismissed,
    promptInstall,
    dismissInstall,
  }
}
