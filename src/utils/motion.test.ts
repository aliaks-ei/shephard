import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOTION_MS } from './motion'

const srcDir = resolve(__dirname, '..')
const themeScss = readFileSync(join(srcDir, 'css/theme.scss'), 'utf8')

// A literal duration followed by a timing function, e.g. `0.2s ease` or `180ms cubic-bezier(`
const HARDCODED_TIMING = /\b\d*\.?\d+m?s\s+(ease|linear|cubic-bezier|steps)\b/
const DOCUMENTED_EXCEPTIONS = ['components/expenses/ExpenseAmountCurrencyFields.vue']

function styleFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return styleFiles(path)
    return /\.(vue|scss)$/.test(entry.name) ? [path] : []
  })
}

describe('MOTION_MS', () => {
  it.each(Object.entries(MOTION_MS))('matches the --duration-%s token', (name, ms) => {
    expect(themeScss).toContain(`--duration-${name}: ${ms}ms;`)
  })
})

describe('motion tokens', () => {
  it('leaves no hardcoded duration + easing pairs in src styles', () => {
    const offenders = styleFiles(srcDir)
      .map((path) => relative(srcDir, path))
      .filter((path) => !DOCUMENTED_EXCEPTIONS.includes(path))
      .flatMap((path) =>
        readFileSync(join(srcDir, path), 'utf8')
          .split('\n')
          .map((line, index) => ({ path, line: index + 1, text: line.trim() }))
          .filter(({ text }) => HARDCODED_TIMING.test(text)),
      )

    expect(offenders).toEqual([])
  })
})
