import { describe, it, expect } from 'vitest'
import {
  getCurrencySymbol,
  formatCurrency,
  isValidCurrencyCode,
  getCurrencyDisplayName,
} from './currency'

describe('currency utilities', () => {
  it.each([
    ['EUR', '€', 'Euro'],
    ['USD', '$', 'US Dollar'],
    ['GBP', '£', 'British Pound'],
    ['JPY', '¥', 'Japanese Yen'],
  ] as const)('returns the symbol and display name for %s', (code, symbol, name) => {
    expect(getCurrencySymbol(code)).toBe(symbol)
    expect(getCurrencyDisplayName(code)).toBe(name)
  })

  it.each([
    [1234.56, 'EUR', '€1.234,56'],
    [1000, 'EUR', '€1.000,00'],
    [0.01, 'EUR', '€0,01'],
    [999999.99, 'EUR', '€999.999,99'],
    [-1234.56, 'EUR', '€-1.234,56'],
    [null, 'EUR', '€0,00'],
    [1234.56, 'USD', '$1,234.56'],
    [0.5, 'USD', '$0.50'],
    [1000000, 'USD', '$1,000,000.00'],
    [-100, 'USD', '$-100.00'],
    [undefined, 'USD', '$0.00'],
    [1234.56, 'GBP', '£1,234.56'],
    [1234.56, 'JPY', '¥1,234.56'],
    [0, 'JPY', '¥0.00'],
  ] as const)('formatCurrency(%s, %s) returns %s', (amount, code, expected) => {
    expect(formatCurrency(amount, code)).toBe(expected)
  })

  it.each([
    ['EUR', true],
    ['JPY', true],
    ['CAD', false],
    ['invalid', false],
    ['', false],
    ['eur', false],
  ])('isValidCurrencyCode(%j) returns %s', (code, expected) => {
    expect(isValidCurrencyCode(code)).toBe(expected)
  })
})
