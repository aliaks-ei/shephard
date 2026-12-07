import { describe, expect, it } from 'vitest'
import { amountToKeypadText, applyKeypadKey, type KeypadKey } from './amount-keypad'

function type(keys: KeypadKey[], start = ''): string {
  return keys.reduce(applyKeypadKey, start)
}

describe('applyKeypadKey', () => {
  it('builds a decimal amount', () => {
    expect(type(['4', ',', '5', '0'])).toBe('4,50')
  })

  it('starts with 0 when the comma comes first', () => {
    expect(type([','])).toBe('0,')
  })

  it('allows one comma and two decimals only', () => {
    expect(type(['1', ',', '2', ',', '3', '4'])).toBe('1,23')
  })

  it('replaces a leading zero', () => {
    expect(type(['0', '7'])).toBe('7')
  })

  it('caps the integer part at six digits', () => {
    expect(type(['9', '9', '9', '9', '9', '9', '9'])).toBe('999999')
  })

  it('deletes the last character', () => {
    expect(type(['backspace'], '4,5')).toBe('4,')
    expect(type(['backspace'], '')).toBe('')
  })
})

describe('amountToKeypadText', () => {
  it('formats stored amounts with a comma', () => {
    expect(amountToKeypadText(4.5)).toBe('4,5')
    expect(amountToKeypadText(950)).toBe('950')
    expect(amountToKeypadText(null)).toBe('')
  })
})
