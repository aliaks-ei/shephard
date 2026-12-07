/**
 * Base UI item type for both templates and plans
 */
export type BaseItemUI = {
  id: string
  name: string
  categoryId: string
  amount: number
  color: string
  isFixedPayment: boolean
}

/**
 * Name and amount typed in the quick-add row of a category
 */
export type ItemDraft = {
  name: string
  amount: number
}

/**
 * Base category UI type for both templates and plans
 */
export type BaseCategoryUI = {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  items: BaseItemUI[]
  subtotal: number
}

/**
 * Template-specific item UI (extends base)
 */
export type TemplateItemUI = BaseItemUI

/**
 * Plan-specific item UI (extends base)
 */
export type PlanItemUI = BaseItemUI

/**
 * Template-specific category UI (extends base)
 */
export type TemplateCategoryUI = BaseCategoryUI & {
  items: TemplateItemUI[]
}

/**
 * Plan-specific category UI (extends base)
 */
export type PlanCategoryUI = BaseCategoryUI & {
  items: PlanItemUI[]
}

/**
 * Category budget information with planned vs actual amounts
 * Used for tracking expense progress against plan items
 */
export type CategoryBudget = {
  categoryId: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
  plannedAmount: number
  actualAmount: number
  remainingAmount: number
  expenseCount: number
}
