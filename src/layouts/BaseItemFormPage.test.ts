import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { it, expect } from 'vitest'

import BaseItemFormPage from './BaseItemFormPage.vue'

installQuasarPlugin()

it('forwards back and action-clicked events from DetailPageLayout', async () => {
  const wrapper = mount(BaseItemFormPage, {
    props: {
      pageTitle: 'Test Form',
    },
    global: {
      stubs: {
        DetailPageLayout: {
          template:
            '<div><button class="back" @click="$emit(\'back\')" /><button class="save" @click="$emit(\'action-clicked\', \'save\')" /></div>',
        },
      },
    },
  })

  await wrapper.find('.back').trigger('click')
  await wrapper.find('.save').trigger('click')

  expect(wrapper.emitted('back')).toHaveLength(1)
  expect(wrapper.emitted('action-clicked')).toEqual([['save']])
})

it('renders the default and dialogs slots inside DetailPageLayout', () => {
  const wrapper = mount(BaseItemFormPage, {
    props: {
      pageTitle: 'Test Form',
    },
    slots: {
      default: '<div data-testid="form-content">Form fields here</div>',
      dialogs: '<div data-testid="dialog-content">Dialog here</div>',
    },
    global: {
      stubs: {
        DetailPageLayout: {
          template: '<div><slot /><slot name="dialogs" /></div>',
        },
      },
    },
  })

  expect(wrapper.find('[data-testid="form-content"]').text()).toBe('Form fields here')
  expect(wrapper.find('[data-testid="dialog-content"]').text()).toBe('Dialog here')
})
