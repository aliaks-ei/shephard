import { mount } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import DashboardSection from './DashboardSection.vue'
import DashboardSectionSkeleton from './DashboardSectionSkeleton.vue'

const mockScreen = {
  lt: { md: false, sm: false },
  gt: { xs: true },
  dark: { isActive: false },
}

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

type TestItem = { id: string; name: string }

describe('DashboardSection', () => {
  beforeEach(() => {
    mockScreen.lt.md = false
    mockScreen.lt.sm = false
    mockScreen.gt.xs = true
    mockScreen.dark.isActive = false
  })

  const mockItems: TestItem[] = [
    { id: '1', name: 'Item 1' },
    { id: '2', name: 'Item 2' },
    { id: '3', name: 'Item 3' },
  ]

  const createWrapper = (props = {}, slots = {}) => {
    return mount(DashboardSection, {
      props: {
        title: 'Test Section',
        icon: 'eva-star-outline',
        items: mockItems,
        count: mockItems.length,
        ...props,
      },
      slots: {
        card: '<div class="test-card">{{ item.name }}</div>',
        empty: '<div class="test-empty">No items</div>',
        ...slots,
      },
      global: {
        stubs: {
          QChip: false,
          QBtn: false,
          QIcon: false,
        },
      },
    })
  }

  it('renders the title, icon and count chip', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('Test Section')
    expect(wrapper.findComponent({ name: 'QIcon' }).props('name')).toBe('eva-star-outline')
    expect(wrapper.findComponent({ name: 'QChip' }).props('label')).toBe(3)
  })

  it('applies custom container class', () => {
    const wrapper = createWrapper({ containerClass: 'custom-container' })
    expect(wrapper.classes()).toContain('custom-container')
  })

  describe('loading state', () => {
    it('shows the skeleton instead of items and the empty state', () => {
      const wrapper = createWrapper({ items: [], loading: true })
      expect(wrapper.findComponent(DashboardSectionSkeleton).exists()).toBe(true)
      expect(wrapper.find('.test-card').exists()).toBe(false)
      expect(wrapper.find('.test-empty').exists()).toBe(false)
    })

    it('allows custom skeleton via slot', () => {
      const wrapper = mount(DashboardSection, {
        props: {
          title: 'Test Section',
          icon: 'eva-star-outline',
          items: mockItems,
          count: mockItems.length,
          loading: true,
        },
        slots: {
          skeleton: '<div class="custom-skeleton">Custom Loading</div>',
        },
      })
      expect(wrapper.find('.custom-skeleton').text()).toBe('Custom Loading')
    })
  })

  it('shows the items in a gutter grid on desktop', () => {
    const wrapper = createWrapper()
    expect(wrapper.findAll('.test-card')).toHaveLength(3)
    expect(wrapper.find('.row.q-col-gutter-md').exists()).toBe(true)
  })

  describe('mobile', () => {
    beforeEach(() => {
      mockScreen.lt.md = true
      mockScreen.gt.xs = false
    })

    it('shows a carded list with separators when a list-item slot is provided', () => {
      const wrapper = createWrapper(
        {},
        {
          'list-item': '<div class="test-list-item">{{ item.name }}</div>',
        },
      )
      expect(wrapper.findComponent({ name: 'QCard' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'QList' }).exists()).toBe(true)
      expect(wrapper.findAll('.test-list-item')).toHaveLength(3)
      expect(wrapper.findAllComponents({ name: 'QSeparator' })).toHaveLength(2)
    })

    it('falls back to stacked cards without a grid when no list-item slot is provided', () => {
      const wrapper = createWrapper()
      expect(wrapper.findAll('.test-card')).toHaveLength(3)
      expect(wrapper.findComponent({ name: 'QList' }).exists()).toBe(false)
      expect(wrapper.find('.row.q-col-gutter-md').exists()).toBe(false)
    })
  })

  it.each([
    [[], true],
    [mockItems, false],
  ])('shows the empty slot only without items', (items, showsEmpty) => {
    const wrapper = createWrapper({ items })
    expect(wrapper.find('.test-empty').exists()).toBe(showsEmpty)
  })

  it.each([
    { viewAllRoute: '/all-items', count: 10, shown: true },
    { viewAllRoute: '/all-items', count: 3, shown: false },
    { viewAllRoute: undefined, count: 10, shown: false },
  ])(
    'shows view all for route $viewAllRoute and count $count: $shown',
    ({ viewAllRoute, count, shown }) => {
      const wrapper = createWrapper({ viewAllRoute, count, maxDisplayed: 3 })
      const btn = wrapper.findComponent({ name: 'QBtn' })
      expect(btn.exists()).toBe(shown)
      if (shown) expect(btn.props('to')).toBe('/all-items')
    },
  )
})
