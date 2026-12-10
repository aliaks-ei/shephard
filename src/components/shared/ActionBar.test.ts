import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import ActionBar from './ActionBar.vue'

vi.mock('quasar', async () => {
  const actual = await vi.importActual('quasar')
  return {
    ...actual,
    useQuasar: vi.fn(() => ({
      screen: {
        lt: { md: false },
      },
    })),
  }
})

installQuasarPlugin()

type ActionBarProps = ComponentProps<typeof ActionBar>

const mockHandler = vi.fn()

const createMockActions = () => [
  {
    key: 'save',
    icon: 'eva-save-outline',
    label: 'Save',
    color: 'primary',
    loading: false,
    visible: true,
    handler: mockHandler,
  },
  {
    key: 'delete',
    icon: 'eva-trash-outline',
    label: 'Delete',
    color: 'negative',
    loading: false,
    visible: true,
    handler: mockHandler,
  },
  {
    key: 'hidden',
    icon: 'eva-eye-off-outline',
    label: 'Hidden',
    color: 'grey',
    loading: false,
    visible: false,
    handler: mockHandler,
  },
]

const renderComponent = (props: ActionBarProps) => {
  return mount(ActionBar, {
    props: { visible: true, ...props },
    global: {
      stubs: {
        'q-btn': {
          template: '<button @click="$emit(\'click\')"><slot /></button>',
          props: [
            'icon',
            'label',
            'color',
            'loading',
            'disabled',
            'flat',
            'outline',
            'stack',
            'size',
            'no-caps',
          ],
          emits: ['click'],
        },
        'q-page-sticky': {
          template: '<div class="page-sticky"><slot /></div>',
          props: ['position', 'expand', 'offset'],
        },
      },
    },
  })
}

describe('ActionBar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('emits action-clicked and runs the handler when the main action is clicked', async () => {
    const wrapper = renderComponent({ actions: createMockActions() })

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('action-clicked')).toEqual([['save']])
    expect(mockHandler).toHaveBeenCalledOnce()
  })

  it('skips hidden actions when choosing the main action', async () => {
    const [save, , hidden] = createMockActions()
    const wrapper = renderComponent({ actions: [hidden!, save!] })

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('action-clicked')).toEqual([['save']])
  })

  it('should not render anything when visible prop is false', () => {
    const wrapper = renderComponent({
      actions: createMockActions(),
      visible: false,
    })
    const buttons = wrapper.findAll('button')
    expect(buttons.length).toBe(0)
  })

  it('should not render when no visible actions', () => {
    const wrapper = renderComponent({
      actions: [
        {
          key: 'hidden',
          icon: 'eva-eye-off-outline',
          label: 'Hidden',
          color: 'grey',
          visible: false,
          handler: mockHandler,
        },
      ],
    })
    const buttons = wrapper.findAll('button')
    expect(buttons.length).toBe(0)
  })
})
