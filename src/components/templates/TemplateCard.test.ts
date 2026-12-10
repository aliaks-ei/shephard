import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import TemplateCard from './TemplateCard.vue'
import { createTestingPinia } from '@pinia/testing'
import { createMockTemplateWithPermission } from 'test/fixtures'
import * as currencyUtils from 'src/utils/currency'

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
  formatCurrencyPrivate: vi.fn((currency: string) => `${currency}****`),
}))

installQuasarPlugin()

type TemplateCardProps = ComponentProps<typeof TemplateCard>

const mockTemplate = createMockTemplateWithPermission({
  name: 'Test Template',
  duration: '1 hour',
  permission_level: 'edit',
  is_shared: true,
})

const renderTemplateCard = (props: TemplateCardProps, isPrivacyModeEnabled = false) => {
  const pinia = createTestingPinia({
    createSpy: vi.fn,
    stubActions: true,
    initialState: {
      preferences: {
        preferences: {
          theme: 'light',
          pushNotificationsEnabled: false,
          currency: 'EUR',
          isPrivacyModeEnabled,
        },
      },
    },
  })

  return mount(TemplateCard, {
    props,
    global: {
      plugins: [pinia],
      stubs: {
        TemplateCardMenu: {
          name: 'TemplateCardMenu',
          template: '<div data-testid="template-card-menu" />',
          props: ['modelValue', 'id', 'canEdit', 'canShare'],
          emits: ['update:modelValue', 'edit', 'share', 'delete'],
        },
      },
    },
  })
}

describe('TemplateCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should emit edit event when card is clicked', async () => {
    const wrapper = renderTemplateCard({
      template: mockTemplate,
    })

    await wrapper.find('.q-item').trigger('click')

    expect(wrapper.emitted('edit')?.[0]).toEqual([mockTemplate.id])
  })

  it('should not allow a collaborator to share from the card menu', async () => {
    const wrapper = renderTemplateCard({
      template: {
        ...mockTemplate,
        owner_id: 'owner-2',
        permission_level: 'edit',
      },
    })

    await wrapper.find('button[aria-label="Actions for Test Template"]').trigger('click')

    const menu = wrapper.findComponent({ name: 'TemplateCardMenu' })
    expect(menu.exists()).toBe(true)
    expect(menu.props('canShare')).toBe(false)
  })

  it.each([
    [false, 'formatCurrency', 'formatCurrencyPrivate'],
    [true, 'formatCurrencyPrivate', 'formatCurrency'],
  ] as const)('with privacy mode %s formats amounts with %s', (privacy, used, unused) => {
    renderTemplateCard({ template: mockTemplate }, privacy)

    expect(vi.mocked(currencyUtils[used])).toHaveBeenCalled()
    expect(vi.mocked(currencyUtils[unused])).not.toHaveBeenCalled()
  })

  it('shows the duration and item count instead of a Total amount caption', () => {
    const wrapper = renderTemplateCard({
      template: mockTemplate,
      composition: { itemCount: 3, segments: [{ color: '#22c55e', share: 100 }] },
    })

    expect(wrapper.text()).toContain('1 hour, 3 items')
    expect(wrapper.text()).not.toContain('Total amount')
    expect(wrapper.text()).not.toContain('Start plan')
    expect(wrapper.findAll('.template-card__segment')).toHaveLength(1)
  })

  it('renders a pressable card with the actions button when editable', () => {
    const wrapper = renderTemplateCard({
      template: mockTemplate,
    })

    expect(wrapper.find('.q-card').classes()).toContain('pressable')
    expect(wrapper.find('button[aria-label="Actions for Test Template"]').exists()).toBe(true)
  })

  it('renders a flat non-pressable card without actions when readonly', async () => {
    const wrapper = renderTemplateCard({
      template: mockTemplate,
      readonly: true,
    })

    const card = wrapper.find('.q-card')
    expect(card.classes()).not.toContain('pressable')
    expect(card.classes()).toContain('q-card--bordered')
    expect(wrapper.find('button[aria-label="Actions for Test Template"]').exists()).toBe(false)

    await wrapper.find('.q-item').trigger('click')
    expect(wrapper.emitted('edit')).toBeFalsy()
  })

  it('shows actions button for view-only shared template', () => {
    const wrapper = renderTemplateCard({
      template: { ...mockTemplate, owner_id: 'user-2', permission_level: 'view' },
    })

    const actionsButton = wrapper.find('button[aria-label="Actions for Test Template"]')
    expect(actionsButton.exists()).toBe(true)
    expect(actionsButton.attributes('aria-haspopup')).toBe('menu')
    expect(actionsButton.attributes('aria-expanded')).toBe('false')
    expect(actionsButton.attributes('aria-controls')).toBe(`template-actions-${mockTemplate.id}`)
  })
})
