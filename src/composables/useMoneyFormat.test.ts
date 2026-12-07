import { createTestingPinia } from '@pinia/testing'
import { describe, it, expect, vi } from 'vitest'

import { useMoneyFormat } from './useMoneyFormat'
import { usePreferencesStore } from 'src/stores/preferences'

function setup(isPrivacyModeEnabled: boolean) {
  createTestingPinia({
    createSpy: vi.fn,
    initialState: { preferences: { preferences: { isPrivacyModeEnabled } } },
  })
  return { money: useMoneyFormat(), store: usePreferencesStore() }
}

describe('useMoneyFormat', () => {
  it('formats the amount when privacy mode is off', () => {
    const { money } = setup(false)

    expect(money.isMasked.value).toBe(false)
    expect(money.format(1234.5, 'USD')).toBe('$1,234.50')
    expect(money.format(null, 'EUR')).toBe('€0,00')
  })

  it('masks the amount but keeps the currency symbol when privacy mode is on', () => {
    const { money } = setup(true)

    expect(money.isMasked.value).toBe(true)
    expect(money.format(1234.5, 'USD')).toBe('$****')
    expect(money.format(99, 'GBP')).toBe('£****')
  })

  it('follows the store when privacy mode is toggled', () => {
    const { money, store } = setup(false)
    expect(money.format(10, 'USD')).toBe('$10.00')

    store.preferences.isPrivacyModeEnabled = true
    expect(money.format(10, 'USD')).toBe('$****')

    store.preferences.isPrivacyModeEnabled = false
    expect(money.format(10, 'USD')).toBe('$10.00')
  })
})
