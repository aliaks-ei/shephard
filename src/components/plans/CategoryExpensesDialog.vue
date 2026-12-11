<template>
  <AppDialogShell
    :model-value="modelValue"
    :title="category?.categoryName || 'Category'"
    body-class="q-pa-none"
    :body-scrollable="false"
    :primary-action-label="canAddExpenses ? 'Add expense' : undefined"
    @update:model-value="emit('update:modelValue', $event)"
    @primary="openExpenseDialog"
  >
    <template #header-prefix>
      <CategoryIcon
        :color="category?.categoryColor || DEFAULT_CATEGORY_COLOR"
        :icon="category?.categoryIcon || 'eva-folder-outline'"
        size="sm"
        class="q-mr-sm"
      />
    </template>

    <div class="column no-wrap flex-fill-min-h-0">
      <!-- Category Summary -->
      <q-card-section class="q-pa-md themed-muted-surface">
        <!-- Budget Overview -->
        <div class="row q-col-gutter-sm q-mb-sm">
          <div class="col-4">
            <div class="text-center">
              <div class="text-caption text-caption-secondary">Budget</div>
              <div class="text-body1 text-weight-bold text-amount">
                {{ format(category?.plannedAmount || 0, currency) }}
              </div>
            </div>
          </div>
          <div class="col-4">
            <div class="text-center">
              <div class="text-caption text-caption-secondary">Spent</div>
              <div class="text-body1 text-weight-bold text-amount">
                {{ format(category?.actualAmount || 0, currency) }}
              </div>
            </div>
          </div>
          <div class="col-4">
            <div class="text-center">
              <div class="text-caption text-caption-secondary">
                {{ isOver ? 'Over' : 'Left' }}
              </div>
              <div
                class="text-body1 text-weight-bold text-amount"
                :class="{ 'text-over': isOver }"
              >
                {{ format(balanceAmount, currency) }}
              </div>
            </div>
          </div>
        </div>

        <!-- Progress Bar -->
        <div>
          <div class="row items-center justify-between q-mb-xs">
            <div class="text-caption text-caption-secondary">Progress</div>
            <div class="text-caption text-weight-medium">{{ Math.round(progressPercentage) }}%</div>
          </div>
          <q-linear-progress
            :value="progressPercentage / 100"
            :class="isOver ? 'text-over' : 'category-tone-fg'"
            :style="toneStyle"
            size="8px"
            rounded
          />
        </div>
      </q-card-section>

      <q-separator />

      <!-- Tabs Navigation -->
      <q-tabs
        v-tab-pill
        v-model="activeTab"
        dense
        no-caps
        inline-label
        align="justify"
        active-color="primary"
        indicator-color="transparent"
        class="q-mx-md q-my-md"
      >
        <q-tab
          v-if="hasAnyPlanItems"
          name="items"
          label="Items to Track"
          :ripple="false"
        >
          <q-badge
            v-if="totalItemsCount > 0"
            color="primary"
            class="category-dialog-badge"
          >
            {{ completedItemsCount }}/{{ totalItemsCount }}
          </q-badge>
        </q-tab>
        <q-tab
          name="expenses"
          label="Expenses"
          :ripple="false"
        >
          <q-badge
            v-if="(category?.expenseCount || 0) > 0"
            color="primary"
            class="category-dialog-badge"
          >
            {{ category?.expenseCount }}
          </q-badge>
        </q-tab>
      </q-tabs>

      <!-- Tab Panels -->
      <q-tab-panels
        v-model="activeTab"
        animated
        :swipeable="$q.screen.lt.md"
        :transition-prev="$q.screen.lt.md ? 'slide-right' : 'fade'"
        :transition-next="$q.screen.lt.md ? 'slide-left' : 'fade'"
        class="col overflow-auto bg-transparent flex-fill-min-h-0"
      >
        <!-- Items to Track Panel -->
        <q-tab-panel
          v-if="hasAnyPlanItems && activeTab === 'items'"
          name="items"
          class="q-pa-none"
        >
          <q-list class="q-py-sm">
            <!-- Fixed payment items (trackable with checkbox) -->
            <q-item
              v-for="item in fixedPlanItems"
              :key="item.id"
              clickable
              dense
              @click="handleToggleItemCompletion(item)"
              :class="item.is_completed ? 'text-strike' : ''"
            >
              <q-item-section
                class="q-pr-sm min-w-auto"
                avatar
              >
                <q-checkbox
                  :model-value="item.is_completed"
                  @update:model-value="(value) => handleToggleItemCompletion(item, value)"
                  :disable="!canEdit"
                  color="primary"
                />
              </q-item-section>

              <q-item-section>
                <q-item-label :class="item.is_completed ? 'text-muted' : 'text-weight-medium'">
                  {{ item.name }}
                </q-item-label>
                <q-item-label caption>
                  <span
                    class="text-amount"
                    :class="item.is_completed ? 'text-faint' : ''"
                  >
                    {{ format(item.amount, currency) }}
                  </span>
                </q-item-label>
              </q-item-section>
            </q-item>

            <!-- Separator for non-fixed items -->
            <template v-if="nonFixedPlanItems.length > 0">
              <q-separator
                v-if="fixedPlanItems.length > 0"
                class="q-my-sm"
              />
              <q-item-label
                header
                class="text-caption q-py-xs text-caption-secondary"
              >
                For reference
              </q-item-label>

              <!-- Non-fixed items (read-only, greyed out) -->
              <q-item
                v-for="item in nonFixedPlanItems"
                :key="item.id"
                dense
                class="text-muted"
              >
                <q-item-section
                  class="q-pr-sm category-dialog-icon-section"
                  avatar
                >
                  <q-icon
                    name="eva-bookmark-outline"
                    size="24px"
                    class="text-caption-secondary"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label class="text-caption-secondary">
                    {{ item.name }}
                  </q-item-label>
                  <q-item-label caption>
                    <span class="text-caption-secondary text-amount">
                      {{ format(item.amount, currency) }}
                    </span>
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-list>
        </q-tab-panel>

        <!-- Expenses Panel -->
        <q-tab-panel
          v-if="activeTab === 'expenses'"
          name="expenses"
          :class="$q.screen.lt.md ? 'q-pa-md' : 'q-pa-none'"
        >
          <!-- Expenses List -->
          <div
            v-if="isLoadingExpenses"
            class="row justify-center q-pa-lg"
          >
            <q-spinner color="primary" />
          </div>

          <QueryErrorState
            v-else-if="hasExpensesLoadError"
            compact
            entity-name="Category expenses"
            :retrying="isRetryingExpenses ?? false"
            @retry="emit('retry-expenses')"
          />

          <!-- On mobile the rows sit in one card, like the Activity page -->
          <ListGroupCard
            v-else-if="expenses.length > 0"
            :grouped="$q.screen.lt.md"
          >
            <q-virtual-scroll
              :items="expenses"
              :virtual-scroll-item-size="$q.screen.lt.md ? 64 : 84"
              class="category-expenses-virtual-list q-list--separator"
              :class="{ 'q-list--dark': $q.dark.isActive }"
            >
              <template #default="{ item: expense }">
                <ExpenseListItem
                  :key="expense.id"
                  :expense="expense"
                  :currency="currency"
                  :can-edit="canEdit"
                  item-class="q-px-md"
                  @deleted="emit('refresh')"
                />
              </template>
            </q-virtual-scroll>
          </ListGroupCard>

          <div
            v-if="!isLoadingExpenses && !hasExpensesLoadError && hasMoreExpenses"
            class="row justify-center q-py-md"
          >
            <q-btn
              flat
              no-caps
              color="primary"
              label="Load more"
              :loading="isLoadingMoreExpenses"
              @click="emit('load-more-expenses')"
            />
          </div>

          <!-- Empty State -->
          <div
            v-if="!isLoadingExpenses && !hasExpensesLoadError && expenses.length === 0"
            class="text-center q-py-xl text-caption-secondary"
          >
            <q-icon
              name="eva-shopping-cart-outline"
              size="48px"
              class="q-mb-md"
            />
            <div class="text-subtitle1 q-mb-sm">No expenses yet</div>
            <div class="text-body2">Start tracking your expenses in this category</div>
          </div>
        </q-tab-panel>
      </q-tab-panels>
    </div>

    <template #footer>
      <q-btn
        label="Close"
        flat
        dense
        no-caps
        @click="$emit('update:modelValue', false)"
      />
      <q-btn
        v-if="canAddExpenses"
        label="Add expense"
        color="primary"
        unelevated
        dense
        no-caps
        @click="openExpenseDialog"
      />
    </template>
  </AppDialogShell>

  <!-- Expense Registration Dialog -->
  <ExpenseRegistrationDialog
    v-if="hasOpenedExpenseDialog"
    v-model="showExpenseDialog"
    :default-plan-id="planId || null"
    :default-category-id="category?.categoryId || null"
    @expense-created="onExpenseCreated"
  />
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import AppDialogShell from 'src/components/shared/AppDialogShell.vue'
import QueryErrorState from 'src/components/shared/QueryErrorState.vue'
import CategoryIcon from 'src/components/categories/CategoryIcon.vue'
import ExpenseRegistrationDialog from 'src/components/expenses/ExpenseRegistrationDialog.vue'
import ExpenseListItem from 'src/components/expenses/ExpenseListItem.vue'
import ListGroupCard from 'src/components/shared/ListGroupCard.vue'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import { DEFAULT_CATEGORY_COLOR, getCategoryToneStyle } from 'src/utils/categories'
import { useItemCompletion } from 'src/composables/useItemCompletion'
import { useTrackablePlanItems } from 'src/composables/useTrackablePlanItems'
import type { PlanItem } from 'src/api/plans'
import type { ExpenseWithCategory } from 'src/api'

