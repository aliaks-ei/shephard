import { mount } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { ref } from 'vue'
import DashboardHeader from './DashboardHeader.vue'
import type { UserProfile } from 'src/api/user'

const mockScreen = {
  lt: { md: false },
}

vi.mock('quasar', async () => {
  const actual = await vi.importActual('quasar')
  return {
    ...actual,
    useQuasar: vi.fn(() => ({
      screen: mockScreen,
    })),
  }
})

const mockUserProfile = ref<UserProfile>({
  id: 'user-1',
  email: 'john@example.com',
  displayName: 'John Doe',
  avatarUrl: undefined,
  nameInitial: 'J',
  authProvider: 'google',
  createdAt: '2024-01-01T00:00:00Z',
  formattedCreatedAt: 'January 1, 2024',
  preferences: null,
})

vi.mock('src/stores/user', () => ({
  useUserStore: () => ({
    userProfile: mockUserProfile,
  }),
}))

installQuasarPlugin()

describe('DashboardHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockScreen.lt.md = false
    mockUserProfile.value = {
      id: 'user-1',
      email: 'john@example.com',
      displayName: 'John Doe',
      avatarUrl: undefined,
      nameInitial: 'J',
      authProvider: 'google',
      createdAt: '2024-01-01T00:00:00Z',
      formattedCreatedAt: 'January 1, 2024',
      preferences: null,
    }
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const createWrapper = () => {
    return mount(DashboardHeader)
  }

  it('shows a compact greeting with a settings avatar on mobile', () => {
    mockScreen.lt.md = true
    const wrapper = mount(DashboardHeader, {
      global: { stubs: { QBtn: { template: '<a :data-to="to"><slot /></a>', props: ['to'] } } },
    })
    expect(wrapper.find('a[aria-label="Settings"]').attributes('data-to')).toBe('/settings')
    expect(wrapper.find('h1').text()).toMatch(/Morning|Afternoon|Evening/)
    expect(wrapper.text()).not.toContain('What would you like to do today?')
  })

  it('shows the subtitle on desktop', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('What would you like to do today?')
  })

  it.each([
    ['10:00', 'Morning'],
    ['14:00', 'Afternoon'],
    ['20:00', 'Evening'],
  ])('greets with %2$s at %1$s', (time, greeting) => {
    vi.setSystemTime(new Date(`2024-01-01T${time}:00Z`))
    const wrapper = createWrapper()
    expect(wrapper.find('h1').text()).toContain(greeting)
  })

  it('handles user without display name', () => {
    mockUserProfile.value.displayName = ''
    const wrapper = createWrapper()
    expect(wrapper.find('h1').text()).toContain('there')
  })
})
