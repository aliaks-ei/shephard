import { onBeforeUnmount, onMounted, ref } from 'vue'

// Smaller differences come from browser toolbars, not from the on-screen keyboard.
const MIN_KEYBOARD_INSET_PX = 80

/**
 * Height of the bottom part of the layout viewport that the on-screen keyboard covers,
 * and the height that stays visible. `dvh` does not shrink for the keyboard on iOS, so
 * bottom sheets use these values to keep their inputs and actions on screen.
 */
export function useKeyboardInset() {
  const keyboardInset = ref(0)
  const visibleHeight = ref(0)

  function update() {
    const viewport = window.visualViewport
    if (!viewport) return

    // A pinch zoom also shrinks the visual viewport; that is not a keyboard.
    const covered =
      viewport.scale > 1.01 ? 0 : window.innerHeight - viewport.height - viewport.offsetTop

    keyboardInset.value = covered >= MIN_KEYBOARD_INSET_PX ? Math.round(covered) : 0
    visibleHeight.value = Math.round(viewport.height)
  }

  onMounted(() => {
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
    update()
  })

  onBeforeUnmount(() => {
    window.visualViewport?.removeEventListener('resize', update)
    window.visualViewport?.removeEventListener('scroll', update)
  })

  return { keyboardInset, visibleHeight }
}
