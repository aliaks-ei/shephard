import { mount } from '@vue/test-utils'
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { createTestingPinia } from '@pinia/testing'
import UserSettingsPage from './UserSettingsPage.vue'
import { useUserStore } from 'src/stores/user'
import { defaultNotificationPushPreferences } from 'src/types/notifications'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.restoreAllMocks()
})

installQuasarPlugin()

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
}))

function createWrapper() {
  const wrapper = mount(UserSettingsPage, {
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: false,
          initialState: {
            user: {
              userProfile: {
                id: 'user-123',
                email: 'test@example.com',
                displayName: 'Test User',
                avatarUrl: 'https://example.com/avatar.jpg',
                nameInitial: 'T',
                authProvider: 'google',
                createdAt: '2023-01-01T00:00:00Z',
                formattedCreatedAt: 'January 1, 2023',
                preferences: {
                  theme: 'light',
                  pushNotificationsEnabled: true,
                  pushNotificationsByType: { ...defaultNotificationPushPreferences },
                  currency: 'EUR',
                },
              },
            },
          },
        }),
      ],
      stubs: {
        NotificationSettingsSection: {
          template: `
            <div class="shadow-1 q-mb-lg" data-testid="notification-settings-section">
              <div class="text-subtitle1 text-weight-medium">Notifications</div>
            </div>
          `,
        },
      },
    },
  })

  const userStore = useUserStore()

  return { wrapper, userStore }
}

it('renders the preferences and notifications sections', () => {
  const { wrapper } = createWrapper()

  expect(wrapper.text()).toContain('Preferences')
  expect(wrapper.find('[data-testid="notification-settings-section"]').exists()).toBe(true)
})

it('updates theme preference from the segmented control', async () => {
  const { wrapper, userStore } = createWrapper()

  userStore.updateUserPreferences = vi.fn()

  await wrapper.findComponent({ name: 'QBtnToggle' }).vm.$emit('update:modelValue', 'dark')

  expect(userStore.updateUserPreferences).toHaveBeenCalledWith({
    preferences: { theme: 'dark' },
  })
})

it('updates currency preference when a new value is selected', async () => {
  const { wrapper, userStore } = createWrapper()

  userStore.updateUserPreferences = vi.fn()

  await wrapper.findComponent({ name: 'QSelect' }).vm.$emit('update:modelValue', 'USD')

  expect(userStore.updateUserPreferences).toHaveBeenCalledWith({
    preferences: { currency: 'USD' },
  })
})

it('handles sign out process correctly', async () => {
  const { wrapper, userStore } = createWrapper()

  userStore.signOut = vi.fn()
  mockRouterPush.mockClear()

  const signOutButton = wrapper
    .findAll('.q-btn')
    .find((button) => button.text().includes('Sign out'))!

  await signOutButton.trigger('click')

  expect(userStore.signOut).toHaveBeenCalled()
  expect(mockRouterPush).toHaveBeenCalledWith('/auth')
})