const { format } = useMoneyFormat()

type CategoryData = {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  plannedAmount: number
  actualAmount: number
  remainingAmount: number
  expenseCount: number
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    category: CategoryData | null
    expenses: ExpenseWithCategory[]
    currency: CurrencyCode
    canEdit: boolean
    canAddExpenses?: boolean
    planId?: string
    planItems?: PlanItem[]
    isLoadingExpenses?: boolean
    isLoadingMoreExpenses?: boolean
    hasMoreExpenses?: boolean
    hasExpensesLoadError?: boolean
    isRetryingExpenses?: boolean
  }>(),
  {
    canAddExpenses: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'add-expense': []
  refresh: []
  'load-more-expenses': []
  'expenses-tab-activated': []
  'retry-expenses': []
}>()

const planIdRef = computed(() => props.planId ?? null)
const { toggleItemCompletion: toggleCompletion } = useItemCompletion(planIdRef)
const { fixedPlanItems, nonFixedPlanItems, hasAnyPlanItems, completedItemsCount, totalItemsCount } =
  useTrackablePlanItems(computed(() => props.planItems ?? []))

const hasOpenedExpenseDialog = ref(false)
const showExpenseDialog = ref(false)
const activeTab = ref('expenses')

const progressPercentage = computed(() => {
  if (!props.category || props.category.plannedAmount === 0) return 0
  return Math.min((props.category.actualAmount / props.category.plannedAmount) * 100, 999)
})

