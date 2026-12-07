import { ref, computed, type Ref } from 'vue'
import { Notify } from 'quasar'

import { useCategoriesQuery } from 'src/queries/categories'
import type { BaseItemUI, BaseCategoryUI, ItemDraft } from 'src/types'

const ITEM_UNDO_TIMEOUT_MS = 4000

export type CategoryGroup<T extends BaseItemUI = BaseItemUI> = BaseCategoryUI & {
  items: T[]
}

export interface ItemsConfig<T extends BaseItemUI> {
  itemsPropertyName: string
  createItemForSave: (item: T) => {
    name: string
    category_id: string
    amount: number
    is_fixed_payment: boolean
  }
}

export type ItemForSave = {
  id?: string
  name: string
  category_id: string
  amount: number
  is_fixed_payment: boolean
}

export function useItemsManager<T extends BaseItemUI>(config: ItemsConfig<T>) {
  const { getCategoryById } = useCategoriesQuery()

  const items: Ref<T[]> = ref([])

  const totalAmount = computed(() => items.value.reduce((total, item) => total + item.amount, 0))
  const hasItems = computed(() => items.value.length > 0)
  const hasValidItems = computed(
    () =>
      hasItems.value &&
      items.value.every((item) => item.name.trim() && item.categoryId && item.amount > 0),
  )

  const hasDuplicateItems = computed(() => {
    const seen = new Set<string>()
    return items.value.some((item) => {
      if (!item.name.trim() || !item.categoryId) return false

      const key = `${item.categoryId}-${item.name.trim().toLowerCase()}`
      if (seen.has(key)) return true

      seen.add(key)

      return false
    })
  })

  const isValidForSave = computed(() => hasValidItems.value && !hasDuplicateItems.value)
  const categoryGroups = computed((): CategoryGroup<T>[] => {
    const groups = new Map<string, CategoryGroup<T>>()

    items.value.forEach((item) => {
      if (!item.categoryId) return

      if (!groups.has(item.categoryId)) {
        groups.set(item.categoryId, {
          categoryId: item.categoryId,
          categoryName: '',
          categoryColor: item.color,
          categoryIcon: '',
          items: [],
          subtotal: 0,
        })
      }

      const group = groups.get(item.categoryId)!
      group.items.push(item)
      group.subtotal += item.amount
    })

    return [...groups.values()]
  })

  function addItem(categoryId: string, categoryColor: string, draft?: ItemDraft): void {
    const newItem = {
      id: `temp_${crypto.randomUUID()}`,
      name: draft?.name ?? '',
      categoryId,
      amount: draft?.amount ?? 0,
      color: categoryColor,
      isFixedPayment: true,
    } as T

    items.value.push(newItem)
  }

  function getUsedCategoryIds(): string[] {
    return [...new Set(items.value.map((item) => item.categoryId).filter(Boolean))]
  }

  function updateItem(itemId: string, updates: Partial<T> | T): void {
    const itemIndex = items.value.findIndex((item) => item.id === itemId)
    if (itemIndex === -1) return

    const currentItem = items.value[itemIndex]
    if (!currentItem) return

    items.value[itemIndex] = {
      id: currentItem.id,
      name: updates.name ?? currentItem.name,
      categoryId: updates.categoryId ?? currentItem.categoryId,
      amount: updates.amount ?? currentItem.amount,
      color: updates.color ?? currentItem.color,
      isFixedPayment: updates.isFixedPayment ?? currentItem.isFixedPayment,
    } as T
  }

  function removeItem(itemId: string): { item: T; index: number } | null {
    const index = items.value.findIndex((item) => item.id === itemId)
    const item = items.value[index]
    if (!item) return null

    items.value = items.value.filter((entry) => entry.id !== itemId)
    return { item, index }
  }

  function restoreItem(item: T, index: number): void {
    if (items.value.some((entry) => entry.id === item.id)) return

    const nextItems = [...items.value]
    nextItems.splice(Math.min(index, nextItems.length), 0, item)
    items.value = nextItems
  }

  // Unsaved edits only: Undo puts the item back in its place, nothing is sent to the server
  function removeItemWithUndo(itemId: string): void {
    const removed = removeItem(itemId)
    if (!removed) return

    const itemName = removed.item.name.trim()
    Notify.create({
      message: itemName ? `"${itemName}" deleted` : 'Item deleted',
      icon: 'eva-trash-2-outline',
      timeout: ITEM_UNDO_TIMEOUT_MS,
      actions: [
        {
          label: 'Undo',
          noCaps: true,
          handler: () => restoreItem(removed.item, removed.index),
        },
      ],
    })
  }

  function loadItemsFromEntity<E extends Record<string, unknown>>(entity: E): void {
    const entityItems = entity[config.itemsPropertyName] as Array<{
      id: string
      name: string
      category_id: string
      amount: number
      is_fixed_payment?: boolean
    }>

    const loadedItems: T[] = []
    for (const item of entityItems) {
      const category = getCategoryById(item.category_id)

      if (category) {
        loadedItems.push({
          id: item.id,
          name: item.name || '',
          categoryId: item.category_id,
          amount: item.amount,
          color: category.color || '',
          isFixedPayment: item.is_fixed_payment ?? true,
        } as T)
      }
    }

    items.value = [...loadedItems]
  }

  function loadItemsFromTemplate(
    templateItems: {
      id: string
      name: string
      category_id: string
      amount: number
      is_fixed_payment?: boolean
    }[],
  ): void {
    const loadedItems: T[] = []
    for (const item of templateItems) {
      const category = getCategoryById(item.category_id)

      if (category) {
        loadedItems.push({
          id: `temp_${crypto.randomUUID()}`,
          name: item.name || '',
          categoryId: item.category_id,
          amount: item.amount,
          color: category.color || '',
          isFixedPayment: item.is_fixed_payment ?? true,
        } as T)
      }
    }

    items.value = [...loadedItems]
  }

  function getItemsForSave(): ItemForSave[] {
    return items.value
      .filter((item) => item.name.trim() && item.categoryId && item.amount > 0)
      .map((item) => {
        const baseItem = config.createItemForSave(item)
        const isExistingItem = !item.id.startsWith('temp_')
        return isExistingItem ? { id: item.id, ...baseItem } : baseItem
      })
  }

  function clearItems(): void {
    items.value = []
  }

  return {
    items,
    totalAmount,
    hasItems,
    hasValidItems,
    hasDuplicateItems,
    isValidForSave,
    categoryGroups,
    addItem,
    updateItem,
    removeItem,
    restoreItem,
    removeItemWithUndo,
    loadItemsFromEntity,
    loadItemsFromTemplate,
    getItemsForSave,
    getUsedCategoryIds,
    clearItems,
  }
}
