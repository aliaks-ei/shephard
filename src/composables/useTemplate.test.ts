import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useTemplate } from './useTemplate'
import { useUserStore } from 'src/stores/user'
import type { TemplateWithItems } from 'src/api'
import { defaultNotificationPushPreferences } from 'src/types/notifications'
import { setupTestingPinia } from 'test/helpers/pinia-mocks'

// Simple inline helpers for this test
const createMockUserProfile = (id: string) => ({
  id,
  email: `user-${id}@example.com`,
  displayName: `User ${id}`,
  avatarUrl: undefined,
  nameInitial: 'U',
  authProvider: 'email' as const,
  createdAt: '2024-01-01',
  updatedAt: '2024-01-01',
  isEmailVerified: true,
  formattedCreatedAt: 'Jan 1, 2024',
  preferences: createMockPreferences(),
})

const createMockPreferences = (currency = 'USD') => ({
  currency,
  theme: 'light' as const,
  pushNotificationsEnabled: true,
  pushNotificationsByType: { ...defaultNotificationPushPreferences },
  isPrivacyModeEnabled: false,
})

const mockRoute = ref<{
  name: string
  params: Record<string, string | string[] | undefined>
}>({
  name: 'template',
  params: { id: 'template-123' },
})

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute.value,
}))

const mockEmitNotificationEvent = vi.hoisted(() => vi.fn())

vi.mock('src/composables/useNotificationEvents', () => ({
  useNotificationEvents: () => ({
    emitNotificationEvent: mockEmitNotificationEvent,
  }),
}))

const {
  mockCreateTemplateWithItemsMutation,
  mockUpdateTemplateWithItemsMutation,
  mockTemplateDetailQuery,
} = vi.hoisted(() => {
  const templateDetailData: { value: unknown } = { value: null }

  return {
    mockCreateTemplateWithItemsMutation: { mutateAsync: vi.fn() },
    mockUpdateTemplateWithItemsMutation: { mutateAsync: vi.fn() },
    mockTemplateDetailQuery: {
      data: templateDetailData,
      refetch: vi.fn(),
      isPending: { value: false },
    },
  }
})

vi.mock('src/queries/templates', () => ({
  useTemplateDetailQuery: () => mockTemplateDetailQuery,
  useCreateTemplateWithItemsMutation: () => mockCreateTemplateWithItemsMutation,
  useUpdateTemplateWithItemsMutation: () => mockUpdateTemplateWithItemsMutation,
}))

beforeEach(() => {
  setupTestingPinia()
  mockRoute.value = {
    name: 'template',
    params: { id: 'template-123' },
  }

  mockCreateTemplateWithItemsMutation.mutateAsync.mockReset()
  mockUpdateTemplateWithItemsMutation.mutateAsync.mockReset()
  mockEmitNotificationEvent.mockReset().mockResolvedValue(true)
  mockTemplateDetailQuery.refetch.mockReset()
  mockTemplateDetailQuery.data.value = null
})

const createTemplateData = (overrides: Record<string, unknown> = {}) => ({
  id: 'template-1',
  owner_id: 'user-123',
  name: 'Test Template',
  duration: 'monthly',
  total: 1000,
  currency: 'USD',
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  template_items: [],
  ...overrides,
})

describe('route state', () => {
  it.each([
    { route: { name: 'new-template', params: {} }, isNew: true, id: null },
    {
      route: { name: 'template', params: { id: 'template-456' } },
      isNew: false,
      id: 'template-456',
    },
    { route: { name: 'template', params: { id: ['array-id'] } }, isNew: false, id: null },
    { route: { name: 'template', params: {} }, isNew: false, id: null },
  ])(
    'derives isNewTemplate=$isNew and routeTemplateId=$id from $route.params',
    ({ route, isNew, id }) => {
      mockRoute.value = route

      const { isNewTemplate, routeTemplateId } = useTemplate()

      expect(isNewTemplate.value).toBe(isNew)
      expect(routeTemplateId.value).toBe(id)
    },
  )
})

