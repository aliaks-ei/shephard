import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useTemplateItems } from './useTemplateItems'
import type { TemplateWithItems } from 'src/api'
import type { TemplateItemUI } from 'src/types'
import { setupTestingPinia } from 'test/helpers/pinia-mocks'
import { createMockCategories, createMockTemplateWithItems } from 'test/fixtures'

const { mockGetCategoryById } = vi.hoisted(() => ({
  mockGetCategoryById: vi.fn(),
}))

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: () => ({
    categories: { value: [] },
    getCategoryById: mockGetCategoryById,
  }),
}))

describe('useTemplateItems', () => {
  const mockCategories = createMockCategories(3)

  beforeEach(() => {
    setupTestingPinia()
    mockGetCategoryById.mockImplementation((id: string) => mockCategories.find((c) => c.id === id))
  })

  it('should initialize with empty state', () => {
    const composable = useTemplateItems()

    expect(composable.templateItems.value).toEqual([])
    expect(composable.totalAmount.value).toBe(0)
    expect(composable.hasValidItems.value).toBe(false)
    expect(composable.hasDuplicateItems.value).toBe(false)
    expect(composable.isValidForSave.value).toBe(false)
    expect(composable.categoryGroups.value).toEqual([])
  })

  describe('addTemplateItem', () => {
    it('should add a new template item', () => {
      const composable = useTemplateItems()
      const category = mockCategories[0]!

      composable.addTemplateItem(category.id, category.color)

      expect(composable.templateItems.value).toHaveLength(1)
      const addedItem = composable.templateItems.value[0]
      expect(addedItem).toMatchObject({
        name: '',
        categoryId: category.id,
        amount: 0,
        color: category.color,
      })
      expect(addedItem?.id).toMatch(/^temp_/)
    })

    it('should add multiple items', () => {
      const composable = useTemplateItems()

      composable.addTemplateItem(mockCategories[0]!.id, mockCategories[0]!.color)
      composable.addTemplateItem(mockCategories[1]!.id, mockCategories[1]!.color)

      expect(composable.templateItems.value).toHaveLength(2)
      expect(composable.templateItems.value[0]?.categoryId).toBe(mockCategories[0]!.id)
      expect(composable.templateItems.value[1]?.categoryId).toBe(mockCategories[1]!.id)
    })
  })

  describe('updateTemplateItem', () => {
    it('should update an existing item with partial data', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      const itemId = composable.templateItems.value[0]?.id

      if (!itemId) throw new Error('Item ID not found')

      composable.updateTemplateItem(itemId, {
        name: 'Lunch',
        amount: 15.5,
      })

      const updatedItem = composable.templateItems.value[0]
      expect(updatedItem).toMatchObject({
        id: itemId,
        name: 'Lunch',
        categoryId: 'cat1',
        amount: 15.5,
        color: '#FF5722',
      })
    })

    it('should update an item with complete data', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      const itemId = composable.templateItems.value[0]?.id

      if (!itemId) throw new Error('Item ID not found')

      const newItem: TemplateItemUI = {
        id: itemId,
        name: 'Bus ticket',
        categoryId: 'cat2',
        amount: 3.5,
        color: '#2196F3',
        isFixedPayment: true,
      }

      composable.updateTemplateItem(itemId, newItem)

      expect(composable.templateItems.value[0]).toEqual(newItem)
    })

    it('should not update non-existent item', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      const originalItem = { ...composable.templateItems.value[0]! }

      composable.updateTemplateItem('non-existent-id', { name: 'Test' })

      expect(composable.templateItems.value[0]).toEqual(originalItem)
    })
  })

  describe('removeTemplateItem', () => {
    it('should remove an existing item', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')
      const itemId = composable.templateItems.value[0]?.id

      if (!itemId) throw new Error('Item ID not found')

      composable.removeTemplateItem(itemId)

      expect(composable.templateItems.value).toHaveLength(1)
      expect(composable.templateItems.value[0]?.categoryId).toBe('cat2')
    })

    it('should not affect array when removing non-existent item', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      const originalLength = composable.templateItems.value.length

      composable.removeTemplateItem('non-existent-id')

      expect(composable.templateItems.value).toHaveLength(originalLength)
    })
  })

  describe('totalAmount', () => {
    it('should calculate total amount correctly', async () => {
      const composable = useTemplateItems()

      expect(composable.totalAmount.value).toBe(0)

      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')

      const itemId1 = composable.templateItems.value[0]?.id
      const itemId2 = composable.templateItems.value[1]?.id

      if (!itemId1 || !itemId2) throw new Error('Item IDs not found')

      composable.updateTemplateItem(itemId1, { amount: 10.5 })
      composable.updateTemplateItem(itemId2, { amount: 25.75 })

      await nextTick()
      expect(composable.totalAmount.value).toBe(36.25)
    })

    it('should update when items are removed', async () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      const itemId = composable.templateItems.value[0]?.id

      if (!itemId) throw new Error('Item ID not found')

      composable.updateTemplateItem(itemId, { amount: 15.0 })
      await nextTick()
      expect(composable.totalAmount.value).toBe(15.0)

      composable.removeTemplateItem(itemId)
      await nextTick()
      expect(composable.totalAmount.value).toBe(0)
    })
  })

  const withItems = async (items: Array<{ categoryId: string } & Partial<TemplateItemUI>>) => {
    const composable = useTemplateItems()
    items.forEach(({ categoryId }) => composable.addTemplateItem(categoryId, '#FF5722'))
    items.forEach(({ categoryId: _categoryId, ...updates }, index) => {
      composable.updateTemplateItem(composable.templateItems.value[index]!.id, updates)
    })
    await nextTick()
    return composable
  }

  describe('hasValidItems', () => {
    it.each([
      { name: 'empty name', item: { categoryId: 'cat1', name: '', amount: 10 }, valid: false },
      {
        name: 'whitespace name',
        item: { categoryId: 'cat1', name: '   ', amount: 10 },
        valid: false,
      },
      {
        name: 'missing category',
        item: { categoryId: '', name: 'Test', amount: 10 },
        valid: false,
      },
      { name: 'zero amount', item: { categoryId: 'cat1', name: 'Test', amount: 0 }, valid: false },
      {
        name: 'negative amount',
        item: { categoryId: 'cat1', name: 'Test', amount: -5 },
        valid: false,
      },
      {
        name: 'valid item',
        item: { categoryId: 'cat1', name: 'Lunch', amount: 15.5 },
        valid: true,
      },
    ])('is $valid for $name', async ({ item, valid }) => {
      const composable = await withItems([item])

      expect(composable.hasValidItems.value).toBe(valid)
    })
  })

  describe('hasDuplicateItems', () => {
    it.each([
      {
        name: 'unique items',
        names: ['Lunch', 'Bus ticket'],
        categories: ['cat1', 'cat2'],
        duplicate: false,
      },
      {
        name: 'same name and category',
        names: ['Lunch', 'Lunch'],
        categories: ['cat1', 'cat1'],
        duplicate: true,
      },
      {
        name: 'different case',
        names: ['Lunch', 'LUNCH'],
        categories: ['cat1', 'cat1'],
        duplicate: true,
      },
      {
        name: 'surrounding whitespace',
        names: ['Lunch', '  Lunch  '],
        categories: ['cat1', 'cat1'],
        duplicate: true,
      },
      {
        name: 'same name in different categories',
        names: ['Ticket', 'Ticket'],
        categories: ['cat1', 'cat2'],
        duplicate: false,
      },
      { name: 'empty names', names: ['', ''], categories: ['cat1', 'cat1'], duplicate: false },
    ])('is $duplicate for $name', async ({ names, categories, duplicate }) => {
      const composable = await withItems(
        names.map((name, index) => ({ categoryId: categories[index]!, name })),
      )

      expect(composable.hasDuplicateItems.value).toBe(duplicate)
    })
  })

  describe('isValidForSave', () => {
    it.each([
      {
        name: 'duplicates',
        second: { categoryId: 'cat1', name: 'Lunch', amount: 15 },
        valid: false,
      },
      {
        name: 'valid unique items',
        second: { categoryId: 'cat2', name: 'Bus ticket', amount: 3.5 },
        valid: true,
      },
    ])('is $valid with $name', async ({ second, valid }) => {
      const composable = await withItems([
        { categoryId: 'cat1', name: 'Lunch', amount: 10 },
        second,
      ])

      expect(composable.isValidForSave.value).toBe(valid)
    })
  })

  describe('categoryGroups', () => {
    it('should return empty array for no items', () => {
      const composable = useTemplateItems()
      expect(composable.categoryGroups.value).toEqual([])
    })

    it('should group items by category', async () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')

      const itemIds = composable.templateItems.value.map((item) => item.id)

      composable.updateTemplateItem(itemIds[0]!, { name: 'Lunch', amount: 12.5 })
      composable.updateTemplateItem(itemIds[1]!, { name: 'Dinner', amount: 18.0 })
      composable.updateTemplateItem(itemIds[2]!, { name: 'Bus', amount: 3.5 })

      await nextTick()
      const groups = composable.categoryGroups.value

      expect(groups).toHaveLength(2)

      const foodGroup = groups.find((g) => g.categoryId === 'cat1')
      expect(foodGroup).toMatchObject({
        categoryId: 'cat1',
        categoryColor: '#FF5722',
        subtotal: 30.5,
      })
      expect(foodGroup?.items).toHaveLength(2)

      const transportGroup = groups.find((g) => g.categoryId === 'cat2')
      expect(transportGroup).toMatchObject({
        categoryId: 'cat2',
        categoryColor: '#2196F3',
        subtotal: 3.5,
      })
      expect(transportGroup?.items).toHaveLength(1)
    })

    it('should ignore items without categoryId', async () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('', '')

      const itemIds = composable.templateItems.value.map((item) => item.id)

      composable.updateTemplateItem(itemIds[0]!, { name: 'Lunch', amount: 12.5 })
      composable.updateTemplateItem(itemIds[1]!, { name: 'Invalid', amount: 5.0 })

      await nextTick()
      const groups = composable.categoryGroups.value

      expect(groups).toHaveLength(1)
      expect(groups[0]?.categoryId).toBe('cat1')
    })
  })

  describe('getUsedCategoryIds', () => {
    it('should return empty array for no items', () => {
      const composable = useTemplateItems()
      expect(composable.getUsedCategoryIds()).toEqual([])
    })

    it('should return unique category IDs', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')

      const usedIds = composable.getUsedCategoryIds()
      expect(usedIds).toHaveLength(2)
      expect(usedIds).toContain('cat1')
      expect(usedIds).toContain('cat2')
    })

    it('should filter out empty category IDs', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('', '')

      const usedIds = composable.getUsedCategoryIds()
      expect(usedIds).toEqual(['cat1'])
    })
  })

  describe('loadTemplateItems', () => {
    it('should load items from template data', () => {
      const composable = useTemplateItems()
      const mockTemplate = createMockTemplateWithItems(2, {
        template_items: [
          {
            id: 'item1',
            template_id: 'template1',
            name: 'Lunch',
            category_id: mockCategories[0]!.id,
            amount: 12.5,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
          {
            id: 'item2',
            template_id: 'template1',
            name: 'Bus ticket',
            category_id: mockCategories[1]!.id,
            amount: 3.5,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
        ],
      })

      composable.loadTemplateItems(mockTemplate)

      expect(composable.templateItems.value).toHaveLength(2)
      expect(composable.templateItems.value[0]).toMatchObject({
        id: 'item1',
        name: 'Lunch',
        categoryId: mockCategories[0]!.id,
        amount: 12.5,
        color: mockCategories[0]!.color,
      })
      expect(composable.templateItems.value[1]).toMatchObject({
        id: 'item2',
        name: 'Bus ticket',
        categoryId: mockCategories[1]!.id,
        amount: 3.5,
        color: mockCategories[1]!.color,
      })
    })

    it('should handle items with null names', () => {
      const composable = useTemplateItems()

      const mockTemplate: TemplateWithItems = {
        id: 'template1',
        name: 'Test Template',
        owner_id: 'user1',
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
        currency: 'USD',
        duration: 'monthly',
        total: 0,
        template_items: [
          {
            id: 'item1',
            template_id: 'template1',
            name: '',
            category_id: 'cat-1',
            amount: 12.5,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
        ],
      }

      composable.loadTemplateItems(mockTemplate)

      expect(composable.templateItems.value[0]?.name).toBe('')
    })

    it('should skip items with unknown categories', () => {
      const composable = useTemplateItems()

      const mockTemplate: TemplateWithItems = {
        id: 'template1',
        name: 'Test Template',
        owner_id: 'user1',
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
        currency: 'USD',
        duration: 'monthly',
        total: 0,
        template_items: [
          {
            id: 'item1',
            template_id: 'template1',
            name: 'Valid item',
            category_id: 'cat-1',
            amount: 12.5,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
          {
            id: 'item2',
            template_id: 'template1',
            name: 'Invalid item',
            category_id: 'unknown-category',
            amount: 5.0,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
        ],
      }

      composable.loadTemplateItems(mockTemplate)

      expect(composable.templateItems.value).toHaveLength(1)
      expect(composable.templateItems.value[0]?.name).toBe('Valid item')
    })

    it('should replace existing items', () => {
      const composable = useTemplateItems()

      // Add some initial items
      composable.addTemplateItem('cat-1', '#FF5722')
      expect(composable.templateItems.value).toHaveLength(1)

      const mockTemplate: TemplateWithItems = {
        id: 'template1',
        name: 'Test Template',
        owner_id: 'user1',
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
        currency: 'USD',
        duration: 'monthly',
        total: 0,
        template_items: [
          {
            id: 'item1',
            template_id: 'template1',
            name: 'Loaded item',
            category_id: 'cat-2',
            amount: 10.0,
            created_at: '2024-01-01',
            updated_at: '2024-01-01',
            is_fixed_payment: true,
          },
        ],
      }

      composable.loadTemplateItems(mockTemplate)

      expect(composable.templateItems.value).toHaveLength(1)
      expect(composable.templateItems.value[0]?.name).toBe('Loaded item')
      expect(composable.templateItems.value[0]?.categoryId).toBe('cat-2')
    })
  })

  describe('getTemplateItemsForSave', () => {
    it('should return empty array for no items', () => {
      const composable = useTemplateItems()
      expect(composable.getTemplateItemsForSave()).toEqual([])
    })

    it('should filter and format valid items', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')
      composable.addTemplateItem('cat3', '#4CAF50')

      const itemIds = composable.templateItems.value.map((item) => item.id)

      // Valid item
      composable.updateTemplateItem(itemIds[0]!, {
        name: '  Lunch  ', // with whitespace
        amount: 12.5,
      })

      // Invalid item - no name
      composable.updateTemplateItem(itemIds[1]!, {
        name: '',
        amount: 5.0,
      })

      // Invalid item - zero amount
      composable.updateTemplateItem(itemIds[2]!, {
        name: 'Free item',
        amount: 0,
      })

      const result = composable.getTemplateItemsForSave()

      expect(result).toHaveLength(1)
      expect(result[0]).toEqual({
        name: 'Lunch', // trimmed
        category_id: 'cat1',
        amount: 12.5,
        is_fixed_payment: true,
      })
    })

    it('should filter out items without category', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')

      const itemId = composable.templateItems.value[0]?.id

      if (!itemId) throw new Error('Item ID not found')

      composable.updateTemplateItem(itemId, {
        name: 'Test',
        categoryId: '',
        amount: 10,
      })

      const result = composable.getTemplateItemsForSave()
      expect(result).toEqual([])
    })

    it('should handle multiple valid items', () => {
      const composable = useTemplateItems()
      composable.addTemplateItem('cat1', '#FF5722')
      composable.addTemplateItem('cat2', '#2196F3')

      const itemIds = composable.templateItems.value.map((item) => item.id)

      composable.updateTemplateItem(itemIds[0]!, {
        name: 'Lunch',
        amount: 12.5,
      })

      composable.updateTemplateItem(itemIds[1]!, {
        name: 'Bus ticket',
        amount: 3.5,
      })

      const result = composable.getTemplateItemsForSave()

      expect(result).toHaveLength(2)
      expect(result).toEqual([
        {
          name: 'Lunch',
          category_id: 'cat1',
          amount: 12.5,
          is_fixed_payment: true,
        },
        {
          name: 'Bus ticket',
          category_id: 'cat2',
          amount: 3.5,
          is_fixed_payment: true,
        },
      ])
    })
  })
})
