import { mount } from '@vue/test-utils'
import { it, expect, beforeEach, vi } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import MobileBottomNavigation from './MobileBottomNavigation.vue'

installQuasarPlugin()

const mockRoute = {
  fullPath: '/',
}

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))

vi.mock('src/composables/useRouteActive', () => ({
  useRouteActive: () => ({
    isActive: (path: string) => {
      if (path === '/') return mockRoute.fullPath === '/'
      return mockRoute.fullPath.startsWith(path)
    },
  }),
}))

function createWrapper(canAddExpense = true) {
  return mount(MobileBottomNavigation, {
    props: {
      canAddExpense,
    },
    global: {
      stubs: {
        QBtn: {
          template:
            '<button class="q-btn" :data-to="to" :data-color="color" :data-icon="icon" :data-round="round" :disabled="disable" @click="!disable && $emit(\'click\')">{{ label }}<slot /></button>',
          props: [
            'icon',
            'label',
            'to',
            'color',
            'size',
            'flat',
            'stack',
            'dense',
            'noCaps',
            'round',
            'disable',
          ],
          emits: ['click'],
        },
      },
    },
  })
}

beforeEach(() => {
  mockRoute.fullPath = '/'
})

const findButton = (wrapper: ReturnType<typeof createWrapper>, label: string) =>
  wrapper.findAll('.q-btn').find((btn) => btn.text().includes(label))

it('renders the navigation buttons with their links', () => {
  const wrapper = createWrapper()

  expect(wrapper.findAll('.q-btn')).toHaveLength(5)
  expect(findButton(wrapper, 'Home')?.attributes('data-to')).toBe('/')
  expect(findButton(wrapper, 'Plans')?.attributes('data-to')).toBe('/plans')
  expect(findButton(wrapper, 'Activity')?.attributes('data-to')).toBe('/expenses')
  expect(findButton(wrapper, 'Templates')?.attributes('data-to')).toBe('/templates')
})

it.each([
  ['/', 'Home'],
  ['/plans', 'Plans'],
  ['/expenses', 'Activity'],
  ['/templates', 'Templates'],
])('on %s highlights only %s', (fullPath, label) => {
  mockRoute.fullPath = fullPath
  const wrapper = createWrapper()

  const highlighted = wrapper
    .findAll('.q-btn')
    .filter((btn) => btn.attributes('data-color') === 'primary')
  expect(highlighted.map((btn) => btn.text())).toEqual([expect.stringContaining(label)])
})

it('emits open-expense-dialog when add expense button is clicked', async () => {
  const wrapper = createWrapper()

  const addExpenseButton = wrapper
    .findAll('.q-btn')
    .find((btn) => btn.attributes('data-round') !== undefined && !btn.text())

  await addExpenseButton?.trigger('click')

  expect(wrapper.emitted('open-expense-dialog')).toHaveLength(1)
})

it('disables add expense when no plan accepts expenses', async () => {
  const wrapper = createWrapper(false)
  const addExpenseButton = wrapper
    .findAll('.q-btn')
    .find((btn) => btn.attributes('data-round') !== undefined && !btn.text())

  expect(addExpenseButton?.attributes('disabled')).toBeDefined()
  await addExpenseButton?.trigger('click')
  expect(wrapper.emitted('open-expense-dialog')).toBeUndefined()
})

it('adds the collapsed modifier when collapsed', () => {
  const wrapper = mount(MobileBottomNavigation, { props: { collapsed: true } })
  expect(wrapper.find('.mobile-nav--collapsed').exists()).toBe(true)
})

it('does not show an active highlight for settings', () => {
  mockRoute.fullPath = '/settings'
  const wrapper = createWrapper()

  expect(wrapper.find('.mobile-nav-highlight').exists()).toBe(false)
  expect(wrapper.findAll('.q-btn').some((button) => button.text().includes('Settings'))).toBe(false)
})