describe('ownership and edit mode', () => {
  it.each([
    { name: 'owner', profileId: 'user-123', data: {}, isOwner: true, isEditMode: true },
    {
      name: 'edit collaborator',
      profileId: 'user-123',
      data: { owner_id: 'user-456', permission_level: 'edit' },
      isOwner: false,
      isEditMode: true,
    },
    {
      name: 'view collaborator',
      profileId: 'user-123',
      data: { owner_id: 'user-456', permission_level: 'view' },
      isOwner: false,
      isEditMode: false,
    },
    {
      name: 'missing user profile',
      profileId: null,
      data: { owner_id: 'user-456' },
      isOwner: false,
      isEditMode: false,
    },
    {
      name: 'missing template',
      profileId: 'user-123',
      data: null,
      isOwner: false,
      isEditMode: false,
    },
  ])('derives permissions for $name', ({ profileId, data, isOwner, isEditMode }) => {
    vi.mocked(useUserStore()).userProfile = profileId ? createMockUserProfile(profileId) : null
    mockTemplateDetailQuery.data.value = data ? createTemplateData(data) : null

    const composable = useTemplate()

    expect(composable.isOwner.value).toBe(isOwner)
    expect(composable.isEditMode.value).toBe(isEditMode)
  })

  it('enables edit mode for new templates', () => {
    mockRoute.value = { name: 'new-template', params: {} }

    expect(useTemplate().isEditMode.value).toBe(true)
  })
})

describe('template currency', () => {
  it('uses user preference currency for new templates', () => {
    mockRoute.value = { name: 'new-template', params: {} }
    vi.mocked(useUserStore()).preferences.preferences = createMockPreferences('EUR')

    expect(useTemplate().templateCurrency.value).toBe('EUR')
  })

  it('uses template currency for existing templates', () => {
    mockTemplateDetailQuery.data.value = createTemplateData({ currency: 'GBP' })

    expect(useTemplate().templateCurrency.value).toBe('GBP')
  })
})

describe('createNewTemplateWithItems', () => {
  it('creates the template and items in one mutation', async () => {
    const userStore = useUserStore()
    vi.mocked(userStore).userProfile = createMockUserProfile('user-123')

    const mockTemplate = { id: 'new-template-id', name: 'Test Template' }
    const mockItems = [
      { name: 'Item 1', category_id: 'cat-1', amount: 100, is_fixed_payment: true },
      { name: 'Item 2', category_id: 'cat-2', amount: 200, is_fixed_payment: true },
    ]

    mockCreateTemplateWithItemsMutation.mutateAsync.mockResolvedValue({
      ...mockTemplate,
      template_items: mockItems,
    })

    const { createNewTemplateWithItems } = useTemplate()

    const result = await createNewTemplateWithItems(
      'Test Template',
      'monthly',
      'EUR',
      300,
      mockItems,
    )

    expect(result.success).toBe(true)
    expect(mockCreateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      template: {
        name: 'Test Template',
        duration: 'monthly',
        currency: 'EUR',
        total: 300,
      },
      items: [
        {
          name: 'Item 1',
          category_id: 'cat-1',
          amount: 100,
          is_fixed_payment: true,
        },
        {
          name: 'Item 2',
          category_id: 'cat-2',
          amount: 200,
          is_fixed_payment: true,
        },
      ],
    })
  })

  it('returns false when template creation fails', async () => {
    const userStore = useUserStore()
    vi.mocked(userStore).userProfile = createMockUserProfile('user-123')

    mockCreateTemplateWithItemsMutation.mutateAsync.mockRejectedValue(new Error('fail'))

    const { createNewTemplateWithItems } = useTemplate()

    const result = await createNewTemplateWithItems('Test Template', 'monthly', 'EUR', 300, [])

    expect(result.success).toBe(false)
  })

  it('handles template creation with no items', async () => {
    const userStore = useUserStore()
    vi.mocked(userStore).userProfile = createMockUserProfile('user-123')

    const mockTemplate = { id: 'new-template-id', name: 'Test Template' }

    mockCreateTemplateWithItemsMutation.mutateAsync.mockResolvedValue({
      ...mockTemplate,
      template_items: [],
    })

    const { createNewTemplateWithItems } = useTemplate()

    const result = await createNewTemplateWithItems('Test Template', 'monthly', 'EUR', 0, [])

    expect(result.success).toBe(true)
    expect(mockCreateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      template: {
        name: 'Test Template',
        duration: 'monthly',
        currency: 'EUR',
        total: 0,
      },
      items: [],
    })
  })
})

