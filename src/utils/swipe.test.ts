import { describe, expect, it } from 'vitest'
import {
  clampSwipeOffset,
  estimateVelocity,
  fullSwipeThresholds,
  lockSwipeAxis,
  nextFullSwipe,
  resolveSwipeRelease,
  rubberBand,
  stepSpring,
} from './swipe'

describe('lockSwipeAxis', () => {
  it('waits inside the slop, then picks the dominant axis', () => {
    expect(lockSwipeAxis(6, 6)).toBeNull()
    expect(lockSwipeAxis(-12, 4)).toBe('x')
    expect(lockSwipeAxis(5, 14)).toBe('y')
    expect(lockSwipeAxis(10, 10)).toBe('y')
  })
})

describe('clampSwipeOffset', () => {
  it('never moves right and follows 1:1 up to the row width', () => {
    expect(clampSwipeOffset(40, 320)).toBe(0)
    expect(clampSwipeOffset(-200, 320)).toBe(-200)
  })

  it('resists past the row width', () => {
    const overshoot = -clampSwipeOffset(-420, 320) - 320
    expect(overshoot).toBeGreaterThan(0)
    expect(overshoot).toBeLessThan(100)
    expect(overshoot).toBeCloseTo(rubberBand(100, 80))
  })
})

describe('full swipe thresholds', () => {
  const thresholds = fullSwipeThresholds(320, 80)

  it('arms at 60% of the row and disarms below 50%', () => {
    expect(thresholds).toEqual({ arm: 192, disarm: 160 })
    expect(nextFullSwipe(false, 180, thresholds)).toBe(false)
    expect(nextFullSwipe(false, 200, thresholds)).toBe(true)
    expect(nextFullSwipe(true, 170, thresholds)).toBe(true)
    expect(nextFullSwipe(true, 150, thresholds)).toBe(false)
  })

  it('keeps the arm point clear of the open state on narrow rows', () => {
    expect(fullSwipeThresholds(150, 80).arm).toBe(128)
  })
})

describe('estimateVelocity', () => {
  it('uses only the last 100 ms of samples', () => {
    const samples = [
      { time: 0, x: 300 },
      { time: 200, x: 290 },
      { time: 250, x: 260 },
      { time: 300, x: 230 },
    ]
    expect(estimateVelocity(samples)).toBe(-600)
    expect(estimateVelocity([{ time: 0, x: 10 }])).toBe(0)
  })
})

describe('resolveSwipeRelease', () => {
  const base = { actionWidth: 80, isFull: false }

  it('commits a full swipe whatever the velocity', () => {
    expect(resolveSwipeRelease({ ...base, offset: -220, velocity: 900, isFull: true })).toBe(
      'commit',
    )
  })

  it('opens past half the action width, or on a flick', () => {
    expect(resolveSwipeRelease({ ...base, offset: -50, velocity: 0 })).toBe('open')
    expect(resolveSwipeRelease({ ...base, offset: -20, velocity: -400 })).toBe('open')
    expect(resolveSwipeRelease({ ...base, offset: -30, velocity: 0 })).toBe('close')
  })

  it('closes when the finger is moving back right', () => {
    expect(resolveSwipeRelease({ ...base, offset: -150, velocity: 500 })).toBe('close')
    expect(resolveSwipeRelease({ ...base, offset: 0, velocity: -50 })).toBe('close')
  })
})

describe('stepSpring', () => {
  it('settles on the target', () => {
    let state = { position: -80, velocity: 0 }
    for (let i = 0; i < 120; i++) state = stepSpring(state, 0, 1 / 60, 380, 1)
    expect(state.position).toBeCloseTo(0, 1)
  })
})
