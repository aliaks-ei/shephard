import { computed } from 'vue'

import { usePreferencesStore } from 'src/stores/preferences'
import { formatCurrency, formatCurrencyPrivate, type CurrencyCode } from 'src/utils/currency'

/**
 * The one way to show a money amount in the UI. Reads privacy mode from the
 * preferences store, so templates and computeds that call `format` update
 * when the user toggles privacy mode.
 */
export function useMoneyFormat() {
  const preferencesStore = usePreferencesStore()

  const isMasked = computed(() => preferencesStore.isPrivacyModeEnabled)

  function format(amount: number | null | undefined, currency: CurrencyCode): string {
    return isMasked.value ? formatCurrencyPrivate(currency) : formatCurrency(amount, currency)
  }

  return { isMasked, format }
}
