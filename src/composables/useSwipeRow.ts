import { onBeforeUnmount, type Ref } from 'vue'
import { hapticTap } from 'src/utils/haptics'
import {
  SWIPE,
  clampSwipeOffset,
  estimateVelocity,
  fullSwipeThresholds,
  lockSwipeAxis,
  nextFullSwipe,
  resolveSwipeRelease,
  stepSpring,
  type VelocitySample,
} from 'src/utils/swipe'

type SwipeRowOptions = {
  host: Ref<HTMLElement | null>
  /** Width of the resting open state: the action button's slot. */
  actionWidth: number
  render: (offset: number, isFull: boolean) => void
  onCommit: () => void
}

type SpringOptions = {
  stiffness: number
  dampingRatio: number
  until?: (offset: number) => boolean
}

type OpenRow = {
  close: () => void
  contains: (target: Node) => boolean
  isDragging: () => boolean
}

const OPEN_SPRING: SpringOptions = { stiffness: 380, dampingRatio: 0.86 }
const CLOSE_SPRING: SpringOptions = { stiffness: 380, dampingRatio: 1 }
const REDUCED_SPRING: SpringOptions = { stiffness: 900, dampingRatio: 1 }

// One open row app-wide, like iOS: touching anything else closes it.
let openRow: OpenRow | null = null
// The pointerdown that closed a row, so the row it landed on can swallow that tap.
let closingPointerEvent: Event | null = null

function handleOutsidePointerDown(event: PointerEvent) {
  if (!openRow || openRow.contains(event.target as Node)) return
  closingPointerEvent = event
  openRow.close()
}

function handleScroll() {
  if (openRow && !openRow.isDragging()) openRow.close()
}

function setOpenRow(row: OpenRow | null) {
  const previous = openRow
  if (previous === row) return
  openRow = row
  if (!previous) {
    document.addEventListener('pointerdown', handleOutsidePointerDown, true)
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true })
  }
  if (!row) {
    document.removeEventListener('pointerdown', handleOutsidePointerDown, true)
    document.removeEventListener('scroll', handleScroll, true)
    return
  }
  previous?.close()
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Pointer-driven swipe-to-delete with a resting open state and a full swipe.
 * Positions are written through `render` every frame instead of reactive state,
 * so a drag never re-renders the row's content.
 */
