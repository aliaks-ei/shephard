import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'
import { Screen } from 'quasar'

import DetailPageLayout from './DetailPageLayout.vue'

installQuasarPlugin()

type DetailPageLayoutProps = ComponentProps<typeof DetailPageLayout>

const ActionBarStub = {
  name: 'ActionBar',
  template: "<button @click=\"$emit('action-clicked', 'save')\">Save</button>",
  props: ['actions', 'visible'],
}

const renderDetailPageLayout = (
  props: Partial<DetailPageLayoutProps> = {},
  slots: Record<string, string> = {},
) =>
  mount(DetailPageLayout, {
    props: { pageTitle: 'Test Page', ...props },
    slots,
    global: {
      stubs: {
        PageBanners: true,
        BannerContainer: true,
        DetailMobileActionBar: true,
        ActionBar: ActionBarStub,
      },
    },
  })

function setScreenWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  window.dispatchEvent(new Event('resize'))
}

beforeEach(() => {
  Screen.setDebounce(0)
  setScreenWidth(1280)
})

it('renders the title and emits back from the back button', async () => {
  const wrapper = renderDetailPageLayout({ pageTitle: 'Custom Title' })

  expect(wrapper.find('.q-toolbar__title').text()).toContain('Custom Title')

  const backButton = wrapper.find('button[aria-label="Go back"]')
  await backButton.trigger('click')

  expect(wrapper.emitted('back')).toHaveLength(1)
})

it('passes banners to PageBanners and defaults to an empty list', () => {
  const banners = [
    {
      type: 'warning',
      class: 'bg-warning',
      icon: 'eva-alert-triangle-outline',
      message: 'Test warning',
    },
  ]

  const withBanners = renderDetailPageLayout({ banners })
  const withoutBanners = renderDetailPageLayout()

  expect(withBanners.findComponent({ name: 'PageBanners' }).props('banners')).toEqual(banners)
  expect(withoutBanners.findComponent({ name: 'PageBanners' }).props('banners')).toEqual([])
})

it('renders skeletons instead of the content slot while loading', () => {
  const wrapper = renderDetailPageLayout(
    { isLoading: true },
    { default: '<div data-testid="main-content">Main</div>' },
  )

  expect(wrapper.findAll('.q-skeleton').length).toBeGreaterThan(0)
  expect(wrapper.find('[data-testid="main-content"]').exists()).toBe(false)
})

it('renders the default and dialogs slots when not loading', () => {
  const wrapper = renderDetailPageLayout(
    {},
    {
      default: '<div data-testid="main-content">Main</div>',
      dialogs: '<div data-testid="dialogs-slot">Dialogs</div>',
    },
  )

  expect(wrapper.find('[data-testid="main-content"]').exists()).toBe(true)
  expect(wrapper.find('[data-testid="dialogs-slot"]').exists()).toBe(true)
  expect(wrapper.findAll('.q-skeleton')).toHaveLength(0)
})

it.each([
  { name: 'not set', options: {}, expected: true },
  { name: 'false', options: { actionsVisible: false }, expected: false },
])('sets ActionBar visible=$expected when actionsVisible is $name', ({ options, expected }) => {
  const actions = [
    { key: 'save', label: 'Save', icon: 'eva-save-outline', color: 'primary', handler: vi.fn() },
  ]
  const wrapper = renderDetailPageLayout({ actions, ...options })

  const actionBar = wrapper.findComponent({ name: 'ActionBar' })
  expect(actionBar.props('actions')).toEqual(actions)
  expect(actionBar.props('visible')).toBe(expected)
})

it('forwards action-clicked from ActionBar', async () => {
  const wrapper = renderDetailPageLayout()

  await wrapper.findComponent({ name: 'ActionBar' }).trigger('click')

  expect(wrapper.emitted('action-clicked')).toEqual([['save']])
})

it.each([
  { width: 1280, show: true, shown: true },
  { width: 600, show: true, shown: true },
  { width: 1280, show: false, shown: false },
])('read-only badge at width $width with showReadOnlyBadge=$show', ({ width, show, shown }) => {
  setScreenWidth(width)
  const wrapper = renderDetailPageLayout({ showReadOnlyBadge: show })

  expect(wrapper.find('.q-badge').exists()).toBe(shown)
  expect(wrapper.text().includes('view only')).toBe(shown)
})

it('renders a not-found state instead of the content slot', () => {
  const wrapper = renderDetailPageLayout(
    { pageTitle: 'Plan', loadState: 'not-found', entityName: 'Plan', entityNamePlural: 'plans' },
    { default: '<div data-testid="main-content">Plan content</div>' },
  )

  expect(wrapper.text()).toContain('Plan not found')
  expect(wrapper.find('[data-testid="main-content"]').exists()).toBe(false)
})

it('emits retry from the inline load error state', async () => {
  const wrapper = renderDetailPageLayout({
    loadState: 'error',
    entityName: 'Plan',
    entityNamePlural: 'plans',
  })

  const retryButton = wrapper.findAll('button').find((button) => button.text() === 'Retry')
  await retryButton!.trigger('click')

  expect(wrapper.emitted('retry')).toHaveLength(1)
})