describe('updateExistingTemplateWithItems', () => {
  it('updates template and replaces items successfully', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    const existingItems = [
      { id: 'item-1', name: 'Old Item 1' },
      { id: 'item-2', name: 'Old Item 2' },
    ]
    const newItems = [
      { name: 'New Item 1', category_id: 'cat-1', amount: 150, is_fixed_payment: true },
      { name: 'New Item 2', category_id: 'cat-2', amount: 250, is_fixed_payment: true },
    ]

    mockTemplateDetailQuery.data.value = {
      id: 'template-123',
      owner_id: 'user-123',
      name: 'Test Template',
      duration: 'monthly',
      total: 1000,
      currency: 'USD',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      template_items: existingItems,
    }

    const mockTemplate = {
      id: 'template-123',
      name: 'Updated Template',
      template_items: newItems,
    }
    mockUpdateTemplateWithItemsMutation.mutateAsync.mockResolvedValue(mockTemplate)

    const { updateExistingTemplateWithItems } = useTemplate()

    const result = await updateExistingTemplateWithItems(
      'Updated Template',
      'weekly',
      'EUR',
      400,
      newItems,
    )

    expect(result.success).toBe(true)
    expect(mockUpdateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      id: 'template-123',
      updates: {
        name: 'Updated Template',
        duration: 'weekly',
        currency: 'EUR',
        total: 400,
      },
      items: newItems,
    })
    expect(mockEmitNotificationEvent).toHaveBeenCalledWith({
      type: 'shared_template_updated',
      entityType: 'template',
      entityId: 'template-123',
    })
  })

  it('returns false when no route template ID', async () => {
    mockRoute.value = { name: 'template', params: {} }

    const { updateExistingTemplateWithItems } = useTemplate()

    const result = await updateExistingTemplateWithItems('Test', 'monthly', 'EUR', 100, [])

    expect(result.success).toBe(false)
    expect(mockEmitNotificationEvent).not.toHaveBeenCalled()
  })

  it('returns false when no current template', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    mockTemplateDetailQuery.data.value = null

    const { updateExistingTemplateWithItems } = useTemplate()

    const result = await updateExistingTemplateWithItems('Test', 'monthly', 'EUR', 100, [])

    expect(result.success).toBe(false)
    expect(mockEmitNotificationEvent).not.toHaveBeenCalled()
  })

  it('returns false when template update fails', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    mockTemplateDetailQuery.data.value = {
      id: 'template-123',
      owner_id: 'user-123',
      name: 'Test Template',
      duration: 'monthly',
      total: 1000,
      currency: 'USD',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      template_items: [],
    }

    const { updateExistingTemplateWithItems } = useTemplate()

    mockUpdateTemplateWithItemsMutation.mutateAsync.mockRejectedValue(new Error('fail'))

    const result = await updateExistingTemplateWithItems('Test', 'monthly', 'EUR', 100, [])

    expect(result.success).toBe(false)
  })

  it('handles update with no new items', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    const existingItems = [{ id: 'item-1', name: 'Old Item' }]

    mockTemplateDetailQuery.data.value = {
      id: 'template-123',
      owner_id: 'user-123',
      name: 'Test Template',
      duration: 'monthly',
      total: 1000,
      currency: 'USD',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      template_items: existingItems,
    }

    const mockTemplate = { id: 'template-123', name: 'Updated Template', template_items: [] }
    mockUpdateTemplateWithItemsMutation.mutateAsync.mockResolvedValue(mockTemplate)

    const { updateExistingTemplateWithItems } = useTemplate()

    const result = await updateExistingTemplateWithItems('Updated Template', 'weekly', 'EUR', 0, [])

    expect(result.success).toBe(true)
    expect(mockUpdateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      id: 'template-123',
      updates: {
        name: 'Updated Template',
        duration: 'weekly',
        currency: 'EUR',
        total: 0,
      },
      items: [],
    })
  })
})

