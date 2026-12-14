<template>
  <div>
    <q-input
      v-if="planItems.length && !isLoading"
      v-model="search"
      outlined
      dense
      clearable
      placeholder="Search unpaid items"
      aria-label="Search unpaid items"
      class="q-mb-md"
    >
      <template #prepend><q-icon name="eva-search-outline" /></template>
    </q-input>
    <div
      v-if="isLoading"
      class="q-gutter-sm"
    >
      <!-- Skeleton for expansion items -->
      <div
        v-for="i in 2"
        :key="i"
        class="q-mb-sm"
      >
        <q-card
          :bordered="$q.dark.isActive"
          class="shadow-1"
        >
          <q-card-section class="q-pb-none">
            <div class="row items-center q-gutter-md">
              <q-skeleton
                type="QAvatar"
                size="40px"
              />
              <div class="col">
                <q-skeleton
                  type="text"
                  width="120px"
                  height="16px"
                  class="q-mb-xs"
                />
                <q-skeleton
                  type="text"
                  width="80px"
                  height="12px"
                />
              </div>
              <q-skeleton
                type="rect"
                width="24px"
                height="24px"
              />
            </div>
          </q-card-section>

          <q-card-section class="q-pt-sm">
            <!-- Skeleton for items -->
            <div
              v-for="j in 2"
              :key="j"
              class="row items-center q-gutter-md q-py-sm"
            >
              <q-skeleton type="QCheckbox" />
              <div class="col">
                <q-skeleton
                  type="text"
                  width="60%"
                  height="16px"
                  class="q-mb-xs"
                />
                <q-skeleton
                  type="text"
                  width="40%"
                  height="12px"
                />
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <div v-else-if="categoryGroups.length === 0">
      <q-banner
        dense
        rounded
        class="themed-muted-banner"
      >
        <template #avatar>
          <q-icon
            name="eva-info-outline"
            size="sm"
          />
        </template>
        {{ search ? 'No matching fixed items.' : 'No unpaid fixed items in this plan.' }}
      </q-banner>
    </div>

    <div
      v-else
      class="q-gutter-sm"
    >
      <q-card
        v-for="group in categoryGroups"
        :key="group.categoryId"
        :bordered="$q.dark.isActive"
        class="q-mb-sm shadow-1"
      >
        <q-expansion-item
          :duration="MOTION_MS.base"
          :default-opened="true"
          expand-icon="eva-chevron-down-outline"
        >
          <template #header>
            <q-item-section
              class="min-w-auto"
              avatar
            >
              <CategoryIcon
                :color="group.categoryColor"
                :icon="group.categoryIcon || 'eva-folder-outline'"
                size="sm"
              />
            </q-item-section>

            <q-item-section>
              <q-item-label class="text-weight-medium">
                {{ group.categoryName }}
              </q-item-label>
              <q-item-label caption>
                {{ group.availableItems.length }}
                {{ group.availableItems.length === 1 ? 'item' : 'items' }} available
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center q-gutter-xs">
                <div
                  v-if="group.selectedCount > 0"
                  class="text-caption text-weight-medium text-primary"
                >
                  {{ group.selectedCount }} selected
                </div>
              </div>
            </q-item-section>
          </template>

          <q-card-section class="q-pt-none q-pb-sm">
            <q-list>
              <q-item
                v-for="item in group.availableItems"
                :key="item.id"
                clickable
                class="q-py-sm q-px-xs"
                @click="toggleItemSelection(item)"
              >
                <q-item-section
                  class="min-w-auto"
                  avatar
                >
                  <q-checkbox
                    :aria-label="item.name"
                    :model-value="isItemSelected(item.id)"
                    color="primary"
                    dense
                    @update:model-value="(val) => toggleItemSelection(item, val)"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ item.name }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-item-label class="text-amount text-weight-bold">
                    {{ format(item.amount, currency) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-expansion-item>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MOTION_MS } from 'src/utils/motion'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import { useCategoryHelpers } from 'src/composables/useCategoryHelpers'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import type { PlanItem } from 'src/api/plans'

type CategoryGroup = {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  availableItems: PlanItem[]
  selectedCount: number
}

const props = defineProps<{
  planItems: PlanItem[]
  currency: CurrencyCode
  isLoading?: boolean
  selectedCategoryId?: string | null
  selectedItems?: PlanItem[]
}>()

const { format } = useMoneyFormat()

const emit = defineEmits<{
  'item-selected': [items: PlanItem[]]
  'selection-changed': [items: PlanItem[]]
}>()

const { getCategoryById } = useCategoryHelpers()

const search = ref<string | null>('')
const localSelection = ref(new Set<string>())
const selectedItemIds = computed(() =>
  props.selectedItems ? new Set(props.selectedItems.map((item) => item.id)) : localSelection.value,
)

const categoryGroups = computed((): CategoryGroup[] => {
  const groups = new Map<string, CategoryGroup>()

  for (const item of props.planItems) {
    if (!groups.has(item.category_id)) {
      const category = getCategoryById(item.category_id)
      if (!category) continue

      groups.set(item.category_id, {
        categoryId: item.category_id,
        categoryName: category.name,
        categoryColor: category.color || 'grey',
        categoryIcon: category.icon || 'pricetags-outline',
        availableItems: [],
        selectedCount: 0,
      })
    }

    const group = groups.get(item.category_id)!
    group.availableItems.push(item)
  }

  const term = search.value?.trim().toLowerCase()
  if (term) {
    for (const group of groups.values()) {
      group.availableItems = group.availableItems.filter(
        (item) =>
          item.name.toLowerCase().includes(term) || group.categoryName.toLowerCase().includes(term),
      )
      if (!group.availableItems.length) groups.delete(group.categoryId)
    }
  }

  // Update selected counts
  for (const group of groups.values()) {
    group.selectedCount = group.availableItems.filter((item) =>
      selectedItemIds.value.has(item.id),
    ).length
  }

  // Sort groups - prioritize selected category if provided
  return Array.from(groups.values()).sort((a, b) => {
    if (props.selectedCategoryId) {
      if (a.categoryId === props.selectedCategoryId) return -1
      if (b.categoryId === props.selectedCategoryId) return 1
    }
    return a.categoryName.localeCompare(b.categoryName)
  })
})

function isItemSelected(itemId: string): boolean {
  return selectedItemIds.value.has(itemId)
}

function toggleItemSelection(item: PlanItem, value?: boolean) {
  const shouldSelect = value !== undefined ? value : !selectedItemIds.value.has(item.id)

  const next = new Set(selectedItemIds.value)
  if (shouldSelect) next.add(item.id)
  else next.delete(item.id)
  emitSelectionChanged(next)
}

function emitSelectionChanged(ids: Set<string>) {
  localSelection.value = ids
  const items = props.planItems.filter((item) => ids.has(item.id))
  emit('selection-changed', items)
  if (items.length > 0) emit('item-selected', items)
}

defineExpose({
  clearSelection: () => {
    search.value = ''
    emitSelectionChanged(new Set())
  },
  deselectItem: (itemId: string) => {
    const next = new Set(selectedItemIds.value)
    next.delete(itemId)
    emitSelectionChanged(next)
  },
})
</script>
