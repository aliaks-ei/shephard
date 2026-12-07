export type KeypadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | ','
  | 'backspace'

const MAX_INTEGER_DIGITS = 6

/** Applies one keypad press to the typed amount text, e.g. "4," + "5" -> "4,5". */
export function applyKeypadKey(text: string, key: KeypadKey): string {
  if (key === 'backspace') return text.slice(0, -1)

  const [integerPart = '', fraction] = text.split(',')

  if (key === ',') {
    if (fraction !== undefined) return text
    return `${integerPart || '0'},`
  }

  if (fraction !== undefined) {
    return fraction.length >= 2 ? text : text + key
  }

  if (integerPart === '0') return key
  if (integerPart.length >= MAX_INTEGER_DIGITS) return text
  return text + key
}

/** Turns a stored amount back into keypad text: 4.5 -> "4,5". */
export function amountToKeypadText(amount: number | null): string {
  if (amount === null) return ''
  return String(Math.round(amount * 100) / 100).replace('.', ',')
}

export function keyFromKeyboardEvent(event: KeyboardEvent): KeypadKey | null {
  if (/^[0-9]$/.test(event.key)) return event.key as KeypadKey
  if (event.key === ',' || event.key === '.') return ','
  if (event.key === 'Backspace') return 'backspace'
  return null
}