// Over is spent vs planned: remainingAmount counts only unpaid fixed items
const overAmount = computed(() =>
  props.category ? Math.max(props.category.actualAmount - props.category.plannedAmount, 0) : 0,
)
const isOver = computed(() => overAmount.value > 0.005)
const balanceAmount = computed(() =>
  isOver.value ? overAmount.value : Math.max(props.category?.remainingAmount ?? 0, 0),
)
const toneStyle = computed(() => getCategoryToneStyle(props.category?.categoryColor))

function openExpenseDialog() {
  if (!props.canAddExpenses) return

  hasOpenedExpenseDialog.value = true
  showExpenseDialog.value = true
}

function onExpenseCreated() {
  showExpenseDialog.value = false
  emit('refresh')
}

function handleToggleItemCompletion(item: PlanItem, value?: boolean) {
  if (!props.canEdit) return
  toggleCompletion(item, value, () => emit('refresh'))
}

watch(
  hasAnyPlanItems,
  () => {
    if (hasAnyPlanItems.value) {
      activeTab.value = 'items'
    } else {
      activeTab.value = 'expenses'
    }
  },
  { immediate: true },
)

watch(
  activeTab,
  (tab) => {
    if (tab === 'expenses') {
      emit('expenses-tab-activated')
    }
  },
  { immediate: true },
)
</script>

<style lang="scss" scoped>
.category-expenses-virtual-list {
  max-height: min(58vh, 480px);
}
</style>
