import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useNonce } from './useNonce'
import type { NonceResult, NonceData } from 'src/utils/nonce'

vi.mock('src/utils/nonce', () => ({
  generateSecureNonce: vi.fn(),
  createTimestampedNonce: vi.fn(),
  isNonceValid: vi.fn(),
}))

const mockGenerateSecureNonce = vi.mocked(await import('src/utils/nonce')).generateSecureNonce
const mockCreateTimestampedNonce = vi.mocked(await import('src/utils/nonce')).createTimestampedNonce
const mockIsNonceValid = vi.mocked(await import('src/utils/nonce')).isNonceValid

describe('useNonce', () => {
  const mockNonceResult: NonceResult = {
    nonce: 'test-nonce-123',
    hashedNonce: 'test-hashed-nonce-456',
  }

  const mockNonceData: NonceData = {
    ...mockNonceResult,
    createdAt: Date.now(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    const { resetNonce } = useNonce()
    resetNonce()

    mockGenerateSecureNonce.mockResolvedValue(mockNonceResult)
    mockCreateTimestampedNonce.mockReturnValue(mockNonceData)
    mockIsNonceValid.mockReturnValue(true)
  })

  it('generates a nonce, exposes it, and clears it on reset', async () => {
    const { currentNonce, hashedNonce, isNonceReady, generateNonce, resetNonce } = useNonce()

    expect(currentNonce.value).toBeNull()
    expect(hashedNonce.value).toBe('')
    expect(isNonceReady.value).toBe(false)

    const result = await generateNonce()

    expect(mockCreateTimestampedNonce).toHaveBeenCalledWith(mockNonceResult)
    expect(result).toEqual(mockNonceData)
    expect(currentNonce.value).toEqual(mockNonceData)
    expect(hashedNonce.value).toBe(mockNonceData.hashedNonce)
    expect(isNonceReady.value).toBe(true)

    resetNonce()

    expect(currentNonce.value).toBeNull()
    expect(hashedNonce.value).toBe('')
    expect(isNonceReady.value).toBe(false)
  })

  it.each([
    { name: 'has no hashed nonce', hashedNonce: '', valid: true },
    { name: 'is expired', hashedNonce: mockNonceData.hashedNonce, valid: false },
  ])('is not ready when the nonce $name', async ({ hashedNonce, valid }) => {
    const { isNonceReady, generateNonce } = useNonce()
    mockCreateTimestampedNonce.mockReturnValueOnce({ ...mockNonceData, hashedNonce })
    mockIsNonceValid.mockReturnValue(valid)

    await generateNonce()

    expect(isNonceReady.value).toBe(false)
  })

  it('propagates errors from nonce generation', async () => {
    const { generateNonce } = useNonce()
    mockGenerateSecureNonce.mockRejectedValueOnce(new Error('Nonce generation failed'))
    mockCreateTimestampedNonce.mockImplementationOnce(() => {
      throw new Error('Timestamp creation failed')
    })

    await expect(generateNonce()).rejects.toThrow('Nonce generation failed')
    await expect(generateNonce()).rejects.toThrow('Timestamp creation failed')
  })

  it('shares state between instances', async () => {
    const instance1 = useNonce()
    const instance2 = useNonce()

    await instance1.generateNonce()
    expect(instance2.currentNonce.value).toEqual(mockNonceData)
    expect(instance2.isNonceReady.value).toBe(true)

    instance1.resetNonce()
    expect(instance2.currentNonce.value).toBeNull()
  })

  describe('ensureFreshNonce', () => {
    it('generates a nonce when none exists', async () => {
      const result = await useNonce().ensureFreshNonce()

      expect(mockGenerateSecureNonce).toHaveBeenCalledOnce()
      expect(result).toEqual(mockNonceData)
    })

    it('reuses a valid nonce across calls', async () => {
      const { ensureFreshNonce, generateNonce } = useNonce()
      await generateNonce()
      vi.clearAllMocks()

      expect(await ensureFreshNonce()).toEqual(mockNonceData)
      expect(await ensureFreshNonce()).toEqual(mockNonceData)
      expect(mockGenerateSecureNonce).not.toHaveBeenCalled()
    })

    it('regenerates an expired nonce', async () => {
      const { ensureFreshNonce, generateNonce } = useNonce()
      await generateNonce()
      mockIsNonceValid.mockReturnValue(false)
      const newNonceData = { ...mockNonceData, nonce: 'new-nonce' }
      mockCreateTimestampedNonce.mockReturnValue(newNonceData)
      mockGenerateSecureNonce.mockClear()

      expect(await ensureFreshNonce()).toEqual(newNonceData)
      expect(mockGenerateSecureNonce).toHaveBeenCalledOnce()
    })

    it('propagates generation errors', async () => {
      mockGenerateSecureNonce.mockRejectedValueOnce(new Error('Generation failed'))

      await expect(useNonce().ensureFreshNonce()).rejects.toThrow('Generation failed')
    })
  })
})
