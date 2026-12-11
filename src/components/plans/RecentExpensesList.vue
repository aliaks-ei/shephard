<template>
  <q-card
    flat
    :class="{ 'bg-transparent': $q.screen.lt.md }"
  >
    <q-card-section :class="$q.screen.lt.md ? 'q-px-none' : 'q-px-md q-pb-sm'">
      <div class="row items-center justify-between q-mb-md">
        <div class="row items-center">
          <q-icon
            name="eva-clock-outline"
            class="q-mr-sm"
            :size="$q.screen.lt.md ? '24px' : '20px'"
          />
          <h2 class="text-h6 q-my-none">Recent expenses</h2>
        </div>
        <q-btn
          v-if="expenses.length > 5"
          flat
          dense
          color="primary"
          label="View all"
          no-caps
          @click="$emit('view-all')"
        />
      </div>

      <div v-if="isLoading">
        <q-list separator>
          <q-item
            v-for="i in $q.screen.lt.md ? 2 : 3"
            :key="i"
            class="q-px-none"
          >
            <q-item-section
              class="min-w-auto"
              avatar
            >
              <q-skeleton
                type="QAvatar"
                :size="$q.screen.lt.md ? '32px' : '40px'"
              />
            </q-item-section>
            <q-item-section>
              <q-skeleton
                type="text"
                width="55%"
                height="14px"
                class="q-mb-xs"
              />
              <q-skeleton
                type="text"
                width="40%"
                height="12px"
              />
            </q-item-section>
            <q-item-section
              side
              class="items-end"
            >
              <q-skeleton
                type="text"
                width="60px"
                height="14px"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <!-- On mobile the rows sit in one card, like the Activity page -->
      <ListGroupCard
        v-else-if="expenses.length > 0"
        :grouped="$q.screen.lt.md"
      >
        <q-list separator>
          <ExpenseListItem
            v-for="expense in displayedExpenses"
            :key="expense.id"
            :expense="expense"
            :currency="currency"
            :can-edit="canEdit"
            show-category
            :category-name="getCategoryName(expense.category_id)"
            :category-color="getCategoryColor(expense.category_id)"
            :category-icon="getCategoryIcon(expense.category_id)"
            :item-class="$q.screen.lt.md ? '' : 'q-px-none'"
            @deleted="emit('refresh')"
          />
        </q-list>
      </ListGroupCard>

      <div
        v-else
        class="text-center text-muted q-py-lg"
      >
        <q-icon
          name="eva-shopping-cart-outline"
          size="48px"
          class="q-mb-md"
        />
        <div class="q-mb-md">No expenses yet</div>
        <q-btn
          v-if="canAddExpenses"
          color="primary"
          label="Add first expense"
          dense
          no-caps
          @click="$emit('add-expense')"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ExpenseListItem from 'src/components/expenses/ExpenseListItem.vue'
import ListGroupCard from 'src/components/shared/ListGroupCard.vue'
import type { CurrencyCode } from 'src/utils/currency'
import { useCategoryHelpers } from 'src/composables/useCategoryHelpers'
import { useExpenseActions } from 'src/composables/useExpenseActions'
import type { ExpenseWithCategory } from 'src/api'

const props = defineProps<{
  expenses: ExpenseWithCategory[]
  currency: CurrencyCode
  isLoading: boolean
  canEdit?: boolean
  canAddExpenses?: boolean
}>()

const emit = defineEmits<{
  (e: 'view-all'): void
  (e: 'add-expense'): void
  (e: 'refresh'): void
}>()

const { getCategoryName, getCategoryColor, getCategoryIcon } = useCategoryHelpers()
const { isUndoPending } = useExpenseActions()

const displayedExpenses = computed(() => {
  return props.expenses.filter((expense) => !isUndoPending(expense.id)).slice(0, 5)
})
</script>
