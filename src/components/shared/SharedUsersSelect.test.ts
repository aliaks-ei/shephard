import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect } from 'vitest'

import SharedUsersSelect from './SharedUsersSelect.vue'
import type { UserSearchResult, TemplateSharedUser } from 'src/api'

installQuasarPlugin()

const user = (id: string): UserSearchResult => ({ id, name: null, email: `${id}@example.com` })

const sharedUser: TemplateSharedUser = {
  user_id: 'shared',
  user_name: 'Bob Smith',
  user_email: 'bob@example.com',
  permission_level: 'view',
  shared_at: '2023-01-01T00:00:00Z',
}

const renderSharedUsersSelect = (modelValue: UserSearchResult[] = []) =>
  mount(SharedUsersSelect, {
    props: {
      modelValue,
      searchResults: [user('free'), user('shared'), user('me'), user('owner'), user('picked')],
      sharedUsers: [sharedUser],
      currentUserId: 'me',
      ownerUserId: 'owner',
    },
  })

describe('SharedUsersSelect', () => {
  it('offers only users who are not yet shared, selected, the owner or the current user', () => {
    const wrapper = renderSharedUsersSelect([user('picked')])

    const options = wrapper
      .findComponent({ name: 'QSelect' })
      .props('options') as UserSearchResult[]
    expect(options.map(({ id }) => id)).toEqual(['free'])
  })

  it('emits the search query from the select filter and forwards the selection', async () => {
    const wrapper = renderSharedUsersSelect()
    const select = wrapper.findComponent({ name: 'QSelect' })

    await select.vm.$emit('filter', 'free@', (update: () => void) => update())
    await select.vm.$emit('update:modelValue', [user('free')])

    expect(wrapper.emitted('update:search-query')).toEqual([['free@']])
    expect(wrapper.emitted('update:model-value')).toEqual([[[user('free')]]])
  })
})