describe('loadTemplate', () => {
  it('returns null for new templates', async () => {
    mockRoute.value = { name: 'new-template', params: {} }

    const { loadTemplate } = useTemplate()

    const result = await loadTemplate()

    expect(result).toBeNull()
  })

  it('returns null when no route template ID', async () => {
    mockRoute.value = { name: 'template', params: {} }

    const { loadTemplate } = useTemplate()

    const result = await loadTemplate()

    expect(result).toBeNull()
  })

  it('loads template successfully', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    const mockTemplate = {
      id: 'template-123',
      owner_id: 'user-123',
      name: 'Loaded Template',
      duration: 'monthly',
      total: 1000,
      currency: 'USD',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      template_items: [],
    }

    mockTemplateDetailQuery.refetch.mockImplementation(() => {
      mockTemplateDetailQuery.data.value = mockTemplate
      return Promise.resolve({ data: mockTemplate })
    })

    const { currentTemplate, loadTemplate } = useTemplate()

    const result = await loadTemplate()

    expect(result).toEqual(mockTemplate)
    expect(currentTemplate.value).toEqual(mockTemplate)
    expect(mockTemplateDetailQuery.refetch).toHaveBeenCalled()
  })

  it('handles load failure', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-123' } }

    mockTemplateDetailQuery.refetch.mockImplementation(() => {
      mockTemplateDetailQuery.data.value = null
      return Promise.resolve({ data: null })
    })

    const { currentTemplate, loadTemplate } = useTemplate()

    const result = await loadTemplate()

    expect(result).toBeNull()
    expect(currentTemplate.value).toBeNull()
  })
})

describe('integration scenarios', () => {
  it('handles complete new template creation workflow', async () => {
    mockRoute.value = { name: 'new-template', params: {} }

    const userStore = useUserStore()
    vi.mocked(userStore).userProfile = createMockUserProfile('user-123')
    vi.mocked(userStore).preferences.preferences = createMockPreferences('EUR')

    const mockTemplate = { id: 'new-template-id', name: 'My Budget' }
    const templateItems = [
      { name: 'Groceries', category_id: 'food-cat', amount: 400, is_fixed_payment: true },
      { name: 'Rent', category_id: 'housing-cat', amount: 1200, is_fixed_payment: true },
    ]

    mockCreateTemplateWithItemsMutation.mutateAsync.mockResolvedValue({
      ...mockTemplate,
      template_items: templateItems,
    })

    const { isNewTemplate, templateCurrency, createNewTemplateWithItems } = useTemplate()

    expect(isNewTemplate.value).toBe(true)
    expect(templateCurrency.value).toBe('EUR')

    const result = await createNewTemplateWithItems(
      'My Budget',
      'monthly',
      'EUR',
      1600,
      templateItems,
    )

    expect(result.success).toBe(true)
    expect(mockCreateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      template: {
        name: 'My Budget',
        duration: 'monthly',
        currency: 'EUR',
        total: 1600,
      },
      items: templateItems,
    })
  })

  it('handles complete existing template edit workflow', async () => {
    mockRoute.value = { name: 'template', params: { id: 'template-456' } }

    const userStore = useUserStore()
    vi.mocked(userStore).userProfile = createMockUserProfile('user-123')

    const existingTemplate = {
      id: 'template-456',
      owner_id: 'user-123',
      name: 'Old Budget',
      duration: 'monthly',
      total: 1000,
      currency: 'USD',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
      template_items: [
        { id: 'item-1', name: 'Old Item 1' },
        { id: 'item-2', name: 'Old Item 2' },
      ],
    } as TemplateWithItems

    const newItems = [
      { name: 'Updated Groceries', category_id: 'food-cat', amount: 500, is_fixed_payment: true },
    ]
    const updatedTemplate = {
      id: 'template-456',
      name: 'New Budget',
      template_items: newItems,
    }

    mockTemplateDetailQuery.refetch.mockImplementation(() => {
      mockTemplateDetailQuery.data.value = existingTemplate
      return Promise.resolve({ data: existingTemplate })
    })
    mockUpdateTemplateWithItemsMutation.mutateAsync.mockResolvedValue(updatedTemplate)

    const {
      isNewTemplate,
      isOwner,
      isEditMode,
      templateCurrency,
      loadTemplate,
      updateExistingTemplateWithItems,
    } = useTemplate()

    expect(isNewTemplate.value).toBe(false)

    const loadResult = await loadTemplate()
    expect(loadResult).toEqual(existingTemplate)
    expect(isOwner.value).toBe(true)
    expect(isEditMode.value).toBe(true)
    expect(templateCurrency.value).toBe('USD')

    const updateResult = await updateExistingTemplateWithItems(
      'New Budget',
      'weekly',
      'EUR',
      500,
      newItems,
    )

    expect(updateResult.success).toBe(true)
    expect(mockUpdateTemplateWithItemsMutation.mutateAsync).toHaveBeenCalledWith({
      id: 'template-456',
      updates: {
        name: 'New Budget',
        duration: 'weekly',
        currency: 'EUR',
        total: 500,
      },
      items: newItems,
    })
  })
})
