import { mount } from '@vue/test-utils'
import { it, expect } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import ErrorNotFound from './ErrorNotFound.vue'
import BrandIllustration from 'src/components/shared/BrandIllustration.vue'

installQuasarPlugin()

function createWrapper() {
  return mount(ErrorNotFound, {
    global: {
      stubs: {
        QIcon: true,
        QBtn: true,
      },
    },
  })
}

it('renders the 404 message and sheep illustration', () => {
  const wrapper = createWrapper()

  expect(wrapper.text()).toContain('404')
  expect(wrapper.text()).toContain('This page wandered off')
  expect(wrapper.findComponent(BrandIllustration).props('name')).toBe('sheep')
})

it('renders the three recovery links', () => {
  const wrapper = createWrapper()
  const buttons = wrapper.findAllComponents({ name: 'QBtn' })

  expect(buttons.map((button) => button.attributes('aria-label'))).toEqual([
    'Go to Home',
    'Go to Plans',
    'Open settings',
  ])
  expect(buttons[0]?.attributes('to')).toBe('/')
})
