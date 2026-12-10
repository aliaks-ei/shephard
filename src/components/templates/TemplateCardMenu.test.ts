import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import TemplateCardMenu from './TemplateCardMenu.vue'

installQuasarPlugin()

type TemplateCardMenuProps = ComponentProps<typeof TemplateCardMenu>

const renderTemplateCardMenu = (props: TemplateCardMenuProps) => {
  return mount(TemplateCardMenu, {
    props,
    global: {
      stubs: {
        QMenu: {
          template: '<div><slot /></div>',
        },
      },
    },
  })
}

describe('TemplateCardMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('offers export, share and delete to the owner', async () => {
    const wrapper = renderTemplateCardMenu({
      canEdit: true,
      canShare: true,
    })

    const items = wrapper.findAll('.q-item')
    expect(items).toHaveLength(3)
    for (const [index, event] of ['export', 'share', 'delete'].entries()) {
      await items[index]?.trigger('click')
      expect(wrapper.emitted(event)).toBeTruthy()
    }
  })

  it('shows export item even when canEdit is false', () => {
    const wrapper = renderTemplateCardMenu({
      canEdit: false,
      canShare: false,
    })

    expect(wrapper.findAll('.q-item').length).toBe(1)
  })

  it('hides share while retaining delete for a collaborator with edit access', () => {
    const wrapper = renderTemplateCardMenu({
      canEdit: true,
      canShare: false,
    })

    expect(wrapper.text()).not.toContain('Share template')
    expect(wrapper.text()).toContain('Delete template')
  })
})
