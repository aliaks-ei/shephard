import { mount } from '@vue/test-utils'
import { it, expect, beforeEach, vi } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import NavigationDrawer from './NavigationDrawer.vue'

installQuasarPlugin()

const mockRoute = {
  fullPath: '/',
}

const mockRouterPush = vi.fn()

const mockUserStore = {
  userProfile: {
    displayName: 'Test User',
    email: 'test@example.com',
    avatarUrl: undefined,
    nameInitial: 'T',
  },
  signOut: vi.fn(),
}

const mockPreferencesStore = {
  isPrivacyModeEnabled: false,
  togglePrivacyMode: vi.fn(),
}

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: mockRouterPush }),
}))

vi.mock('src/stores/user', () => ({
  useUserStore: () => mockUserStore,
}))

vi.mock('src/stores/preferences', () => ({
  usePreferencesStore: () => mockPreferencesStore,
}))

vi.mock('src/composables/useRouteActive', () => ({
  useRouteActive: () => ({
    isActive: (path: string) => {
      if (path === '/') return mockRoute.fullPath === '/'
      return mockRoute.fullPath.startsWith(path)
    },
  }),
}))

function createWrapper() {
  return mount(NavigationDrawer, {
    props: {
      items: [
        { icon: 'eva-home-outline', label: 'Home', to: '/' },
        { icon: 'eva-calendar-outline', label: 'Plans', to: '/plans' },
        { icon: 'eva-file-text-outline', label: 'Templates', to: '/templates' },
      ],
    },
    global: {
      stubs: {
        QList: { template: '<div class="q-list"><slot /></div>' },
        QItem: {
          template: '<div class="q-item" :data-to="to" :class="{ active: active }"><slot /></div>',
          props: ['to', 'active', 'clickable', 'exact', 'vClosePopup'],
        },
        QItemSection: {
          template: '<div class="q-item-section"><slot /></div>',
          props: ['avatar'],
        },
        QIcon: {
          template: '<div class="q-icon">{{ name }}</div>',
          props: ['name', 'size', 'color'],
        },
        QSpace: { template: '<div class="q-space" />' },
        QSeparator: { template: '<div class="q-separator" />' },
        QBtn: {
          template: '<div class="q-btn"><slot /></div>',
          props: ['flat', 'noCaps', 'fullWidth', 'align'],
        },
        QMenu: { template: '<div class="q-menu"><slot /></div>' },
        UserAvatar: {
          template: '<div class="user-avatar">{{ nameInitial }}</div>',
          props: ['avatarUrl', 'nameInitial', 'size'],
        },
      },
    },
  })
}

const NAV_ROUTES = ['/', '/plans', '/templates']

function getNavItems(wrapper: ReturnType<typeof createWrapper>) {
  return wrapper.findAll('.q-item').filter((item) => {
    const to = item.attributes('data-to')
    return to !== undefined && NAV_ROUTES.includes(to)
  })
}

beforeEach(() => {
  mockRoute.fullPath = '/'
  mockPreferencesStore.isPrivacyModeEnabled = false
  vi.clearAllMocks()
})

it('renders the navigation items with icons and links', () => {
  const wrapper = createWrapper()
  const items = getNavItems(wrapper)

  expect(items.map((item) => item.attributes('data-to'))).toEqual(['/', '/plans', '/templates'])
  expect(items.map((item) => item.find('.q-icon').text())).toEqual([
    'eva-home-outline',
    'eva-calendar-outline',
    'eva-file-text-outline',
  ])
  expect(wrapper.text()).toContain('Home')
  expect(wrapper.text()).toContain('Plans')
  expect(wrapper.text()).toContain('Templates')
})

it.each([
  ['/', 'Home'],
  ['/plans', 'Plans'],
  ['/plans/123', 'Plans'],
])('marks only %s as %s', (fullPath, label) => {
  mockRoute.fullPath = fullPath
  const wrapper = createWrapper()

  const activeItems = getNavItems(wrapper).filter((item) => item.classes().includes('active'))
  expect(activeItems.map((item) => item.text())).toEqual([expect.stringContaining(label)])
})

it('renders the user area with name, email and menu entries', () => {
  const wrapper = createWrapper()

  expect(wrapper.text()).toContain('Test User')
  expect(wrapper.text()).toContain('test@example.com')
  expect(wrapper.text()).toContain('Settings')
  expect(wrapper.text()).toContain('Sign out')
})

it('exposes account menu disclosure semantics', () => {
  const wrapper = createWrapper()
  const accountButton = wrapper.find('.q-btn')

  expect(accountButton.attributes('aria-label')).toBe('Open account menu')
  expect(accountButton.attributes('aria-haspopup')).toBe('menu')
  expect(accountButton.attributes('aria-expanded')).toBe('false')
  expect(accountButton.attributes('aria-controls')).toBe('account-menu')
})

it('calls signOut and navigates to /auth when sign out is clicked', async () => {
  mockUserStore.signOut.mockResolvedValue(undefined)
  const wrapper = createWrapper()

  const signOutItem = wrapper.findAll('.q-item').find((item) => item.text().includes('Sign out'))

  await signOutItem?.trigger('click')
  await vi.waitFor(() => {
    expect(mockUserStore.signOut).toHaveBeenCalledOnce()
  })
  expect(mockRouterPush).toHaveBeenCalledWith('/auth')
})

it('calls togglePrivacyMode when privacy toggle is clicked', async () => {
  const wrapper = createWrapper()

  const privacyItem = wrapper
    .findAll('.q-item')
    .find((item) => item.text().includes('Hide amounts'))

  await privacyItem?.trigger('click')

  expect(mockPreferencesStore.togglePrivacyMode).toHaveBeenCalledOnce()
})

it.each([
  [true, 'Show amounts'],
  [false, 'Hide amounts'],
])('with privacy mode %s shows the "%s" label', (enabled, label) => {
  mockPreferencesStore.isPrivacyModeEnabled = enabled
  const wrapper = createWrapper()

  expect(wrapper.text()).toContain(label)
})
