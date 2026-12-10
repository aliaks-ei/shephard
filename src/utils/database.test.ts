import { describe, it, expect } from 'vitest'
import { isDuplicateNameError, createDuplicateNameError } from './database'

const DUPLICATE_KEY = 'duplicate key value violates unique constraint'

const pgError = (message: string, details = '', code = '23505') => ({ message, details, code })

describe('isDuplicateNameError', () => {
  it.each([
    ['generic 23505 without a name constraint', pgError(DUPLICATE_KEY, 'Key (name)=(Test)'), false],
    ['duplicate key message with another code', pgError(DUPLICATE_KEY, '', '42000'), false],
    ['another unique constraint', pgError(`${DUPLICATE_KEY} "other_constraint"`), false],
    ['unrelated error', pgError('column does not exist', '', '42703'), false],
    ['permission error', pgError('permission denied for table', '', '42501'), false],
    ['template name constraint', pgError(`${DUPLICATE_KEY} "unique_template_name_per_user"`), true],
    ['plan name constraint', pgError(`${DUPLICATE_KEY} "unique_plan_name_per_user"`), true],
    [
      'category name constraint',
      pgError(`${DUPLICATE_KEY} "unique_expense_category_name_per_user"`),
      true,
    ],
    ['generic name_per_user constraint', pgError(`${DUPLICATE_KEY} name_per_user`), true],
    ['constraint in details', pgError('', 'unique_template_name_per_user'), true],
  ])('without a constraint name: %s -> %s', (_name, error, expected) => {
    expect(isDuplicateNameError(error)).toBe(expected)
  })

  it.each([
    [
      'name in message',
      pgError(`${DUPLICATE_KEY} "custom_constraint"`, '', '42000'),
      'custom_constraint',
      true,
    ],
    [
      'name in details',
      pgError('some error', 'custom_constraint violated', '42000'),
      'custom_constraint',
      true,
    ],
    ['generic duplicate key', pgError(DUPLICATE_KEY), 'non_matching_constraint', true],
    [
      'no match',
      pgError('some other error', 'different', '42000'),
      'non_matching_constraint',
      false,
    ],
    ['empty constraint name', pgError(DUPLICATE_KEY), '', false],
  ])('with a constraint name: %s -> %s', (_name, error, constraintName, expected) => {
    expect(isDuplicateNameError(error, constraintName)).toBe(expected)
  })
})

describe('createDuplicateNameError', () => {
  it.each(['TEMPLATE', 'PLAN', 'CATEGORY'] as const)('creates a fresh %s error', (entity) => {
    const error = createDuplicateNameError(entity)

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe(`DUPLICATE_${entity}_NAME`)
    expect(error.name).toBe(`DUPLICATE_${entity}_NAME`)
    expect(createDuplicateNameError(entity)).not.toBe(error)
  })
})
