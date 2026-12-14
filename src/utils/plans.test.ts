import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { Plan } from 'src/api/plans'
import {
  calculateEndDate,
  getPlanStatus,
  canEditPlan,
  canAddExpensesToPlan,
  getDaysRemaining,
  getDaysUntilStart,
  getStatusText,
  getStatusColor,
  getStatusIcon,
  formatDateRange,
  getPlanPace,
} from './plans'

describe('plans utils', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-06-15T12:00:00Z'))
  })

  describe('calculateEndDate', () => {
    it('should calculate weekly end date correctly', () => {
      const startDate = new Date('2024-06-01')
      const endDate = calculateEndDate(startDate, 'weekly')
      expect(endDate.toISOString()).toBe(new Date('2024-06-08').toISOString())
    })

    it('should calculate monthly end date correctly', () => {
      const startDate = new Date('2024-06-01')
      const endDate = calculateEndDate(startDate, 'monthly')
      expect(endDate.toISOString()).toBe(new Date('2024-07-01').toISOString())
    })

    it('should calculate yearly end date correctly', () => {
      const startDate = new Date('2024-06-01')
      const endDate = calculateEndDate(startDate, 'yearly')
      expect(endDate.toISOString()).toBe(new Date('2025-06-01').toISOString())
    })

    it('should handle leap year for yearly calculation', () => {
      const startDate = new Date('2024-02-29')
      const endDate = calculateEndDate(startDate, 'yearly')
      expect(endDate.getFullYear()).toBe(2025)
      expect(endDate.getMonth()).toBe(2)
    })

    it('should handle month end dates for monthly calculation', () => {
      const startDate = new Date('2024-01-31')
      const endDate = calculateEndDate(startDate, 'monthly')
      expect(endDate.getDate()).toBeLessThanOrEqual(29)
    })
  })

  // System time is 2024-06-15.
  const createMockPlan = (
    startDate: string,
    endDate: string,
    status: 'active' | 'cancelled' = 'active',
    permissionLevel?: string,
  ): Plan & { permission_level?: string } => ({
    id: 'test-plan',
    name: 'Test Plan',
    start_date: startDate,
    end_date: endDate,
    status,
    owner_id: 'user-1',
    currency: 'USD',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    total: 0,
    template_id: '',
    ...(permissionLevel !== undefined && { permission_level: permissionLevel }),
  })

  const cancelledPlan = createMockPlan('2024-06-10', '2024-06-20', 'cancelled')
  const completedPlan = createMockPlan('2024-05-01', '2024-05-31')
  const pendingPlan = createMockPlan('2024-06-20', '2024-06-30')
  const activePlan = createMockPlan('2024-06-10', '2024-06-20')

  describe('getPlanStatus', () => {
    it.each([
      ['cancelled', cancelledPlan, 'cancelled'],
      ['future', pendingPlan, 'pending'],
      ['current', activePlan, 'active'],
      ['past', completedPlan, 'completed'],
      ['starting today', createMockPlan('2024-06-15', '2024-06-30'), 'active'],
      ['ending today', createMockPlan('2024-06-01', '2024-06-15'), 'active'],
    ] as const)('returns the status for a %s plan', (_name, plan, expected) => {
      expect(getPlanStatus(plan)).toBe(expected)
    })
  })

  describe('status presentation', () => {
    it.each([
      ['cancelled', cancelledPlan, 'red', 'eva-close-circle-outline'],
      ['completed', completedPlan, 'grey', 'eva-checkmark-circle-outline'],
      ['pending', pendingPlan, 'orange', 'eva-clock-outline'],
      ['active', activePlan, 'green', 'eva-play-circle-outline'],
    ] as const)('uses %s color and icon', (_name, plan, color, icon) => {
      expect(getStatusColor(plan)).toBe(color)
      expect(getStatusIcon(plan)).toBe(icon)
    })

    it.each([
      [cancelledPlan, 'Cancelled'],
      [completedPlan, 'Completed'],
      [createMockPlan('2024-06-10', '2024-06-30'), '15 days left'],
      [createMockPlan('2024-06-01', '2024-06-16'), '1 day left'],
      [createMockPlan('2024-06-01', '2024-06-15'), 'Ends today'],
      [pendingPlan, 'Starts in 5 days'],
      [createMockPlan('2024-06-16', '2024-06-30'), 'Starts in 1 day'],
    ])('getStatusText returns "%s"', (plan, expected) => {
      expect(getStatusText(plan)).toBe(expected)
    })
  })

  describe('canEditPlan', () => {
    it.each([
      ['non-owner without permission', activePlan, false, false],
      ['owner of a cancelled plan', cancelledPlan, true, false],
      ['owner of a completed plan', completedPlan, true, false],
      ['owner of an active plan', activePlan, true, true],
      ['owner of a pending plan', pendingPlan, true, true],
      [
        'edit collaborator',
        createMockPlan('2024-06-10', '2024-06-20', 'active', 'edit'),
        false,
        true,
      ],
      [
        'edit collaborator on a cancelled plan',
        createMockPlan('2024-06-10', '2024-06-20', 'cancelled', 'edit'),
        false,
        false,
      ],
      [
        'view collaborator',
        createMockPlan('2024-06-10', '2024-06-20', 'active', 'view'),
        false,
        false,
      ],
    ] as const)('returns %s -> %s', (_name, plan, isOwner, expected) => {
      expect(canEditPlan(plan, isOwner)).toBe(expected)
    })
  })

  describe('canAddExpensesToPlan', () => {
    it.each([
      ['owner of a cancelled plan', cancelledPlan, true, false],
      ['owner of a completed plan', completedPlan, true, false],
      ['owner of an active plan', activePlan, true, true],
      [
        'edit collaborator',
        createMockPlan('2024-06-10', '2024-06-20', 'active', 'edit'),
        false,
        true,
      ],
      [
        'view collaborator',
        createMockPlan('2024-06-10', '2024-06-20', 'active', 'view'),
        false,
        false,
      ],
      ['non-owner without permission', activePlan, false, false],
    ] as const)('returns %s -> %s', (_name, plan, isOwner, expected) => {
      expect(canAddExpensesToPlan(plan, isOwner)).toBe(expected)
    })
  })

  describe('day counters', () => {
    it.each([
      ['pending', pendingPlan, null],
      ['active', createMockPlan('2024-06-01', '2024-06-20'), 5],
      ['ending today', createMockPlan('2024-06-01', '2024-06-15'), 0],
      ['ended yesterday', createMockPlan('2024-06-01', '2024-06-14'), null],
    ] as const)('getDaysRemaining for a %s plan is %s', (_name, plan, expected) => {
      expect(getDaysRemaining(plan)).toBe(expected)
    })

    it.each([
      ['active', activePlan, null],
      ['pending', pendingPlan, 5],
      ['starting today', createMockPlan('2024-06-15', '2024-06-30'), null],
      ['started yesterday', createMockPlan('2024-06-14', '2024-06-20'), null],
    ] as const)('getDaysUntilStart for a %s plan is %s', (_name, plan, expected) => {
      expect(getDaysUntilStart(plan)).toBe(expected)
    })
  })

  describe('formatDateRange', () => {
    it('should format date range correctly', () => {
      const result = formatDateRange('2024-01-15', '2024-02-28')
      expect(result).toBe('15 Jan - 28 Feb 2024')
    })

    it('should handle same month range', () => {
      const result = formatDateRange('2024-06-01', '2024-06-30')
      expect(result).toBe('1 Jun - 30 Jun 2024')
    })

    it('should handle single day', () => {
      const result = formatDateRange('2024-12-25', '2024-12-25')
      expect(result).toBe('25 Dec - 25 Dec 2024')
    })

    it('should handle year boundary', () => {
      const result = formatDateRange('2024-12-15', '2025-01-15')
      expect(result).toBe('15 Dec - 15 Jan 2025')
    })
  })

  describe('getPlanPace', () => {
    // 1–30 June, today is 15 June: 15 of 30 days used, 16 days left including today
    const plan = { status: 'active', start_date: '2024-06-01', end_date: '2024-06-30' } as Plan

    it('splits the remainder over the days left, today included', () => {
      const pace = getPlanPace(plan, 1600, 0)
      expect(pace?.dailyAllowance).toBe(100)
      expect(pace?.daysLeft).toBe(16)
      expect(pace?.elapsedRatio).toBe(0.5)
      expect(pace?.status).toBe('on-track')
    })

    it('reports ahead when the spent share passes the elapsed share', () => {
      expect(getPlanPace(plan, 1000, 600)?.status).toBe('ahead')
    })

    it('reports over and a zero allowance past the budget', () => {
      const pace = getPlanPace(plan, 1000, 1200)
      expect(pace?.status).toBe('over')
      expect(pace?.dailyAllowance).toBe(0)
    })

    it('returns null for plans that are not active or have no budget', () => {
      expect(getPlanPace({ ...plan, end_date: '2024-06-10' }, 1000, 0)).toBeNull()
      expect(getPlanPace(plan, 0, 0)).toBeNull()
    })
  })
})
