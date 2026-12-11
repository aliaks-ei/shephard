import { defineComponent, h, ref, withDirectives } from 'vue'
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { tabPill } from './tab-pill'

// A stand-in for QTabs: it re-renders its own class list, as QTabs does
const FakeTabs = defineComponent({
  setup(_, { expose }) {
    const scrollable = ref(false)
    expose({ scrollable })
    return () =>
      withDirectives(
        h('div', { class: ['q-tabs', scrollable.value ? 'q-tabs--scrollable' : ''] }, [
          h('div', { class: 'q-tabs__content' }, [
            h('div', { class: 'q-tab q-tab--active' }),
            h('div', { class: 'q-tab' }),
          ]),
        ]),
        [[tabPill]],
      )
  },
})

it('keeps the pill out of the tab content and marks the tabs with an attribute', async () => {
  const wrapper = mount(FakeTabs)
  const tabs = wrapper.element as HTMLElement

  // QTabs sums the content children to decide whether to scroll
  expect(tabs.querySelector('.q-tabs__content > .tab-pill')).toBeNull()
  expect(tabs.querySelector(':scope > .tab-pill')).not.toBeNull()

  // The marker survives a re-render of the class list
  ;(wrapper.vm as unknown as { scrollable: boolean }).scrollable = true
  await wrapper.vm.$nextTick()
  expect(tabs.hasAttribute('data-tab-pill')).toBe(true)

  wrapper.unmount()
  expect(tabs.hasAttribute('data-tab-pill')).toBe(false)
  expect(tabs.querySelector('.tab-pill')).toBeNull()
})
