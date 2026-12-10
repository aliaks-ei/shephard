import { mount, flushPromises } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { it, expect, vi, beforeEach, describe } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { ref } from 'vue'
import TemplatePage from './TemplatePage.vue'
import type { Category, TemplateWithItems } from 'src/api'
import type { TemplateItemUI } from 'src/types'
import type { TemplateCategoryGroup } from 'src/composables/useTemplateItems'

installQuasarPlugin()

beforeEach(() => {
  createTestingPinia({ createSpy: vi.fn })
})

const mockRouterPush = vi.fn()
const mockRoute = {
  name: 'edit-template',
  params: { id: 'template-1' },
}

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  useRoute: () => mockRoute,
}))

vi.mock('src/composables/useError', () => ({
  useError: () => ({
    handleError: vi.fn(),
  }),
}))

vi.mock('src/utils/currency', () => ({
  formatCurrency: vi.fn((amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`),
}))

const mockCategoriesRef = ref([
  {
    id: 'cat-1',
    name: 'Food',
    color: '#FF5722',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
    templates: [],
  },
  {
    id: 'cat-2',
    name: 'Transport',
    color: '#2196F3',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-02T00:00:00Z',
    updated_at: '2023-01-02T00:00:00Z',
    templates: [],
  },
])

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: mockCategoriesRef,
    getCategoryById: vi.fn((id: string) => mockCategoriesRef.value.find((c) => c.id === id)),
    isPending: ref(false),
    categoriesMap: ref(new Map()),
    sortedCategories: ref([]),
    categoryCount: ref(0),
    data: ref(null),
  })),
}))

vi.mock('src/queries/templates', () => ({
  useDeleteTemplateMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
}))

vi.mock('src/queries/sharing', () => ({
  useSharedUsersQuery: vi.fn(() => ({
    data: ref([]),
    isPending: ref(false),
  })),
  useShareEntityMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
  useUnshareEntityMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
  useUpdatePermissionMutation: vi.fn(() => ({
    mutateAsync: vi.fn(),
    isPending: ref(false),
  })),
  useSearchUsersQuery: vi.fn(() => ({
    data: ref([]),
    isPending: ref(false),
  })),
}))

const mockUseTemplate = {
  currentTemplate: ref<TemplateWithItems | null>(null),
  isTemplateLoading: ref(false),
  isTemplateRetrying: ref(false),
  detailState: ref<
    | { status: 'loading' }
    | { status: 'ready'; data: TemplateWithItems | null }
    | { status: 'error'; error: unknown }
  >({ status: 'ready', data: null }),
  isNewTemplate: ref(false),
  routeTemplateId: ref('template-1'),
  isOwner: ref(true),
  isReadOnlyMode: ref(false),
  isEditMode: ref(true),
  templateCurrency: ref('USD'),
  createNewTemplateWithItems: vi.fn(),
  updateExistingTemplateWithItems: vi.fn(),
  loadTemplate: vi.fn(),
}

vi.mock('src/composables/useTemplate', () => ({
  useTemplate: () => mockUseTemplate,
}))

const mockUseTemplateItems = {
  templateItems: ref<TemplateItemUI[]>([]),
  totalAmount: ref(0),
  hasItems: ref(false),
  hasValidItems: ref(false),
  hasDuplicateItems: ref(false),
  isValidForSave: ref(false),
  categoryGroups: ref<TemplateCategoryGroup[]>([]),
  addTemplateItem: vi.fn(),
  updateTemplateItem: vi.fn(),
  removeTemplateItem: vi.fn(),
  removeTemplateItemWithUndo: vi.fn(),
  loadTemplateItems: vi.fn(),
  getTemplateItemsForSave: vi.fn(() => []),
  getUsedCategoryIds: vi.fn(() => []),
}

vi.mock('src/composables/useTemplateItems', () => ({
  useTemplateItems: () => mockUseTemplateItems,
}))

const TemplateCategoryStub = {
  template: '<div class="template-category-mock" :data-category-id="categoryId"></div>',
  props: [
    'categoryId',
    'categoryName',
    'categoryColor',
    'items',
    'subtotal',
    'currency',
    'readonly',
  ],
  emits: ['update-item', 'remove-item', 'add-item'],
}

const CategorySelectionDialogStub = {
  template: '<div class="category-selection-dialog-mock" :data-model-value="modelValue"></div>',
  props: ['modelValue', 'usedCategoryIds', 'categories'],
  emits: ['update:modelValue', 'category-selected'],
}

const ShareTemplateDialogStub = {
  template:
    '<div class="share-template-dialog-mock" :data-model-value="modelValue" :data-template-id="templateId"></div>',
  props: ['modelValue', 'templateId'],
  emits: ['update:modelValue', 'shared'],
}

const mockCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Food',
    color: '#FF5722',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
  },
  {
    id: 'cat-2',
    name: 'Transport',
    color: '#2196F3',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-02T00:00:00Z',
    updated_at: '2023-01-02T00:00:00Z',
  },
]

const mockTemplate: TemplateWithItems = {
  id: 'template-1',
  name: 'Monthly Budget',
  duration: 'monthly',
  total: 1500,
  currency: 'USD',
  owner_id: 'user-1',
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
  template_items: [
    {
      id: 'item-1',
      template_id: 'template-1',
      name: 'Groceries',
      category_id: 'cat-1',
      amount: 500,
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2023-01-01T00:00:00Z',
      is_fixed_payment: true,
    },
  ],
}

const mockTemplateItems: TemplateItemUI[] = [
  {
    id: 'item-1',
    name: 'Groceries',
    categoryId: 'cat-1',
    amount: 500,
    color: '#FF5722',
    isFixedPayment: true,
  },
]

function createWrapper(
  options: {
    isNewTemplate?: boolean
    isLoading?: boolean
    isReadOnlyMode?: boolean
    isOwner?: boolean
    hasItems?: boolean
    hasDuplicates?: boolean
  } = {},
) {
  const {
    isNewTemplate = false,
    isLoading = false,
    isReadOnlyMode = false,
    isOwner = true,
    hasItems = false,
    hasDuplicates = false,
  } = options

  mockUseTemplate.isNewTemplate.value = isNewTemplate
  mockUseTemplate.isTemplateLoading.value = isLoading
  mockUseTemplate.detailState.value = isLoading
    ? { status: 'loading' }
    : { status: 'ready', data: mockUseTemplate.currentTemplate.value }
  mockUseTemplate.isReadOnlyMode.value = isReadOnlyMode
  mockUseTemplate.isOwner.value = isOwner
  mockUseTemplate.isEditMode.value = !isReadOnlyMode

  if (hasItems) {
    mockUseTemplateItems.templateItems.value = mockTemplateItems
    mockUseTemplateItems.totalAmount.value = 500
    mockUseTemplateItems.hasItems.value = true
    mockUseTemplateItems.hasValidItems.value = true
    mockUseTemplateItems.isValidForSave.value = !hasDuplicates
    mockUseTemplateItems.categoryGroups.value = [
      {
        categoryId: 'cat-1',
        categoryName: 'Food',
        categoryColor: '#FF5722',
        categoryIcon: 'eva-pricetags-outline',
        items: mockTemplateItems,
        subtotal: 500,
      },
    ]
  } else {
    mockUseTemplateItems.templateItems.value = []
    mockUseTemplateItems.totalAmount.value = 0
    mockUseTemplateItems.hasItems.value = false
    mockUseTemplateItems.hasValidItems.value = false
    mockUseTemplateItems.isValidForSave.value = false
    mockUseTemplateItems.categoryGroups.value = []
  }

  mockUseTemplateItems.hasDuplicateItems.value = hasDuplicates

  const wrapper = mount(TemplatePage, {
    global: {
      stubs: {
        TemplateCategory: TemplateCategoryStub,
        CategorySelectionDialog: CategorySelectionDialogStub,
        ShareTemplateDialog: ShareTemplateDialogStub,
        ExportDialog: {
          template: '<div class="export-dialog-mock" :data-model-value="modelValue"></div>',
          props: ['modelValue'],
          emits: ['update:modelValue', 'select-format'],
        },
        QForm: {
          template: '<form @submit.prevent="$emit(\'submit\')"><slot /></form>',
          emits: ['submit'],
          methods: {
            validate: vi.fn(() => Promise.resolve(true)),
          },
        },
        QCard: {
          template: '<div class="q-card"><slot /></div>',
        },
        QToolbar: {
          template: '<div class="q-toolbar"><slot /></div>',
        },
        QToolbarTitle: {
          template: '<div class="q-toolbar-title"><slot /></div>',
        },
        QBtn: {
          template:
            '<button class="q-btn" @click="$emit(\'click\')" :loading="loading" :data-loading="loading" :data-to="to" :data-label="label">{{ label }}<slot /></button>',
          props: [
            'loading',
            'color',
            'icon',
            'label',
            'unelevated',
            'flat',
            'round',
            'dense',
            'size',
            'to',
            'type',
          ],
          emits: ['click'],
        },
        QSelect: {
          template:
            '<select class="q-select" :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)" :data-options="options"></select>',
          props: ['modelValue', 'options', 'outlined', 'emitValue', 'mapOptions'],
          emits: ['update:modelValue'],
        },
        QInput: {
          template:
            '<input class="q-input" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" :readonly="readonly" :data-label="label" />',
          props: ['modelValue', 'label', 'outlined', 'rules', 'readonly'],
          emits: ['update:modelValue'],
        },
        QIcon: {
          template: '<i class="q-icon" :data-name="name" :data-size="size"></i>',
          props: ['name', 'size'],
        },
        QChip: {
          template: '<div class="q-chip" :data-label="label" :data-color="color">{{ label }}</div>',
          props: ['label', 'color', 'textColor', 'size', 'ripple', 'outline'],
        },
        QBanner: {
          template: '<div class="q-banner"><slot name="avatar" /><slot /></div>',
        },
        QSeparator: {
          template: '<hr class="q-separator" />',
        },
        QSkeleton: {
          template:
            '<div class="q-skeleton" :data-type="type" :data-width="width" :data-height="height"></div>',
          props: ['type', 'width', 'height'],
        },
        QSpinnerHourglass: {
          template: '<div class="q-spinner-hourglass"></div>',
        },
        QBreadcrumbs: {
          template: '<div class="q-breadcrumbs"><slot /></div>',
        },
        QBreadcrumbsEl: {
          template:
            '<div class="q-breadcrumbs-el" :data-label="label" :data-icon="icon" :data-to="to">{{ label }}</div>',
          props: ['label', 'icon', 'to'],
        },
        ActionsFab: {
          template:
            '<div v-if="visible" class="actions-fab" :data-model-value="modelValue" :data-visible="visible"><button v-for="action in visibleActions" :key="action.key" :data-label="action.label" @click="$emit(\'action-clicked\', action.key); action.handler()">{{ action.label }}</button></div>',
          props: ['modelValue', 'actions', 'visible'],
          emits: ['update:modelValue', 'action-clicked'],
          computed: {
            visibleActions() {
              return this.actions.filter((action: { visible: boolean }) => action.visible !== false)
            },
          },
        },
        ActionBar: {
          template:
            '<div v-if="visible" class="action-bar"><button v-for="action in visibleActions" :key="action.key" :data-label="action.label" @click="$emit(\'action-clicked\', action.key); action.handler()">{{ action.label }}</button></div>',
          props: ['actions', 'visible'],
          emits: ['action-clicked'],
          computed: {
            visibleActions() {
              return this.actions.filter(
                (action: { visible?: boolean }) => action.visible !== false,
              )
            },
          },
        },
        DetailMobileActionBar: {
          template:
            '<div v-if="visible" class="detail-mobile-action-bar"><button v-for="action in visibleActions" :key="action.key" :data-label="action.label" @click="$emit(\'action-clicked\', action.key); action.handler()">{{ action.label }}</button></div>',
          props: ['actions', 'visible'],
          emits: ['action-clicked'],
          computed: {
            visibleActions() {
              return this.actions.filter(
                (action: { visible?: boolean }) => action.visible !== false,
              )
            },
          },
        },
      },
    },
  })

  return { wrapper }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockRoute.name = 'edit-template'
  mockRoute.params = { id: 'template-1' }

  mockUseTemplate.loadTemplate.mockResolvedValue(mockTemplate)
  mockUseTemplate.currentTemplate.value = mockTemplate
  mockUseTemplate.detailState.value = { status: 'ready', data: mockTemplate }
  mockUseTemplate.createNewTemplateWithItems.mockResolvedValue(true)
  mockUseTemplate.updateExistingTemplateWithItems.mockResolvedValue(true)
})

describe('TemplatePage', () => {
  it('uses the detail query data instead of calling loadTemplate', async () => {
    createWrapper()
    await flushPromises()

    expect(mockUseTemplate.loadTemplate).not.toHaveBeenCalled()
    expect(mockUseTemplateItems.loadTemplateItems).toHaveBeenCalledWith(mockTemplate)
  })

  it('shows the loading skeleton instead of the form while loading', () => {
    const { wrapper } = createWrapper({ isLoading: true })

    expect(wrapper.findAll('.q-skeleton').length).toBeGreaterThan(0)
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('renders the edit form with the empty categories state', () => {
    const { wrapper } = createWrapper()

    expect(wrapper.find('form').exists()).toBe(true)
    expect(wrapper.find('.q-select').exists()).toBe(true)
    expect(wrapper.text()).toContain('No categories yet')
    expect(wrapper.text()).not.toContain('Read-only access')
  })

  it('renders the read-only view instead of the form', () => {
    const { wrapper } = createWrapper({ isReadOnlyMode: true, hasItems: true })

    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.find('.q-input[readonly]').exists()).toBe(true)
    expect(wrapper.find('.q-chip').exists()).toBe(true)
    expect(wrapper.text()).toContain('Read-only access')
  })

  it.each([
    { title: 'Create template', options: { isNewTemplate: true } },
    { title: 'View Template', options: { isReadOnlyMode: true } },
  ])('shows the page title "$title"', ({ title, options }) => {
    const { wrapper } = createWrapper(options)

    expect(wrapper.text()).toContain(title)
  })

  it('renders categories with totals when items exist', () => {
    const { wrapper } = createWrapper({ hasItems: true })

    const categories = wrapper.findAllComponents(TemplateCategoryStub)
    expect(categories).toHaveLength(1)
    expect(categories[0]!.props()).toMatchObject({
      categoryId: 'cat-1',
      categoryName: 'Food',
      categoryColor: '#FF5722',
      currency: 'USD',
      readonly: false,
    })
    expect(wrapper.text()).toContain('Total across 1 category')
    expect(wrapper.text()).toContain('USD 500.00')
  })

  it('shows the duplicate items warning when duplicates exist', () => {
    const { wrapper } = createWrapper({ hasItems: true, hasDuplicates: true })

    expect(wrapper.text()).toContain('You have duplicate item names')
  })

  it('opens the category selection dialog and adds the selected category', async () => {
    const { wrapper } = createWrapper()

    await wrapper.find('[data-label="Add Your First Category"]').trigger('click')

    const dialog = wrapper.findComponent(CategorySelectionDialogStub)
    expect(dialog.attributes('data-model-value')).toBe('true')

    await dialog.vm.$emit('category-selected', mockCategories[0])

    expect(mockUseTemplateItems.addTemplateItem).toHaveBeenCalledWith(
      mockCategories[0]?.id,
      mockCategories[0]?.color,
    )
  })

  it('forwards item updates, removals and additions from categories', async () => {
    const { wrapper } = createWrapper({ hasItems: true })

    const category = wrapper.findComponent(TemplateCategoryStub)
    await category.vm.$emit('update-item', 'item-1', { name: 'Updated Item' })
    await category.vm.$emit('remove-item', 'item-1')
    await category.vm.$emit('add-item', 'cat-1', '#FF5722', { name: 'Rent', amount: 900 })

    expect(mockUseTemplateItems.updateTemplateItem).toHaveBeenCalledWith('item-1', {
      name: 'Updated Item',
    })
    expect(mockUseTemplateItems.removeTemplateItemWithUndo).toHaveBeenCalledWith('item-1')
    expect(mockUseTemplateItems.addTemplateItem).toHaveBeenCalledWith('cat-1', '#FF5722', {
      name: 'Rent',
      amount: 900,
    })
  })

  it('navigates back to the templates list', async () => {
    const { wrapper } = createWrapper()

    await wrapper.find('.q-btn').trigger('click')

    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'templates' })
  })

  it.each([
    { name: 'an owner', options: { isOwner: true }, shown: true },
    { name: 'an edit collaborator', options: { isOwner: false }, shown: false },
    { name: 'a new template', options: { isNewTemplate: true }, shown: false },
    { name: 'read-only mode', options: { isReadOnlyMode: true }, shown: false },
  ])('Share button visibility for $name', ({ options, shown }) => {
    const { wrapper } = createWrapper(options)

    expect(wrapper.find('[data-label="Share"]').exists()).toBe(shown)
  })

  it.each([
    { name: 'read-only mode', options: { isReadOnlyMode: true }, shown: true },
    { name: 'a new template', options: { isNewTemplate: true }, shown: false },
  ])('Export button visibility for $name', ({ options, shown }) => {
    const { wrapper } = createWrapper(options)

    expect(wrapper.find('[data-label="Export"]').exists()).toBe(shown)
  })

  it('opens the share dialog from the Share action', async () => {
    const { wrapper } = createWrapper({ isOwner: true })

    await wrapper.find('[data-label="Share"]').trigger('click')

    expect(wrapper.findComponent(ShareTemplateDialogStub).attributes('data-model-value')).toBe(
      'true',
    )
  })

  it('does not save when validation fails', async () => {
    const { wrapper } = createWrapper()
    mockUseTemplateItems.isValidForSave.value = false
    mockUseTemplateItems.hasValidItems.value = false

    await wrapper.find('form').trigger('submit')

    expect(mockUseTemplate.createNewTemplateWithItems).not.toHaveBeenCalled()
    expect(mockUseTemplate.updateExistingTemplateWithItems).not.toHaveBeenCalled()
  })
})
