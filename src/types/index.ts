export type { GoogleSignInResponse } from './global'
export type { ActionBarAction, PlanOption } from './actions'
export type {
  BaseItemUI,
  ItemDraft,
  BaseCategoryUI,
  TemplateItemUI,
  TemplateCategoryUI,
  PlanItemUI,
  PlanCategoryUI,
  CategoryBudget,
} from './ui'
export type {
  NotificationType,
  NotificationEntityType,
  NotificationPayload,
  NotificationPushPreferences,
  PartialNotificationPushPreferences,
} from './notifications'

export type ActionResult<T = void> = T extends void
  ? { success: boolean; error?: unknown }
  : { success: boolean; data?: T; error?: unknown }
