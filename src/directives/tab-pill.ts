import type { Directive } from 'vue'

type PillState = {
  pill: HTMLElement
  content: HTMLElement
  mutationObserver: MutationObserver
  resizeObserver: ResizeObserver | null
  onScroll: () => void
  frame: number
}

const states = new WeakMap<HTMLElement, PillState>()

function positionPill(tabs: HTMLElement, pill: HTMLElement) {
  const active = tabs.querySelector<HTMLElement>('.q-tab--active')

  if (!active) {
    pill.style.opacity = '0'
    return
  }

  // The pill is positioned against the padding box of the tabs root
  const tabsRect = tabs.getBoundingClientRect()
  const activeRect = active.getBoundingClientRect()

  pill.style.opacity = '1'
  pill.style.width = `${activeRect.width}px`
  pill.style.height = `${activeRect.height}px`
  pill.style.transform = `translate(${activeRect.left - tabsRect.left - tabs.clientLeft}px, ${activeRect.top - tabsRect.top - tabs.clientTop}px)`
}

function schedule(tabs: HTMLElement) {
  const state = states.get(tabs)
  if (!state) return
  cancelAnimationFrame(state.frame)
  state.frame = requestAnimationFrame(() => positionPill(tabs, state.pill))
}

/**
 * `v-tab-pill` on a `<q-tabs>`: replaces the per-tab active background with one
 * pill that slides between tabs (segmented-control behaviour).
 *
 * The pill sits in the tabs root, not in `.q-tabs__content`: QTabs sums the widths of
 * the content children to decide whether to scroll, and a pill there would count twice.
 */
export const tabPill: Directive<HTMLElement> = {
  mounted(tabs) {
    const content = tabs.querySelector<HTMLElement>('.q-tabs__content')
    if (!content) return

    const pill = document.createElement('div')
    pill.className = 'tab-pill'
    pill.setAttribute('aria-hidden', 'true')
    tabs.prepend(pill)
    // A data attribute, not a class: QTabs re-renders its class list and would drop a class
    tabs.setAttribute('data-tab-pill', '')

    const mutationObserver = new MutationObserver(() => schedule(tabs))
    mutationObserver.observe(content, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
    })

    const resizeObserver =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => schedule(tabs))
    resizeObserver?.observe(tabs)

    const onScroll = () => schedule(tabs)
    content.addEventListener('scroll', onScroll, { passive: true })

    states.set(tabs, { pill, content, mutationObserver, resizeObserver, onScroll, frame: 0 })

    positionPill(tabs, pill)
    requestAnimationFrame(() => pill.classList.add('tab-pill--ready'))
  },
  updated(tabs) {
    schedule(tabs)
  },
  unmounted(tabs) {
    const state = states.get(tabs)
    if (!state) return
    cancelAnimationFrame(state.frame)
    state.mutationObserver.disconnect()
    state.resizeObserver?.disconnect()
    state.content.removeEventListener('scroll', state.onScroll)
    state.pill.remove()
    tabs.removeAttribute('data-tab-pill')
    states.delete(tabs)
  },
}
