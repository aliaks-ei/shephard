import { mount } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import DashboardSectionSkeleton from './DashboardSectionSkeleton.vue'

const mockScreen = {
  lt: { md: false, sm: false },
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

describe('DashboardSectionSkeleton', () => {
  beforeEach(() => {
    mockScreen.lt.md = false
    mockScreen.lt.sm = false
    mockScreen.dark.isActive = false
  })

  const createWrapper = (props = {}) => {
    return mount(DashboardSectionSkeleton, {
      props,
      global: {
        stubs: {
          QCard: false,
          QCardSection: false,
          QSkeleton: false,
        },
      },
    })
  }

  it.each([
    { mobile: false, maxDisplayed: undefined, cards: 3 },
    { mobile: false, maxDisplayed: 5, cards: 5 },
    { mobile: true, maxDisplayed: undefined, cards: 1 },
  ])(
    'renders $cards skeleton cards (mobile: $mobile, maxDisplayed: $maxDisplayed)',
    ({ mobile, maxDisplayed, cards }) => {
      mockScreen.lt.md = mobile
      const wrapper = createWrapper(maxDisplayed ? { maxDisplayed } : {})
      expect(wrapper.findAllComponents({ name: 'QCard' })).toHaveLength(cards)
    },
  )

  it('renders skeleton elements per card matching BudgetOverviewCard layout', () => {
    const wrapper = createWrapper()
    const cards = wrapper.findAllComponents({ name: 'QCard' })
    const firstCardSkeletons = cards[0]?.findAllComponents({ name: 'QSkeleton' })
    // title + chip + 3x(caption + value) + progress bar + caption = 10
    expect(firstCardSkeletons?.length).toBe(10)
  })

  it('uses a medium gutter grid on desktop and no grid on mobile', () => {
    expect(createWrapper().find('.row').classes()).toContain('q-col-gutter-md')

    mockScreen.lt.md = true
    expect(createWrapper().find('.row.q-col-gutter-sm').exists()).toBe(false)
  })

  it.each([true, false])('borders the cards only in dark mode (dark: %s)', (dark) => {
    mockScreen.dark.isActive = dark
    const wrapper = createWrapper()
    expect(wrapper.findAllComponents({ name: 'QCard' })[0]?.props('bordered')).toBe(dark)
  })
})
