<template>
  <BaseItemFormPage
    :page-title="currentPlan?.name || pageTitle"
    :is-loading="isPlanLoading"
    :load-state="detailState.status"
    :retrying="isPlanRetrying"
    entity-name="Plan"
    entity-name-plural="plans"
    :actions="actionBarActions"
    :actions-visible="actionsVisible"
    :is-edit-mode="isEditMode"
    :show-read-only-badge="!isEditMode"
    @back="goBack"
    @retry="retryPlanLoad"
  >
    <PlanFormSection
      v-if="isNewPlan && detailState.status === 'ready'"
      ref="formSectionRef"
      v-model:form="form"
      :selected-template="selectedTemplate"
      v-model:selectedTemplateOption="selectedTemplateOption"
      :template-options="templateOptions"
      :templates-loading="isTemplatesLoading"
      :template-error="templateError"
      :template-error-message="templateErrorMessage"
      :category-groups="planCategoryGroups"
      :categories="categories"
      :total-amount="totalAmount"
      :currency="planCurrency"
      :all-expanded="allCategoriesExpanded"
      :has-duplicates="hasDuplicateItems"
      :last-added-category-id="lastAddedCategoryId"
      :set-category-ref="setCategoryRef"
      @submit="handleSavePlan"
      @template-selected="onTemplateSelected"
      @toggle-expand="toggleAllCategories"
      @update-item="handleUpdateItem"
      @remove-item="handleRemoveItem"
      @add-item="handleAddItem"
    />

    <div v-else-if="!isNewPlan && detailState.status === 'ready'">
      <div class="row q-mb-md">
        <q-tabs
          v-tab-pill
          v-model="activeTab"
          dense
          :shrink="!$q.screen.lt.md"
          no-caps
          :align="$q.screen.lt.md ? 'justify' : 'left'"
          active-color="primary"
          indicator-color="transparent"
          :class="$q.screen.lt.md ? 'full-width' : ''"
        >
          <q-tab
            name="overview"
            label="Overview"
            :ripple="false"
          />
          <q-tab
            v-if="isEditMode"
            name="items"
            label="Items"
            :ripple="false"
          />
          <q-tab
            v-if="isEditMode"
            name="edit"
            label="Edit"
            :ripple="false"
          />
        </q-tabs>
      </div>

      <q-tab-panels
        v-model="activeTab"
        :animated="$q.screen.lt.md"
        :swipeable="$q.screen.lt.md"
        :transition-prev="$q.screen.lt.md ? 'slide-right' : 'fade'"
        :transition-next="$q.screen.lt.md ? 'slide-left' : 'fade'"
        class="bg-transparent"
      >
        <q-tab-panel
          v-if="activeTab === 'overview'"
          class="q-pa-none q-pa-md-sm"
          name="overview"
        >
          <PlanOverviewTab
            :plan="currentPlan"
            :is-owner="isOwner"
            :is-edit-mode="isEditMode"
            :can-add-expenses="canAddExpenses"
            @refresh="refreshPlanData"
            @open-expense-dialog="openExpenseRegistrationFromCategory"
            @view-items="activeTab = 'items'"
          />
        </q-tab-panel>

        <q-tab-panel
          v-if="isEditMode && activeTab === 'items'"
          class="q-pa-none q-pa-md-sm"
          name="items"
        >
          <PlanItemsTrackingTab
            :plan="currentPlan"
            :can-edit="isEditMode"
            :can-add-expenses="canAddExpenses"
            :currency="planCurrency"
            @add-expense="openExpenseRegistrationFromItem"
            @refresh="refreshPlanData"
          />
        </q-tab-panel>

        <q-tab-panel
          v-if="isEditMode && activeTab === 'edit'"
          class="q-pa-none q-pa-md-sm"
          name="edit"
        >
          <PlanEditTab
            ref="editTabRef"
            v-model:form="form"
            :template-duration="currentPlanTemplateDuration"
            :category-groups="planCategoryGroups"
            :categories="categories"
            :total-amount="totalAmount"
            :currency="planCurrency"
            :all-expanded="allCategoriesExpanded"
            :has-duplicates="hasDuplicateItems"
            :last-added-category-id="lastAddedCategoryId"
            :set-category-ref="setCategoryRef"
            @submit="handleSavePlan"
            @toggle-expand="toggleAllCategories"
            @update-item="handleUpdateItem"
            @remove-item="handleRemoveItem"
            @add-item="handleAddItem"
          />
        </q-tab-panel>
      </q-tab-panels>
    </div>

    <template #dialogs>
      <!-- Dialogs -->
      <SharePlanDialog
        v-if="currentPlan && isOwner"
        v-model="isShareDialogOpen"
        :plan-id="currentPlan.id"
        :owner-user-id="currentPlan.owner_id"
        @shared="onPlanShared"
      />

      <ExportDialog
        v-model="isExportDialogOpen"
        @select-format="handlePlanExport"
      />

      <DeleteDialog
        v-model="showCancelDialog"
        title="Cancel plan"
        warning-message="This will mark the plan as cancelled and stop any active tracking."
        :confirmation-message="`Are you sure you want to cancel &quot;${form.name}&quot;?`"
        cancel-label="Keep active"
        confirm-label="Cancel plan"
        @confirm="cancelPlan"
      />

      <DeleteDialog
        v-if="showDeleteDialog"
        v-model="showDeleteDialog"
        title="Delete plan"
        warning-message="This will permanently delete your plan and all its data. This action cannot be undone."
        :confirmation-message="`Are you sure you want to delete this plan?`"
        cancel-label="Keep plan"
        confirm-label="Delete plan"
        :is-deleting="deletePlanMutation.isPending.value"
        @confirm="deletePlan"
      />

      <ExpenseRegistrationDialog
        v-if="currentPlan && !isNewPlan && canAddExpenses && hasOpenedExpenseDialog"
        v-model="showExpenseDialog"
        :default-plan-id="currentPlan.id"
        :default-item-id="selectedCategory?.itemId ?? null"
        :default-category-id="selectedCategory?.categoryId || null"
        @expense-created="refreshPlanData"
      />
    </template>
  </BaseItemFormPage>
