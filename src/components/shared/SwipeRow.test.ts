import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import SwipeRow from './SwipeRow.vue'

installQuasarPlugin()

const ROW_WIDTH = 320

const wrappers: VueWrapper[] = []

function renderRow() {
  const onRowClick = vi.fn()
  const wrapper = mount(SwipeRow, {
    attachTo: document.body,
    slots: { default: '<div class="row-content">Coffee</div>' },
  })
  wrapper.find('.row-content').element.addEventListener('click', onRowClick)
  wrappers.push(wrapper)
  return { wrapper, onRowClick }
}

function pointer(type: string, clientX: number, clientY = 20) {
  return new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX, clientY })
}

/** Drag from x=300 through each point in turn, then release. */
async function drag(wrapper: VueWrapper, points: number[]) {
  const host = wrapper.find('.swipe-row__host').element
  wrapper.find('.row-content').element.dispatchEvent(pointer('pointerdown', 300))
  for (const x of points) {
    vi.advanceTimersByTime(16)
    host.dispatchEvent(pointer('pointermove', x))
  }
  host.dispatchEvent(pointer('pointerup', points.at(-1) ?? 300))
  await vi.advanceTimersByTimeAsync(1200)
}

function contentOffset(wrapper: VueWrapper) {
  const transform = (wrapper.find('.swipe-row__content').element as HTMLElement).style.transform
  return Number(/translate3d\((-?[\d.]+)px/.exec(transform)?.[1] ?? 0)
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(ROW_WIDTH)
})

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('SwipeRow', () => {
  it('rests open after a short swipe and closes on the next tap without clicking the row', async () => {
    const { wrapper, onRowClick } = renderRow()

    await drag(wrapper, [285, 260, 240, 230])
    expect(contentOffset(wrapper)).toBe(-80)

    const content = wrapper.find('.row-content').element
    content.dispatchEvent(pointer('pointerdown', 150))
    wrapper.find('.swipe-row__host').element.dispatchEvent(pointer('pointerup', 150))
    content.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(1200)

    expect(contentOffset(wrapper)).toBe(0)
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it('does not delete when the finger comes back after a full swipe', async () => {
    const { wrapper } = renderRow()

    await drag(wrapper, [280, 200, 100, 60, 150, 250, 320])

    expect(contentOffset(wrapper)).toBe(0)
    expect(wrapper.emitted('action')).toBeUndefined()
    expect((wrapper.find('.swipe-row__track').element as HTMLElement).style.visibility).toBe(
      'hidden',
    )
  })

  it('collapses and emits action after a full swipe', async () => {
    const { wrapper } = renderRow()

    await drag(wrapper, [280, 220, 160, 100, 60])

    expect(wrapper.classes()).toContain('swipe-row--collapsed')
    expect(wrapper.emitted('action')).toHaveLength(1)
  })

  it('emits action when the open action button is tapped', async () => {
    const { wrapper } = renderRow()

    await drag(wrapper, [285, 260, 240, 230])
    await wrapper.find('[data-swipe-action]').trigger('click')
    await vi.advanceTimersByTimeAsync(1200)

    expect(wrapper.emitted('action')).toHaveLength(1)
  })

  it('keeps only one row open', async () => {
    const first = renderRow().wrapper
    const second = renderRow().wrapper

    await drag(first, [285, 260, 240, 230])
    await drag(second, [285, 260, 240, 230])

    expect(contentOffset(first)).toBe(0)
    expect(contentOffset(second)).toBe(-80)
  })

  it('leaves vertical drags to the page', async () => {
    const { wrapper } = renderRow()
    const host = wrapper.find('.swipe-row__host').element

    wrapper.find('.row-content').element.dispatchEvent(pointer('pointerdown', 300, 20))
    host.dispatchEvent(pointer('pointermove', 296, 60))
    host.dispatchEvent(pointer('pointermove', 200, 90))
    host.dispatchEvent(pointer('pointerup', 200, 90))
    await vi.advanceTimersByTimeAsync(600)

    expect(contentOffset(wrapper)).toBe(0)
  })
})
