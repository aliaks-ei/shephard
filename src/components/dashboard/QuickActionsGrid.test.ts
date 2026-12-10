import { mount } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import QuickActionsGrid from './QuickActionsGrid.vue'

const mockRouterPush = vi.fn()
const mockRouter = {
  push: mockRouterPush,
}

const mockScreen = {
  lt: { md: false, sm: false },
  dark: { isActive: false },
}

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => mockRouter),
}))

vi.mock('quasar', async () => {
  const actual = await vi.importActual('quasar')
  return {
    ...actual,
    useQuasar: vi.fn(() => ({
      screen: mockScreen,
      dark: mockScreen.dark,
    })),
  }
})

installQuasarPlugin()

describe('QuickActionsGrid', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockScreen.lt.md = false
    mockScreen.lt.sm = false
  })

  const createWrapper = (canAddExpense = true) => {
    return mount(QuickActionsGrid, {
      props: {
        canAddExpense,
      },
      global: {
        stubs: {
          QCard: false,
          QItem: false,
          QItemSection: false,
          QIcon: false,
        },
      },
    })
  }

  it('renders the four quick actions with their destinations', () => {
    const wrapper = createWrapper()

    expect(wrapper.text()).toContain('Quick actions')
    expect(wrapper.findAllComponents({ name: 'QCard' })).toHaveLength(4)
    for (const label of ['Add expense', 'New plan', 'New template', 'Settings']) {
      expect(wrapper.text()).toContain(label)
    }
    const links = wrapper.findAllComponents({ name: 'QItem' }).map((item) => item.props('to'))
    expect(links.slice(1)).toEqual(['/plans/new', '/templates/new', '/settings'])
  })

  it('emits add-expense event when Add Expense is clicked', async () => {
    const wrapper = createWrapper()
    const items = wrapper.findAllComponents({ name: 'QItem' })
    await items[0]?.trigger('click')
    expect(wrapper.emitted('add-expense')).toBeTruthy()
  })

  it('disables Add Expense when no plan accepts expenses', async () => {
    const wrapper = createWrapper(false)
    const items = wrapper.findAllComponents({ name: 'QItem' })

    expect(items[0]?.props('disable')).toBe(true)
    await items[0]?.trigger('click')
    expect(wrapper.emitted('add-expense')).toBeUndefined()
  })
})
