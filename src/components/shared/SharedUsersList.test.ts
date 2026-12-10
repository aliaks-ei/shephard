import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect } from 'vitest'

import SharedUsersList from './SharedUsersList.vue'
import type { TemplateSharedUser } from 'src/api'

const { dialogCreate } = vi.hoisted(() => ({
  dialogCreate: vi.fn(() => ({ onOk: (callback: () => void) => callback() })),
}))

vi.mock('quasar', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('quasar')
  return {
    ...actual,
    Dialog: { create: dialogCreate },
  }
})

installQuasarPlugin()

const mockUsers: TemplateSharedUser[] = [
  {
    user_id: 'user-1',
    user_name: 'John Doe',
    user_email: 'john@example.com',
    permission_level: 'edit',
    shared_at: '2023-01-01T00:00:00Z',
  },
  {
    user_id: 'user-2',
    user_name: '',
    user_email: 'jane@example.com',
    permission_level: 'view',
    shared_at: '2023-01-02T00:00:00Z',
  },
]

const renderSharedUsersList = () =>
  mount(SharedUsersList, {
    props: {
      users: mockUsers,
      permissionOptions: [
        { label: 'Can view', value: 'view' },
        { label: 'Can edit', value: 'edit' },
      ],
    },
  })

describe('SharedUsersList', () => {
  it('lists each user by name, falling back to the email name', () => {
    const wrapper = renderSharedUsersList()

    expect(wrapper.text()).toContain('John Doe')
    expect(wrapper.text()).toContain('jane')
  })

  it('emits the new permission for the changed user', async () => {
    const wrapper = renderSharedUsersList()

    await wrapper
      .findAllComponents({ name: 'QBtnToggle' })[1]
      ?.vm.$emit('update:modelValue', 'edit')

    expect(wrapper.emitted('update:user-permission')).toEqual([['user-2', 'edit']])
  })

  it('emits remove:user after the removal is confirmed', async () => {
    const wrapper = renderSharedUsersList()

    const removeButton = wrapper
      .findAllComponents({ name: 'QBtn' })
      .filter((button) => button.props('icon') === 'eva-trash-2-outline')[0]
    await removeButton?.trigger('click')

    expect(dialogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Are you sure you want to remove access for John Doe?',
      }),
    )
    expect(wrapper.emitted('remove:user')).toEqual([['user-1']])
  })
})
