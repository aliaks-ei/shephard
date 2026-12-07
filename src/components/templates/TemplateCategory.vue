<template>
  <ItemCategory
    ref="itemCategoryRef"
    :category-id="categoryId"
    :category-name="categoryName"
    :category-color="categoryColor"
    :category-icon="categoryIcon"
    :items="items"
    :currency="currency"
    :readonly="!!readonly"
    :default-expanded="!!defaultExpanded"
    @add-item="handleAddItem"
  >
    <template #item="{ item, index, setItemRef }">
      <EditableItemRow
        :ref="(el) => setItemRef(el, index)"
        :model-value="item"
        :currency="currency"
        :readonly="!!readonly"
        @update:model-value="
          (updatedItem: TemplateItemUI) => handleUpdateItem(item.id, updatedItem)
        "
        @remove="$emit('remove-item', item.id)"
      />
    </template>
  </ItemCategory>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ItemCategory from 'src/components/shared/ItemCategory.vue'
import EditableItemRow from 'src/components/shared/EditableItemRow.vue'
import type { CurrencyCode } from 'src/utils/currency'
import type { ItemDraft, TemplateItemUI } from 'src/types'

const itemCategoryRef = ref<InstanceType<typeof ItemCategory> | null>(null)

const emit = defineEmits<{
  (e: 'update-item', itemId: string, item: TemplateItemUI): void
  (e: 'remove-item', itemId: string): void
  (e: 'add-item', categoryId: string, categoryColor: string, draft: ItemDraft): void
}>()

interface Props {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  items: TemplateItemUI[]
  currency: CurrencyCode
  readonly?: boolean
  defaultExpanded?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  readonly: false,
  defaultExpanded: false,
})

function handleUpdateItem(itemId: string, updatedItem: TemplateItemUI): void {
  emit('update-item', itemId, updatedItem)
}

function handleAddItem(categoryId: string, _categoryColor: string, draft: ItemDraft): void {
  emit('add-item', categoryId, props.categoryColor, draft)
}

function focusLastItem(): void {
  itemCategoryRef.value?.focusLastItem()
}

function focusFirstInvalidItem(): void {
  itemCategoryRef.value?.focusFirstInvalidItem()
}

defineExpose({
  focusLastItem,
  focusFirstInvalidItem,
})
</script>
