import { mount, flushPromises } from '@vue/test-utils'
import { it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import AuthCallbackPage from './AuthCallbackPage.vue'

installQuasarPlugin()

const mockRouterPush = vi.fn()
const mockRoute: { query: Record<string, unknown> } = {
  query: {},
}

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  useRoute: () => mockRoute,
}))

const mockGetSession = vi.fn()
vi.mock('src/lib/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}))

function createWrapper() {
  return mount(AuthCallbackPage, {
    global: {
      stubs: {
        QCard: {
          template: '<div class="q-card"><slot /></div>',
        },
        QCardSection: {
          template: '<div class="q-card-section"><slot /></div>',
        },
        QSpinner: {
          template: '<div class="q-spinner"></div>',
        },
        QIcon: {
          template: '<div class="q-icon"></div>',
        },
        QBtn: {
          template: '<button class="q-btn"><slot /></button>',
        },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mockRoute.query = {}
  mockGetSession.mockResolvedValue({
    data: { session: { user: { id: 'user-1' } } },
    error: null,
  })
})

it.each([
  { query: {}, expected: '/' },
  { query: { redirectTo: '/plans' }, expected: '/plans' },
  { query: { redirectTo: ['/plans', '/fallback'] }, expected: '/plans' },
  { query: { redirectTo: 'https://evil.example.com' }, expected: '/' },
])('redirects to $expected for query $query', async ({ query, expected }) => {
  mockRoute.query = query
  createWrapper()
  await flushPromises()
  expect(mockRouterPush).toHaveBeenCalledWith(expected)
})

it('should show loading state initially', () => {
  const wrapper = createWrapper()
  expect(wrapper.text()).toContain('Verifying your login...')
})

it('should surface the provider error from the query string', async () => {
  mockRoute.query = { error_description: 'access_denied' }
  const wrapper = createWrapper()
  await flushPromises()
  expect(mockRouterPush).not.toHaveBeenCalled()
  expect(wrapper.text()).toContain('access_denied')
})

it('should surface a verification failure when session is missing', async () => {
  mockGetSession.mockResolvedValue({ data: { session: null }, error: null })
  const wrapper = createWrapper()
  await flushPromises()
  expect(mockRouterPush).not.toHaveBeenCalled()
  expect(wrapper.text()).toContain('could not verify your sign-in')
})