</template>

<script setup lang="ts">
import { useQuasar, useMeta } from 'quasar'

import BaseItemFormPage from 'src/layouts/BaseItemFormPage.vue'
import PlanFormSection from 'src/components/plans/PlanFormSection.vue'
import PlanEditTab from 'src/components/plans/PlanEditTab.vue'
import PlanOverviewTab from 'src/components/plans/PlanOverviewTab.vue'
import PlanItemsTrackingTab from 'src/components/plans/PlanItemsTrackingTab.vue'
import SharePlanDialog from 'src/components/plans/SharePlanDialog.vue'
import DeleteDialog from 'src/components/shared/DeleteDialog.vue'
import ExportDialog from 'src/components/shared/ExportDialog.vue'
import ExpenseRegistrationDialog from 'src/components/expenses/ExpenseRegistrationDialog.vue'
import { usePlanPageState } from 'src/composables/usePlanPageState'

const $q = useQuasar()
const {
  currentPlan,
  isPlanLoading,
  isPlanRetrying,
  detailState,
  isNewPlan,
  isOwner,
  isEditMode,
  canAddExpenses,
  planCurrency,
  categories,
  isTemplatesLoading,
  actionBarActions,
  actionsVisible,
  pageTitle,
  form,
  formSectionRef,
  editTabRef,
  activeTab,
  selectedTemplate,
  selectedTemplateOption,
  templateOptions,
  currentPlanTemplateDuration,
  allCategoriesExpanded,
  templateError,
  templateErrorMessage,
  planCategoryGroups,
  totalAmount,
  hasDuplicateItems,
  lastAddedCategoryId,
  setCategoryRef,
  isShareDialogOpen,
  isExportDialogOpen,
  showCancelDialog,
  showDeleteDialog,
  deletePlanMutation,
  hasOpenedExpenseDialog,
  showExpenseDialog,
  selectedCategory,
  handleSavePlan,
  onTemplateSelected,
  handlePlanExport,
  toggleAllCategories,
  handleUpdateItem,
  handleRemoveItem,
  handleAddItem,
  goBack,
  onPlanShared,
  cancelPlan,
  deletePlan,
  refreshPlanData,
  retryPlanLoad,
  openExpenseRegistrationFromCategory,
  openExpenseRegistrationFromItem,
} = usePlanPageState()

useMeta(() => ({
  title: pageTitle.value || 'Plan',
}))
</script>
