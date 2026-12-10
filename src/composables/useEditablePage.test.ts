import { it, expect } from 'vitest'
import { useEditablePage } from './useEditablePage'

it('opens and closes dialogs independently, defaulting to closed', () => {
  const { openDialog, closeDialog, getDialogState } = useEditablePage()

  expect(getDialogState('dialog1')).toBe(false)

  openDialog('dialog1')
  openDialog('dialog2')
  closeDialog('dialog1')

  expect(getDialogState('dialog1')).toBe(false)
  expect(getDialogState('dialog2')).toBe(true)
})
