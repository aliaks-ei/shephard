import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { describe, it, expect } from 'vitest'
import type { ComponentProps } from 'vue-component-type-helpers'

import PlanCardMenu from './PlanCardMenu.vue'

installQuasarPlugin()

type PlanCardMenuProps = ComponentProps<typeof PlanCardMenu>

const renderPlanCardMenu = (props: PlanCardMenuProps) => {
  return mount(PlanCardMenu, {
    props,
    global: {
      stubs: {
        'q-menu': { template: '<div><slot /></div>' },
        'q-list': { template: '<div><slot /></div>' },
        'q-item': {
          template: '<div class="q-item" role="menuitem" @click="$emit(\'click\')"><slot /></div>',
        },
        'q-item-section': { template: '<div><slot /></div>' },
        'q-item-label': { template: '<div><slot /></div>' },
        'q-icon': { template: '<i />' },
      },
    },
  })
}

describe('PlanCardMenu', () => {
  it.each([
    { planStatus: 'active', lastAction: 'cancel' },
    { planStatus: 'pending', lastAction: 'delete' },
    { planStatus: 'cancelled', lastAction: 'delete' },
  ] as const)(
    'offers export, share and $lastAction to the owner of a $planStatus plan',
    async ({ planStatus, lastAction }) => {
      const wrapper = renderPlanCardMenu({ canEdit: true, canShare: true, planStatus })
      const items = wrapper.findAll('.q-item')
      expect(items).toHaveLength(3)

      for (const [index, event] of ['export', 'share', lastAction].entries()) {
        await items[index]?.trigger('click')
        expect(wrapper.emitted(event)).toBeTruthy()
      }
    },
  )

  it('offers only export when the user cannot edit', () => {
    const wrapper = renderPlanCardMenu({ canEdit: false, canShare: false, planStatus: 'completed' })

    expect(wrapper.findAll('.q-item')).toHaveLength(1)
  })

  it('hides share while retaining edit actions for a collaborator', () => {
    const wrapper = renderPlanCardMenu({ canEdit: true, canShare: false, planStatus: 'active' })

    expect(wrapper.text()).not.toContain('Share plan')
    expect(wrapper.text()).toContain('Cancel plan')
  })
})
