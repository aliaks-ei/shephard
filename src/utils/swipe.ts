/**
 * Gesture maths for swipe-to-delete rows (`SwipeRow.vue`, `useSwipeRow`).
 * Offsets are in px and negative when the row moves left; velocities are px/s.
 */
export const SWIPE = {
  slopPx: 10,
  rubberBandConstant: 0.55,
  velocityWindowMs: 100,
  projectionSeconds: 0.15,
  closeVelocity: 350,
  fullSwipeExtraPx: 48,
  fullSwipeRatio: 0.6,
  fullSwipeReleaseExtraPx: 24,
  fullSwipeReleaseRatio: 0.5,
  maxFrameSeconds: 0.034,
} as const

export type SwipeAxis = 'x' | 'y'
export type SwipeRelease = 'open' | 'close' | 'commit'
export type VelocitySample = { time: number; x: number }
export type SpringState = { position: number; velocity: number }

/** Which axis a drag belongs to, or null while it is still inside the slop. */
export function lockSwipeAxis(
  dx: number,
  dy: number,
  slop: number = SWIPE.slopPx,
): SwipeAxis | null {
  if (Math.hypot(dx, dy) < slop) return null
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
}

/** iOS-style resistance: the further past the edge, the less the row follows. */
export function rubberBand(overshoot: number, dimension: number): number {
  if (overshoot <= 0 || dimension <= 0) return 0
  return (1 - 1 / ((overshoot * SWIPE.rubberBandConstant) / dimension + 1)) * dimension
}

/** Rows only open to the left; past the full row width the drag stretches. */
export function clampSwipeOffset(raw: number, width: number): number {
  if (raw >= 0) return 0
  const reach = -raw
  if (reach <= width) return raw
  return -(width + rubberBand(reach - width, width * 0.25))
}

export function fullSwipeThresholds(width: number, actionWidth: number) {
  return {
    arm: Math.max(actionWidth + SWIPE.fullSwipeExtraPx, width * SWIPE.fullSwipeRatio),
    disarm: Math.max(
      actionWidth + SWIPE.fullSwipeReleaseExtraPx,
      width * SWIPE.fullSwipeReleaseRatio,
    ),
  }
}

/** Hysteresis keeps the full-swipe state from flickering at the threshold. */
export function nextFullSwipe(
  isFull: boolean,
  reach: number,
  thresholds: ReturnType<typeof fullSwipeThresholds>,
): boolean {
  return isFull ? reach > thresholds.disarm : reach > thresholds.arm
}

export function estimateVelocity(samples: VelocitySample[]): number {
  const last = samples.at(-1)
  if (!last) return 0
  const first = samples.find((sample) => last.time - sample.time <= SWIPE.velocityWindowMs) ?? last
  const elapsed = last.time - first.time
  return elapsed > 0 ? ((last.x - first.x) / elapsed) * 1000 : 0
}

export function resolveSwipeRelease(input: {
  offset: number
  velocity: number
  actionWidth: number
  isFull: boolean
}): SwipeRelease {
  if (input.isFull) return 'commit'
  if (input.offset >= 0 || input.velocity > SWIPE.closeVelocity) return 'close'
  const projected = input.offset + input.velocity * SWIPE.projectionSeconds
  return -projected > input.actionWidth / 2 ? 'open' : 'close'
}

/** One semi-implicit Euler step of a damped spring, split into sub-steps for stability. */
export function stepSpring(
  state: SpringState,
  target: number,
  dt: number,
  stiffness: number,
  dampingRatio: number,
): SpringState {
  const damping = 2 * Math.sqrt(stiffness) * dampingRatio
  const steps = 4
  let { position, velocity } = state
  for (let i = 0; i < steps; i++) {
    const acceleration = -stiffness * (position - target) - damping * velocity
    velocity += (acceleration * dt) / steps
    position += (velocity * dt) / steps
  }
  return { position, velocity }
}
