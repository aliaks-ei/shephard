<template>
  <div>
    <div
      v-if="plan && totalItemsCount"
      class="items-summary row items-center justify-between q-pa-md q-mb-sm"
    >
      <div>
        <h2 class="text-subtitle1 text-weight-bold q-ma-none">
          {{ unpaidCount }} unpaid fixed {{ unpaidCount === 1 ? 'item' : 'items' }}
        </h2>
        <div class="text-caption">{{ completedItemsCount }} of {{ totalItemsCount }} paid</div>
      </div>
      <span class="text-h6 text-amount">{{ format(unpaidAmount, currency) }}</span>
      <q-linear-progress
        class="full-width rounded-borders"
        :value="completedItemsCount / totalItemsCount"
        size="6px"
        color="primary"
        aria-label="Fixed items paid"
      />
    </div>
    <q-card
      class="bg-transparent"
      flat
    >
      <q-card-section
        v-if="!plan"
        role="status"
        aria-label="Loading items"
        class="q-px-none"
      >
        <q-skeleton
          v-for="n in 3"
          :key="n"
          type="rect"
          height="64px"
          class="q-mb-sm rounded-borders"
        />
      </q-card-section>
      <EmptyState
        v-else-if="!hasAnyPlanItems"
        :has-search-query="false"
        empty-title="No Items to Track"
        empty-icon="eva-list-outline"
        :empty-description="
          canEdit ? 'Add items in Edit to start tracking this plan.' : 'This plan has no items yet.'
        "
        :show-create-button="false"
      />
      <template v-else>
        <section
          v-for="section in sections"
          :key="section.title"
          class="item-section q-mb-md"
        >
          <h3 class="wallet-section-title q-mx-xs q-mb-sm q-mt-none">{{ section.title }}</h3>
          <q-card
            flat
            class="overflow-hidden"
          >
            <TransitionGroup
              tag="div"
              name="payment"
              role="list"
            >
              <CompactDisplayItemRow
                v-for="item in section.rows"
                :key="item.id"
                :name="item.name"
                :caption="item.categoryName"
                :amount="item.amount"
                :currency="currency"
                :muted="section.paid"
                class="payment-row"
              >
                <template #leading>
                  <CategoryIcon
                    :color="item.categoryColor"
                    :icon="item.categoryIcon"
                  />
                </template>
                <template
                  v-if="section.fixed"
                  #trailing
                >
                  <q-btn
                    v-if="!section.paid && canAddExpenses"
                    flat
                    round
                    dense
                    class="payment-row__add mobile-touch-target"
                    icon="eva-plus-outline"
                    color="primary"
                    :aria-label="`Record expense for ${item.name}`"
                    @click="emit('add-expense', item.category_id, item.id)"
                  />
                  <q-btn
                    v-else-if="section.paid && canEdit"
                    flat
                    round
                    dense
                    class="mobile-touch-target"
                    icon="eva-undo-outline"
                    color="primary"
                    :disable="undoing"
                    :aria-label="`Undo payment for ${item.name}`"
                    @click="requestUndo(item.id)"
                  />
                  <q-icon
                    v-else-if="section.paid"
                    name="eva-checkmark-circle-2-outline"
                    color="primary"
                    size="20px"
                  />
                </template>
              </CompactDisplayItemRow>
            </TransitionGroup>
          </q-card>
        </section>
      </template>
    </q-card>
    <DeleteDialog
      v-if="undoItem"
      :model-value="true"
      title="Undo payment?"
      warning-message="This removes the linked expenses from this plan."
      :confirmation-message="`Mark ${undoItem.name} as unpaid?`"
      confirm-label="Undo payment"
      cancel-label="Cancel"
      :is-deleting="undoing"
      @confirm="confirmUndo"
      @update:model-value="closeUndo"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import EmptyState from 'src/components/shared/EmptyState.vue'
import DeleteDialog from 'src/components/shared/DeleteDialog.vue'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import CompactDisplayItemRow from 'src/components/shared/CompactDisplayItemRow.vue'
import { useCategoryHelpers } from 'src/composables/useCategoryHelpers'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { useItemCompletion } from 'src/composables/useItemCompletion'
import { useTrackablePlanItems } from 'src/composables/useTrackablePlanItems'
import type { CurrencyCode } from 'src/utils/currency'
import type { PlanWithItems } from 'src/api'

const props = defineProps<{
  plan: (PlanWithItems & { permission_level?: string }) | null
  canEdit: boolean
  canAddExpenses?: boolean
  currency: CurrencyCode
}>()

const emit = defineEmits<{
  'add-expense': [categoryId?: string, itemId?: string]
  refresh: []
}>()

const { getCategoryById } = useCategoryHelpers()
const planIdRef = computed(() => props.plan?.id ?? null)
const { toggleItemCompletion: toggleCompletion } = useItemCompletion(planIdRef)

const planItems = computed(() => props.plan?.plan_items ?? [])
const { fixedPlanItems, nonFixedPlanItems, completedItemsCount, totalItemsCount, hasAnyPlanItems } =
  useTrackablePlanItems(planItems)
const { format } = useMoneyFormat()
const unpaid = computed(() => fixedPlanItems.value.filter((item) => !item.is_completed))
const unpaidCount = computed(() => unpaid.value.length)
const unpaidAmount = computed(() => unpaid.value.reduce((sum, item) => sum + item.amount, 0))
const sections = computed(() =>
  [
    { title: 'Unpaid', fixed: true, paid: false, items: unpaid.value },
    {
      title: 'Paid',
      fixed: true,
      paid: true,
      items: fixedPlanItems.value.filter((item) => item.is_completed),
    },
    { title: 'Flexible items', fixed: false, paid: false, items: nonFixedPlanItems.value },
  ]
    .filter((section) => section.items.length)
    .map((section) => ({
      ...section,
      rows: section.items.map((item) => {
        const category = getCategoryById(item.category_id)
        return {
          ...item,
          categoryName: category?.name || 'Uncategorized',
          categoryIcon: category?.icon || 'eva-folder-outline',
          categoryColor: category?.color || 'grey',
        }
      }),
    })),
)

const undoId = ref<string | null>(null)
const undoing = ref(false)
const undoItem = computed(() =>
  fixedPlanItems.value.find(
    (item) => item.id === undoId.value && (item.is_completed || undoing.value),
  ),
)
function requestUndo(id: string) {
  if (props.canEdit && !undoing.value) undoId.value = id
}
function closeUndo() {
  if (!undoing.value) undoId.value = null
}
async function confirmUndo() {
  const item = undoItem.value
  if (!props.canEdit || undoing.value || !item || item.plan_id !== planIdRef.value) return
  undoing.value = true
  try {
    await toggleCompletion(item, false, () => emit('refresh'))
  } finally {
    undoId.value = null
    undoing.value = false
  }
}
</script>

<style scoped lang="scss">
.items-summary {
  background: hsl(var(--primary) / 0.09);
  color: hsl(var(--primary));
  border-radius: var(--radius-card);
  gap: 8px;
  overflow-wrap: anywhere;
}
.payment-row {
  min-height: 64px;
  padding-inline: 14px;
  & + & {
    border-top: 1px solid hsl(var(--border));
  }
}
.payment-row__add {
  background: hsl(var(--primary) / 0.08);
}
@media (prefers-reduced-motion: no-preference) {
  .payment-enter-active,
  .payment-leave-active,
  .payment-move {
    transition:
      opacity var(--duration-fast),
      transform var(--duration-base) var(--ease-out-quint);
  }
  .payment-enter-from,
  .payment-leave-to {
    opacity: 0;
    transform: translateY(-5px);
  }
}
</style>
