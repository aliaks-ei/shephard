import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useKeyboardInset } from './useKeyboardInset'

type ViewportState = { height: number; offsetTop: number; scale: number }

function stubViewport(state: ViewportState) {
  const listeners = new Map<string, () => void>()
  const viewport = {
    ...state,
    addEventListener: vi.fn((event: string, handler: () => void) => listeners.set(event, handler)),
    removeEventListener: vi.fn((event: string) => listeners.delete(event)),
  }
  vi.stubGlobal('visualViewport', viewport)
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })

  return {
    viewport,
    resize(next: Partial<ViewportState>) {
      Object.assign(viewport, next)
      listeners.get('resize')?.()
    },
  }
}

function mountComposable() {
  let result!: ReturnType<typeof useKeyboardInset>
  const wrapper = mount(
    defineComponent({
      setup() {
        result = useKeyboardInset()
        return () => h('div')
      },
    }),
  )
  return { wrapper, result }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useKeyboardInset', () => {
  it('reports the height the keyboard covers and the visible height', () => {
    const viewport = stubViewport({ height: 800, offsetTop: 0, scale: 1 })
    const { result } = mountComposable()

    expect(result.keyboardInset.value).toBe(0)

    viewport.resize({ height: 450, offsetTop: 20 })

    expect(result.keyboardInset.value).toBe(330)
    expect(result.visibleHeight.value).toBe(450)
  })

  it('ignores small changes from browser toolbars', () => {
    const viewport = stubViewport({ height: 800, offsetTop: 0, scale: 1 })
    const { result } = mountComposable()

    viewport.resize({ height: 750 })

    expect(result.keyboardInset.value).toBe(0)
  })

  it('ignores pinch zoom', () => {
    const viewport = stubViewport({ height: 800, offsetTop: 0, scale: 1 })
    const { result } = mountComposable()

    viewport.resize({ height: 400, scale: 2 })

    expect(result.keyboardInset.value).toBe(0)
  })

  it('removes its listeners on unmount', () => {
    const { viewport } = stubViewport({ height: 800, offsetTop: 0, scale: 1 })
    const { wrapper } = mountComposable()

    wrapper.unmount()

    expect(viewport.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(viewport.removeEventListener).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})
