import { mount } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import AuthPage from './AuthPage.vue'

vi.mock('src/boot/auth', () => ({
  default: vi.fn(),
}))

installQuasarPlugin()

const EmailOtpFormMock = {
  name: 'EmailOtpForm',
  template: '<div class="email-otp-form-mock" data-test="email-otp-form"></div>',
}

const GoogleAuthButtonMock = {
  name: 'GoogleAuthButton',
  template: '<div class="google-auth-button-mock" data-test="google-auth-button"></div>',
}

function createWrapper() {
  return mount(AuthPage, {
    global: {
      stubs: {
        EmailOtpForm: EmailOtpFormMock,
        GoogleAuthButton: GoogleAuthButtonMock,
        AuthLoginCard: {
          name: 'AuthLoginCard',
          template: '<div class="auth-login-card"><slot /></div>',
        },
        QSeparator: {
          template: '<div class="q-separator"></div>',
        },
      },
    },
  })
}

it('renders the email form, separator and Google sign-in inside the login card', () => {
  const wrapper = createWrapper()
  const card = wrapper.find('.auth-login-card')

  expect(card.find('[data-test="email-otp-form"]').exists()).toBe(true)
  expect(card.find('[data-test="google-auth-button"]').exists()).toBe(true)
  expect(card.text()).toContain('or continue with')
})
