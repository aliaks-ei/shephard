<template>
  <q-card
    :bordered="$q.dark.isActive"
    class="q-mb-sm shadow-1"
  >
    <q-expansion-item
      :duration="MOTION_MS.base"
      v-model="isExpanded"
      :label="categoryName"
      :caption="groupCaption"
      :icon="categoryIcon"
      expand-icon="eva-chevron-down-outline"
    >
      <template #header>
        <q-item-section
          class="min-w-auto"
          avatar
        >
          <CategoryIcon
            :color="categoryColor"
            :icon="categoryIcon"
            size="sm"
          />
        </q-item-section>

        <q-item-section>
          <q-item-label class="text-weight-medium">{{ categoryName }}</q-item-label>
          <q-item-label caption>
            {{ itemCount }} {{ itemCount === 1 ? 'item' : 'items' }}
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <div class="text-right">
            <div class="text-weight-bold text-amount">{{ formattedSubtotal }}</div>
            <div class="text-caption">subtotal</div>
          </div>
        </q-item-section>
      </template>

      <q-card-section class="q-pt-none">
        <q-list>
          <slot
            v-for="(item, index) in items"
            :key="item.id"
            name="item"
            :item="item"
            :index="index"
            :set-item-ref="setItemRef"
          />
        </q-list>

        <ItemQuickAddRow
          v-if="!readonly"
          :currency="currency"
          @add="handleQuickAdd"
        />
      </q-card-section>
    </q-expansion-item>
  </q-card>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { MOTION_MS } from 'src/utils/motion'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import ItemQuickAddRow from './ItemQuickAddRow.vue'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import type { BaseItemUI, ItemDraft } from 'src/types'

interface ItemComponentRef {
  focusNameInput?: () => void
}

interface Props {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  items: BaseItemUI[]
  currency: CurrencyCode
  readonly?: boolean
  defaultExpanded?: boolean
}

const itemRefs = ref<ItemComponentRef[]>([])

const emit = defineEmits<{
  (e: 'add-item', categoryId: string, categoryColor: string, draft: ItemDraft): void
}>()

const props = withDefaults(defineProps<Props>(), {
  readonly: false,
  defaultExpanded: false,
})

const { format } = useMoneyFormat()

const isExpanded = ref(props.defaultExpanded)
// The quick-add row keeps focus for the next entry, so its adds skip focusing the new row
let isQuickAdding = false

const itemCount = computed(() => props.items.length)
const subtotal = computed(() => props.items.reduce((sum, item) => sum + item.amount, 0))
const formattedSubtotal = computed(() => format(subtotal.value, props.currency))
const groupCaption = computed(() => {
  const count = itemCount.value
  return `${count} ${count === 1 ? 'item' : 'items'} • ${formattedSubtotal.value}`
})

function setItemRef(el: unknown, index: number): void {
  if (el && typeof el === 'object' && 'focusNameInput' in el) {
    const component = el as ItemComponentRef
    if (typeof component.focusNameInput === 'function') {
      itemRefs.value[index] = component
    }
  }
}

async function focusLastItem(): Promise<void> {
  await nextTick()

  const lastItemIndex = props.items.length - 1
  if (lastItemIndex >= 0 && itemRefs.value[lastItemIndex]) {
    itemRefs.value[lastItemIndex].focusNameInput?.()
  }
}

async function focusFirstInvalidItem(): Promise<void> {
  await nextTick()

  const invalidItemIndex = props.items.findIndex((item) => !item.name.trim() || item.amount <= 0)

  if (invalidItemIndex >= 0 && itemRefs.value[invalidItemIndex]) {
    itemRefs.value[invalidItemIndex].focusNameInput?.()
    return
  }

  if (props.items.length > 0 && itemRefs.value[0]) {
    itemRefs.value[0].focusNameInput?.()
  }
}

async function handleQuickAdd(draft: ItemDraft): Promise<void> {
  isQuickAdding = true
  emit('add-item', props.categoryId, props.categoryColor, draft)
  await nextTick()
  isQuickAdding = false
}

watch(
  () => props.items.length,
  (newLength, oldLength) => {
    if (newLength > oldLength && !isQuickAdding) {
      focusLastItem()
    }
  },
)

watch(
  () => props.defaultExpanded,
  (expanded) => {
    isExpanded.value = expanded
  },
)

defineExpose({
  focusLastItem,
  focusFirstInvalidItem,
})
</script>
