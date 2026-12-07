<template>
  <q-form
    ref="formRef"
    data-pwa-update-blocker="form"
    @submit="$emit('submit')"
  >
    <PlanTemplateSelection
      :model-value="selectedTemplateOption"
      :template-options="templateOptions"
      :selected-template="selectedTemplate"
      :loading="templatesLoading"
      :error="templateError"
      :error-message="templateErrorMessage"
      @update:model-value="handleTemplateOptionUpdate"
      @template-selected="handleTemplateSelected"
    />

    <template v-if="selectedTemplateOption">
      <PlanInformationForm
        :model-value="form"
        class="q-mb-md"
        :template-duration="selectedTemplate?.duration ?? ''"
        @update:model-value="handleFormUpdate"
      />

      <q-card
        class="bg-transparent"
        flat
      >
        <q-card-section class="q-px-none q-pb-none">
          <CategoryItemsManager
            :category-groups="categoryGroups"
            :categories="categories"
            :total-amount="totalAmount"
            :currency="currency"
            header-icon="eva-list-outline"
            header-title="Plan items"
            :all-expanded="allExpanded"
            :has-duplicates="hasDuplicates"
            duplicate-banner-position="bottom"
            duplicate-banner-class="bg-destructive-soft text-destructive-strong"
            empty-message="Select a template to load plan items"
            :bordered="false"
            :padding="false"
            transparent
            :show-summary="false"
            @toggle-expand="$emit('toggle-expand')"
          >
            <template #category="{ category }">
              <PlanCategory
                :ref="(el) => props.setCategoryRef(el, category.categoryId)"
                :category-id="category.categoryId"
                :category-name="category.categoryName"
                :category-color="category.categoryColor"
                :category-icon="category.categoryIcon"
                :items="category.items"
                :currency="currency"
                :default-expanded="
                  props.allExpanded || category.categoryId === props.lastAddedCategoryId
                "
                @update-item="handleUpdateItem"
                @remove-item="handleRemoveItem"
                @add-item="handleAddItem"
              />
            </template>
          </CategoryItemsManager>
        </q-card-section>
      </q-card>

      <!-- Total amount as separate card -->
      <q-card flat>
        <q-card-section>
          <div class="row items-center justify-between">
            <div class="row items-center">
              <q-icon
                name="eva-credit-card-outline"
                class="q-mr-sm"
                size="20px"
              />
              <h3 class="text-h6 q-my-none">Total amount</h3>
            </div>
            <div
              :class="[
                'text-primary text-weight-bold text-amount',
                $q.screen.lt.md ? 'text-h6' : 'text-h5',
              ]"
            >
              {{ formattedTotal }}
            </div>
          </div>
          <div class="text-caption">
            Total across {{ categoryGroups.length }}
            {{ categoryGroups.length === 1 ? 'category' : 'categories' }}
          </div>
        </q-card-section>
      </q-card>
    </template>
  </q-form>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { QForm } from 'quasar'
import PlanTemplateSelection from './PlanTemplateSelection.vue'
import PlanInformationForm from './PlanInformationForm.vue'
import PlanCategory from './PlanCategory.vue'
import CategoryItemsManager from 'src/components/shared/CategoryItemsManager.vue'
import type { Category, TemplateWithItems } from 'src/api'
import type { ItemDraft, PlanItemUI } from 'src/types'
import type { CategoryGroup } from 'src/composables/useItemsManager'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'

interface TemplateOption {
  id: string
  name: string
  duration: string
  total: number
  currency: string
  permission_level: string
}

interface Props {
  form: {
    name: string
    startDate: string
    endDate: string
  }
  selectedTemplate: TemplateWithItems | null
  selectedTemplateOption: string | null
  templateOptions: TemplateOption[]
  templatesLoading: boolean
  templateError: boolean
  templateErrorMessage: string
  categoryGroups: CategoryGroup<PlanItemUI>[]
  categories: Category[]
  totalAmount: number
  currency: CurrencyCode
  allExpanded: boolean
  hasDuplicates: boolean
  lastAddedCategoryId: string | null
  setCategoryRef: (el: unknown, categoryId: string) => void
}

const props = defineProps<Props>()

const formattedTotal = computed(() => format(props.totalAmount, props.currency))

const emit = defineEmits<{
  (e: 'submit'): void
  (e: 'update:form', value: { name: string; startDate: string; endDate: string }): void
  (e: 'update:selectedTemplateOption', value: string | null): void
  (e: 'template-selected', templateId: string | null): void
  (e: 'toggle-expand'): void
  (e: 'update-item', itemId: string, item: PlanItemUI): void
  (e: 'remove-item', itemId: string): void
  (e: 'add-item', categoryId: string, categoryColor: string, draft: ItemDraft): void
}>()

const { format } = useMoneyFormat()

const formRef = ref<QForm>()

function handleFormUpdate(value: { name: string; startDate: string; endDate: string }): void {
  emit('update:form', value)
}

function handleTemplateOptionUpdate(value: string | null): void {
  emit('update:selectedTemplateOption', value)
}

function handleTemplateSelected(templateId: string | null): void {
  emit('template-selected', templateId)
}

function handleUpdateItem(itemId: string, item: PlanItemUI): void {
  emit('update-item', itemId, item)
}

function handleRemoveItem(itemId: string): void {
  emit('remove-item', itemId)
}

function handleAddItem(categoryId: string, categoryColor: string, draft: ItemDraft): void {
  emit('add-item', categoryId, categoryColor, draft)
}

defineExpose({
  formRef,
})
</script>