export function useSwipeRow(options: SwipeRowOptions) {
  let offset = 0
  let velocity = 0
  let isFull = false
  let phase: 'idle' | 'pending' | 'dragging' = 'idle'
  let pointerId: number | null = null
  let startX = 0
  let startY = 0
  let startOffset = 0
  let width = 0
  let samples: VelocitySample[] = []
  let frame = 0
  let swallowClick = false
  let committed = false

  const row: OpenRow = {
    close: () => close(),
    contains: (target) => options.host.value?.contains(target) ?? false,
    isDragging: () => phase === 'dragging',
  }

  function rowWidth() {
    return options.host.value?.clientWidth ?? 0
  }

  function apply() {
    options.render(offset, isFull)
  }

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  }

  function animateTo(target: number, spring: SpringOptions, done?: () => void) {
    stopAnimation()
    const { stiffness, dampingRatio } = prefersReducedMotion() ? REDUCED_SPRING : spring
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(SWIPE.maxFrameSeconds, (now - last) / 1000)
      last = now
      const next = stepSpring({ position: offset, velocity }, target, dt, stiffness, dampingRatio)
      offset = next.position
      velocity = next.velocity
      const settled = spring.until
        ? spring.until(offset)
        : Math.abs(offset - target) < 0.5 && Math.abs(velocity) < 10
      if (settled && !spring.until) {
        offset = target
        velocity = 0
      }
      apply()
      if (settled) {
        frame = 0
        done?.()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  function open(initialVelocity = 0) {
    setOpenRow(row)
    velocity = initialVelocity
    animateTo(-options.actionWidth, OPEN_SPRING)
  }

  function close(initialVelocity = 0) {
    if (openRow === row) setOpenRow(null)
    isFull = false
    velocity = initialVelocity
    animateTo(0, CLOSE_SPRING)
  }

  function commit(initialVelocity = 0) {
    if (committed) return
    committed = true
    if (openRow === row) setOpenRow(null)
    isFull = true
    const exit = rowWidth()
    velocity = Math.min(initialVelocity, -800)
    animateTo(
      -(exit + 40),
      { stiffness: 320, dampingRatio: 1, until: (value) => value <= -exit },
      options.onCommit,
    )
  }

  function reset() {
    stopAnimation()
    committed = false
    offset = 0
    velocity = 0
    isFull = false
    apply()
  }

  function onPointerDown(event: PointerEvent) {
    if (committed || event.button > 0) return
    const target = event.target as HTMLElement
    const field = target.closest('input, textarea')
    if (target.closest('[data-swipe-action]') || (field && field === document.activeElement)) {
      phase = 'idle'
      return
    }
    swallowClick = event === closingPointerEvent || offset !== 0
    closingPointerEvent = null
    stopAnimation()
    phase = 'pending'
    pointerId = event.pointerId
    startX = event.clientX
    startY = event.clientY
    startOffset = offset
    width = rowWidth()
    samples = [{ time: event.timeStamp, x: event.clientX }]
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerId !== pointerId || phase === 'idle') return
    if (phase === 'pending') {
      const axis = lockSwipeAxis(event.clientX - startX, event.clientY - startY)
      if (!axis) return
      if (axis === 'y') {
        phase = 'idle'
        pointerId = null
        return
      }
      phase = 'dragging'
      // Track from the lock point so the row does not jump by the slop distance
      startX = event.clientX
      swallowClick = true
      try {
        ;(event.currentTarget as HTMLElement | null)?.setPointerCapture(event.pointerId)
      } catch {
        // capture is best-effort; moves still arrive while the pointer stays on the row
      }
      setOpenRow(row)
    }
    event.preventDefault()
    samples.push({ time: event.timeStamp, x: event.clientX })
    if (samples.length > 12) samples.shift()
    offset = clampSwipeOffset(startOffset + event.clientX - startX, width)
    const full = nextFullSwipe(isFull, -offset, fullSwipeThresholds(width, options.actionWidth))
    if (full !== isFull) {
      isFull = full
      hapticTap(8)
    }
    apply()
  }

  function finish(event: PointerEvent, cancelled: boolean) {
    if (event.pointerId !== pointerId) return
    const ended = phase
    phase = 'idle'
    pointerId = null
    // A click, if any, follows this pointerup in the same gesture
    setTimeout(() => {
      swallowClick = false
    }, 100)
    if (ended === 'pending') {
      if (!cancelled && offset !== 0) close()
      return
    }
    if (ended !== 'dragging') return
    const releaseVelocity = cancelled ? 0 : estimateVelocity(samples)
    const outcome = resolveSwipeRelease({
      offset,
      velocity: releaseVelocity,
      actionWidth: options.actionWidth,
      isFull,
    })
    if (outcome === 'commit') commit(releaseVelocity)
    else if (outcome === 'open') open(releaseVelocity)
    else close(releaseVelocity)
  }

  /**
   * Horizontal touch moves stop at the row, so ancestors that swipe on touch
   * (swipeable tab panels) do not act on a row swipe. Vertical moves pass through.
   */
  function onTouchMoveCapture(event: TouchEvent) {
    if (phase === 'dragging') {
      event.stopPropagation()
      return
    }
    const touch = event.touches[0]
    if (phase !== 'pending' || !touch) return
    if (Math.abs(touch.clientX - startX) > Math.abs(touch.clientY - startY)) event.stopPropagation()
  }

  function onClickCapture(event: MouseEvent) {
    if (!swallowClick) return
    swallowClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  onBeforeUnmount(() => {
    stopAnimation()
    if (openRow === row) setOpenRow(null)
  })

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: PointerEvent) => finish(event, false),
    onPointerCancel: (event: PointerEvent) => finish(event, true),
    onClickCapture,
    onTouchMoveCapture,
    commit,
    close,
    reset,
  }
}
