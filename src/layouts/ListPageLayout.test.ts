import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import ListPageLayout from './ListPageLayout.vue'

installQuasarPlugin()

type ListPageLayoutProps = ComponentProps<typeof ListPageLayout>

const renderListPageLayout = (props: Partial<ListPageLayoutProps> = {}) => {
  const defaultProps: ListPageLayoutProps = {
    title: 'Test List',
    description: 'Test description',
    createButtonLabel: 'Create Item',
  }

  return mount(ListPageLayout, {
    props: { ...defaultProps, ...props },
  })
}

it('renders the title, description, create button and slot content', () => {
  const wrapper = mount(ListPageLayout, {
    props: {
      title: 'Complete Title',
      description: 'Complete description',
      createButtonLabel: 'Complete Button',
    },
    slots: {
      default: '<div data-testid="complete-content">Complete slot content</div>',
    },
  })

  expect(wrapper.find('.col.min-w-0 h1').text()).toBe('Complete Title')
  expect(wrapper.find('.col.min-w-0 p').text()).toBe('Complete description')
  expect(wrapper.find('p').classes()).not.toContain('gt-xs')
  expect(wrapper.find('.col-auto .q-btn').text()).toBe('Complete Button')
  expect(wrapper.find('[data-testid="complete-content"]').text()).toBe('Complete slot content')
})

it('should emit create event when create button is clicked', async () => {
  const wrapper = renderListPageLayout()

  await wrapper.find('.q-btn').trigger('click')

  expect(wrapper.emitted('create')).toHaveLength(1)
})

it('should hide create button when showCreateButton is false', () => {
  const wrapper = renderListPageLayout({
    showCreateButton: false,
  })

  expect(wrapper.find('.q-btn').exists()).toBe(false)
})
