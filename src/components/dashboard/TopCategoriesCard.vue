<template>
  <q-card
    v-if="hasLoadError || topCategories.length > 0"
    :bordered="$q.dark.isActive"
    class="shadow-1 dashboard-mobile-section"
  >
    <QueryErrorState
      v-if="hasLoadError"
      compact
      entity-name="Top categories"
      :retrying="isRetrying ?? false"
      @retry="retry"
    />

    <q-card-section v-else>
      <div class="row items-center justify-between no-wrap q-mb-md">
        <h2 class="text-subtitle1 text-weight-bold q-my-none">Spent by category</h2>
        <q-btn
          flat
          no-caps
          dense
          color="primary"
          class="q-px-sm"
          label="See all"
          @click="emit('click', plan.id)"
        />
      </div>

      <ul class="category-legend q-ma-none q-pa-none">
        <li
          v-for="category in topCategories"
          :key="category.categoryId"
          class="category-legend__row row items-center no-wrap"
        >
          <CategoryIcon
            :icon="category.categoryIcon || 'eva-folder-outline'"
            :color="category.categoryColor || 'primary'"
          />
          <div class="col min-w-0 q-ml-md">
            <div class="row items-baseline no-wrap">
              <span class="col ellipsis">{{ category.categoryName }}</span>
              <span class="text-amount text-weight-bold q-ml-sm">{{
                formatAmount(category.actualAmount)
              }}</span>
            </div>
            <div
              class="category-stack q-mt-xs"
              aria-hidden="true"
            >
              <div
                class="category-stack__segment category-tone-fg"
                :style="[getCategoryToneStyle(category.categoryColor), { width: category.fill }]"
              />
            </div>
            <div
              v-if="category.over > 0"
              class="text-over text-caption"
            >
              {{ formatAmount(category.over) }} over
            </div>
          </div>
        </li>
      </ul>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useQuasar } from 'quasar'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import QueryErrorState from 'src/components/shared/QueryErrorState.vue'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { getCategoryToneStyle } from 'src/utils/categories'
import type { PlanWithPermission } from 'src/api'
import type { DashboardPlanOverview } from 'src/composables/useDashboardOverview'

const emit = defineEmits<{
  click: [planId: string]
  retry: []
}>()

const props = defineProps<{
  plan: PlanWithPermission
  overview: DashboardPlanOverview | null
  hasLoadError?: boolean
  isRetrying?: boolean
}>()

const $q = useQuasar()
const { format } = useMoneyFormat()

const spentCategories = computed(() =>
  [...(props.overview?.categoryBudgets ?? [])]
    .filter((category) => category.actualAmount > 0)
    .sort((a, b) => b.actualAmount - a.actualAmount),
)

const topCategories = computed(() =>
  spentCategories.value.slice(0, 3).map((category) => ({
    ...category,
    fill:
      category.plannedAmount > 0
        ? `${Math.min(100, (100 * category.actualAmount) / category.plannedAmount)}%`
        : '100%',
    over: category.actualAmount - category.plannedAmount,
  })),
)

function formatAmount(amount: number | null | undefined): string {
  const currency = props.plan.currency as CurrencyCode
  return format(amount, currency)
}

function retry(): void {
  emit('retry')
}
</script>

<style lang="scss" scoped>
.category-stack {
  display: flex;
  gap: 2px;
  height: 6px;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: hsl(var(--muted-foreground) / 0.14);
}

.category-stack__segment {
  height: 100%;
  min-width: 4px;
  background: currentColor;
  transform-origin: 0 50%;
  animation: progress-grow var(--duration-reveal) var(--ease-out-quint) both;
}

.category-legend {
  list-style: none;
}

.category-legend__row {
  min-height: 60px;
}
</style>
