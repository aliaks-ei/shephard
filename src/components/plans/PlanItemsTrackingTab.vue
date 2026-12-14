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
      <!-- Loading State -->
      <q-card-section
        v-if="!plan"
        class="q-gutter-sm q-px-none"
      >
        <!-- Skeleton for category groups -->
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
                v-for="j in $q.screen.lt.md ? 2 : 3"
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
      </q-card-section>

      <!-- Empty State -->
      <q-card-section
        v-else-if="categoryGroups.length === 0"
        class="text-center q-py-xl q-px-none"
      >
        <q-icon
          name="eva-checkmark-square-2-outline"
          size="64px"
          class="text-faint q-mb-md"
        />
        <div class="text-h6 text-muted q-mb-sm">No Items to Track</div>
        <div class="text-body2 text-muted">This plan doesn't have any items to track yet.</div>
      </q-card-section>

      <!-- Items by Category -->
      <q-card-section
        v-else
        class="q-gutter-sm q-px-none"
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
                  {{ group.items.length + group.nonFixedItems.length }}
                  {{ group.items.length + group.nonFixedItems.length === 1 ? 'item' : 'items' }}
                </q-item-label>
              </q-item-section>

              <q-item-section
                v-if="group.items.length > 0"
                side
              >
                <div class="row items-center q-gutter-xs">
                  <div class="text-caption text-weight-bold text-primary">
                    {{ group.completedCount }}/{{ group.items.length }}
                  </div>
                  <div
                    v-if="!$q.screen.lt.sm"
                    class="text-caption"
                  >
                    completed
                  </div>
                </div>
              </q-item-section>
            </template>

            <q-card-section class="q-pt-none q-pb-xs q-px-sm">
              <q-list>
                <!-- Fixed payment items (trackable with checkbox) -->
                <CompactDisplayItemRow
                  v-for="item in group.items"
                  :key="item.id"
                  :name="item.name"
                  :amount="item.amount"
                  :currency="currency"
                  :clickable="canEdit"
                  :dense="$q.screen.lt.md"
                  :strike="item.is_completed === true"
                  @click="handleToggleItemCompletion(item)"
                >
                  <template #leading>
                    <q-checkbox
                      :aria-label="`Mark ${item.name} complete`"
                      :model-value="item.is_completed"
                      dense
                      @update:model-value="(value) => handleToggleItemCompletion(item, value)"
                      :disable="!canEdit"
                      color="primary"
                    />
                  </template>
                  <template
                    v-if="canAddExpenses && !item.is_completed"
                    #trailing
                  >
                    <q-btn
                      flat
                      round
                      dense
                      class="mobile-touch-target"
                      icon="eva-plus-outline"
                      color="primary"
                      :aria-label="`Record expense for ${item.name}`"
                      @click.stop="emit('add-expense', item.category_id, item.id)"
                      @keydown.stop
                      @keyup.stop
                    />
                  </template>
                </CompactDisplayItemRow>

                <!-- Non-fixed items (read-only reference) -->
                <template v-if="group.nonFixedItems.length > 0">
                  <q-separator
                    v-if="group.items.length > 0"
                    class="q-my-sm"
                  />
                  <q-item-label
                    header
                    class="text-caption q-py-xs q-px-sm"
                  >
                    For reference
                  </q-item-label>

                  <CompactDisplayItemRow
                    v-for="item in group.nonFixedItems"
                    :key="item.id"
                    :name="item.name"
                    :amount="item.amount"
                    :currency="currency"
                    :dense="$q.screen.lt.md"
                    muted
                  >
                    <template #leading>
                      <q-icon
                        name="eva-bookmark-outline"
                        size="24px"
                        class="text-faint"
                      />
                    </template>
                  </CompactDisplayItemRow>
                </template>
              </q-list>
            </q-card-section>
          </q-expansion-item>
        </q-card>
      </q-card-section>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { MOTION_MS } from 'src/utils/motion'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import CompactDisplayItemRow from 'src/components/shared/CompactDisplayItemRow.vue'
import { useCategoryHelpers } from 'src/composables/useCategoryHelpers'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { useItemCompletion } from 'src/composables/useItemCompletion'
import {
  groupTrackablePlanItemsByCategory,
  useTrackablePlanItems,
  type TrackableCategoryGroup,
} from 'src/composables/useTrackablePlanItems'
import type { CurrencyCode } from 'src/utils/currency'
import type { PlanItem } from 'src/api/plans'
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
const { totalItemsCount, completedItemsCount } = useTrackablePlanItems(planItems)
const categoryGroups = computed((): TrackableCategoryGroup[] =>
  groupTrackablePlanItemsByCategory(planItems.value, getCategoryById),
)

const { format } = useMoneyFormat()
const unpaidCount = computed(() => totalItemsCount.value - completedItemsCount.value)
const unpaidAmount = computed(() =>
  categoryGroups.value.reduce(
    (sum, group) =>
      sum +
      group.items.reduce((subtotal, item) => subtotal + (item.is_completed ? 0 : item.amount), 0),
    0,
  ),
)

function handleToggleItemCompletion(item: PlanItem, value?: boolean) {
  if (!props.canEdit) return
  toggleCompletion(item, value, () => emit('refresh'))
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
</style>
