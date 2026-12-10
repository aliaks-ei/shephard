import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import CategoryListSection from './CategoryListSection.vue'

installQuasarPlugin()

type CategoryListSectionProps = ComponentProps<typeof CategoryListSection>

const renderComponent = (props: CategoryListSectionProps) => {
  return mount(CategoryListSection, {
    props,
    global: {
      stubs: {
        'q-card': { template: '<div class="card"><slot /></div>' },
        'q-icon': { template: '<i />', props: ['name', 'size'] },
        'q-chip': {
          template: '<span><slot /></span>',
          props: ['label', 'color', 'text-color', 'size'],
        },
        'q-btn': {
          template: '<button @click="$emit(\'click\')"><slot /></button>',
          props: ['flat', 'icon', 'label', 'color', 'no-caps'],
          emits: ['click'],
        },
        'q-banner': { template: '<div class="banner"><slot name="avatar" /><slot /></div>' },
      },
    },
  })
}

describe('CategoryListSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render header icon and title', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: true,
    })
    expect(wrapper.text()).toContain('My Items')
  })

  it('should not render item count chip when showItemCount is false', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: true,
      showItemCount: false,
      itemCount: 5,
    })
    const chip = wrapper.find('span')
    expect(chip.exists()).toBe(false)
  })

  it.each([
    { hasCategories: false, showExpandToggle: true },
    { hasCategories: true, showExpandToggle: false },
  ])(
    'should not render the expand toggle when hasCategories=$hasCategories and showExpandToggle=$showExpandToggle',
    (props) => {
      const wrapper = renderComponent({
        headerIcon: 'eva-list-outline',
        headerTitle: 'My Items',
        ...props,
      })
      expect(wrapper.text()).not.toMatch(/Expand All|Collapse All/)
    },
  )

  it('should emit toggle-expand when expand button is clicked', async () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: true,
    })

    const button = wrapper.find('button')
    await button.trigger('click')

    expect(wrapper.emitted('toggle-expand')).toBeTruthy()
  })

  it('should expose disclosure state and the controlled category list', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: true,
      allExpanded: true,
      contentId: 'my-item-categories',
    })

    const button = wrapper.find('button')
    expect(button.attributes('aria-label')).toBe('Collapse all categories')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.attributes('aria-controls')).toBe('my-item-categories')
    expect(wrapper.find('#my-item-categories').exists()).toBe(true)
  })

  it.each(['top', 'bottom'] as const)(
    'should render the duplicate warning banner at the %s',
    (duplicateBannerPosition) => {
      const wrapper = renderComponent({
        headerIcon: 'eva-list-outline',
        headerTitle: 'My Items',
        hasCategories: true,
        hasDuplicates: true,
        showDuplicateWarning: true,
        duplicateBannerPosition,
      })
      expect(wrapper.text()).toContain('You have duplicate item names')
    },
  )

  it('should not render duplicate warning when showDuplicateWarning is false', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: true,
      hasDuplicates: true,
      showDuplicateWarning: false,
    })
    expect(wrapper.text()).not.toContain('You have duplicate item names')
  })

  it('should render empty state when hasCategories is false', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: false,
      emptyMessage: 'No items yet',
    })
    expect(wrapper.text()).toContain('No items yet')
  })

  it('should not show duplicate warning when hasCategories is false', () => {
    const wrapper = renderComponent({
      headerIcon: 'eva-list-outline',
      headerTitle: 'My Items',
      hasCategories: false,
      hasDuplicates: true,
      showDuplicateWarning: true,
    })
    expect(wrapper.text()).not.toContain('duplicate')
  })
})
