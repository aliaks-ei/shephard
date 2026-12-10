import { mount } from '@vue/test-utils'
import { it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { ref, computed } from 'vue'
import TemplatesPage from './TemplatesPage.vue'
import { useTemplates } from 'src/composables/useTemplates'
import { queryKeys } from 'src/queries/query-keys'
import type { TemplateWithPermission } from 'src/api'
import { setupTestingPinia } from 'test/helpers/pinia-mocks'
import { createMockTemplates } from 'test/fixtures'
import { getTemplateWithItems } from 'src/api'

vi.mock('src/api', async () => {
  const actual = await vi.importActual('src/api')
  return {
    ...actual,
    getTemplateWithItems: vi.fn(),
  }
})

const mockInvalidateQueries = vi.fn().mockResolvedValue(undefined)

vi.mock('@tanstack/vue-query', async () => {
  const actual = await vi.importActual('@tanstack/vue-query')
  return {
    ...actual,
    useQueryClient: vi.fn(() => ({
      invalidateQueries: mockInvalidateQueries,
    })),
  }
})

vi.mock('src/queries/templates', () => ({
  useTemplateItemSummariesQuery: vi.fn(() => ({ summaries: ref([]) })),
}))

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
  useRoute: () => ({ path: '/templates', query: {} }),
}))

vi.mock('src/queries/categories', () => ({
  useCategoriesQuery: vi.fn(() => ({
    categories: ref([
      {
        id: 'cat-1',
        name: 'Food',
        color: '#FF5722',
        icon: 'eva-pricetags-outline',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
      },
    ]),
  })),
}))

vi.mock('src/stores/user', () => ({
  useUserStore: vi.fn(() => ({
    userProfile: { id: 'user-1' },
  })),
}))

const mockTemplatesShowError = vi.fn()
const mockTemplatesShowSuccess = vi.fn()

vi.mock('src/composables/useBanner', () => ({
  useBanner: vi.fn(() => ({
    showError: mockTemplatesShowError,
    showSuccess: mockTemplatesShowSuccess,
  })),
}))

installQuasarPlugin()

vi.mock('src/composables/useTemplates')

const TemplatesGroupStub = {
  template: `
    <div
      class="templates-group-mock"
      :data-title="title"
      :data-templates-count="templates ? templates.length : 0"
      :data-chip-color="chipColor"
    >
      <div v-for="template in templates" :key="template.id" class="template-item">
        <button @click="$emit('edit', template.id)" class="edit-btn">Edit</button>
        <button @click="$emit('export', template.id)" class="export-btn">Export</button>
        <button @click="$emit('delete', template)" class="delete-btn">Delete</button>
        <button @click="$emit('share', template.id)" class="share-btn">Share</button>
      </div>
    </div>
  `,
  props: ['title', 'templates', 'chipColor'],
  emits: ['edit', 'export', 'delete', 'share'],
}

const ShareTemplateDialogStub = {
  template: `
    <div
      class="share-dialog-mock"
      :data-model-value="modelValue"
      :data-template-id="templateId"
    >
      <button @click="$emit('shared')" class="share-confirm-btn">Share</button>
    </div>
  `,
  props: ['modelValue', 'templateId'],
  emits: ['update:modelValue', 'shared'],
}

const ExportDialogStub = {
  template: `
    <div
      class="export-dialog-mock"
      :data-model-value="modelValue"
    >
      <button @click="$emit('select-format', 'json')" class="export-json-btn">Export JSON</button>
    </div>
  `,
  props: ['modelValue'],
  emits: ['update:modelValue', 'select-format'],
}

const SearchAndSortStub = {
  template: `
    <div class="search-and-sort-mock">
      <input
        class="search-input"
        :value="searchQuery"
        @input="$emit('update:searchQuery', $event.target.value)"
        :placeholder="searchPlaceholder"
      />
      <select
        class="sort-select"
        :value="sortBy"
        @change="$emit('update:sortBy', $event.target.value)"
      >
        <option v-for="option in sortOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>
  `,
  props: ['searchQuery', 'sortBy', 'searchPlaceholder', 'sortOptions'],
  emits: ['update:searchQuery', 'update:sortBy'],
}

const ListPageSkeletonStub = {
  template: '<div class="list-page-skeleton-mock"></div>',
}

const EmptyStateStub = {
  template: `
    <div class="empty-state-mock" :data-has-search-query="hasSearchQuery">
      <div class="empty-state-content">
        <i v-if="hasSearchQuery" :data-name="searchIcon"></i>
        <i v-else :data-name="emptyIcon"></i>
        <h3>{{ hasSearchQuery ? searchTitle : emptyTitle }}</h3>
        <p>{{ hasSearchQuery ? searchDescription : emptyDescription }}</p>
        <button v-if="hasSearchQuery" @click="$emit('clear-search')" class="clear-search-btn">
          Clear search
        </button>
        <button v-else @click="$emit('create')" class="create-btn">
          {{ createButtonLabel }}
        </button>
      </div>
    </div>
  `,
  props: [
    'illustration',
    'hasSearchQuery',
    'searchIcon',
    'emptyIcon',
    'searchTitle',
    'emptyTitle',
    'searchDescription',
    'emptyDescription',
    'createButtonLabel',
  ],
  emits: ['clear-search', 'create'],
}

const mockOwnedTemplates = createMockTemplates(2).map((template, index) => ({
  ...template,
  permission_level: 'owner' as const,
  is_shared: index === 1,
}))

const mockSharedTemplates = createMockTemplates(1).map((template) => ({
  ...template,
  id: 'template-3',
  name: 'Team Lunch',
  owner_id: 'user-2',
  permission_level: 'edit' as const,
  is_shared: true,
}))

function createWrapper(
  options: {
    ownedTemplates?: TemplateWithPermission[]
    sharedTemplates?: TemplateWithPermission[]
    isLoading?: boolean
    hasTemplates?: boolean
    searchQuery?: string
    sortBy?: string
    hasLoadError?: boolean
  } = {},
) {
  const {
    ownedTemplates = [],
    sharedTemplates = [],
    isLoading = false,
    hasTemplates = false,
    searchQuery = '',
    sortBy = 'name',
    hasLoadError = false,
  } = options

  const mockTemplatesReturn = {
    searchQuery: ref(searchQuery),
    sortBy: ref(sortBy),
    areItemsLoading: computed(() => isLoading),
    hasLoadError: computed(() => hasLoadError),
    isRetrying: computed(() => false),
    filteredAndSortedOwnedItems: computed(() => ownedTemplates),
    filteredAndSortedSharedItems: computed(() => sharedTemplates),
    allFilteredAndSortedItems: computed(() => [...ownedTemplates, ...sharedTemplates]),
    hasItems: computed(() => hasTemplates),
    sortOptions: [
      { label: 'Name', value: 'name' },
      { label: 'Total amount', value: 'total' },
      { label: 'Duration', value: 'duration' },
      { label: 'Created date', value: 'created_at' },
    ],
    emptyStateConfig: computed(() => ({
      searchIcon: 'eva-search-outline',
      emptyIcon: 'eva-file-text-outline',
      searchTitle: 'No templates found',
      emptyTitle: 'No templates yet',
      searchDescription: 'Try adjusting your search terms or create a new template',
      emptyDescription: 'Create your first template to start managing your expenses efficiently',
      createLabel: 'Create Your First Template',
    })),
    goToNew: vi.fn(),
    viewItem: vi.fn(),
    deleteItem: vi.fn(),
    clearSearch: vi.fn(),
    retryItems: vi.fn(),
  }

  vi.mocked(useTemplates).mockReturnValue(mockTemplatesReturn)
  vi.mocked(getTemplateWithItems).mockResolvedValue({
    id: mockOwnedTemplates[0]!.id,
    name: mockOwnedTemplates[0]!.name,
    duration: mockOwnedTemplates[0]!.duration,
    total: mockOwnedTemplates[0]!.total,
    currency: mockOwnedTemplates[0]!.currency,
    owner_id: mockOwnedTemplates[0]!.owner_id,
    created_at: mockOwnedTemplates[0]!.created_at,
    updated_at: mockOwnedTemplates[0]!.updated_at,
    permission_level: mockOwnedTemplates[0]!.permission_level,
    template_items: [],
  })

  setupTestingPinia({ stubActions: true })

  const wrapper = mount(TemplatesPage, {
    global: {
      stubs: {
        TemplatesGroup: TemplatesGroupStub,
        ShareTemplateDialog: ShareTemplateDialogStub,
        ExportDialog: ExportDialogStub,
        SearchAndSort: SearchAndSortStub,
        ListPageSkeleton: ListPageSkeletonStub,
        EmptyState: EmptyStateStub,
        QBtn: {
          template: `
            <button
              class="q-btn"
              @click="$emit('click')"
              :data-color="color"
              :data-icon="icon"
              :data-label="label"
            >
              {{ label }}<slot />
            </button>
          `,
          props: ['color', 'icon', 'label', 'unelevated', 'flat'],
          emits: ['click'],
        },
        QCard: {
          template: '<div class="q-card" :class="$attrs.class"><slot /></div>',
          inheritAttrs: false,
        },
        QCardSection: {
          template: '<div class="q-card-section"><slot /></div>',
        },
        QIcon: {
          template: '<i class="q-icon" :data-name="name" :data-size="size"></i>',
          props: ['name', 'size'],
        },
      },
    },
  })

  return {
    wrapper,
    mockUseTemplates: mockTemplatesReturn,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockInvalidateQueries.mockResolvedValue(undefined)
})

it('calls goToNew from the header button and the empty state', async () => {
  const { wrapper, mockUseTemplates } = createWrapper()

  await wrapper.find('[data-label="New template"]').trigger('click')
  await wrapper.findComponent(EmptyStateStub).vm.$emit('create')

  expect(mockUseTemplates.goToNew).toHaveBeenCalledTimes(2)
})

it('binds search and sort state to SearchAndSort', async () => {
  const { wrapper, mockUseTemplates } = createWrapper({ searchQuery: 'initial', sortBy: 'name' })

  const searchAndSort = wrapper.findComponent(SearchAndSortStub)
  expect(searchAndSort.props()).toMatchObject({
    searchQuery: 'initial',
    sortBy: 'name',
    searchPlaceholder: 'Search templates',
    sortOptions: mockUseTemplates.sortOptions,
  })

  await searchAndSort.vm.$emit('update:searchQuery', 'test query')
  await searchAndSort.vm.$emit('update:sortBy', 'total')

  expect(mockUseTemplates.searchQuery.value).toBe('test query')
  expect(mockUseTemplates.sortBy.value).toBe('total')
})

it('shows the loading skeleton instead of template groups while loading', () => {
  const { wrapper } = createWrapper({
    isLoading: true,
    ownedTemplates: mockOwnedTemplates,
    hasTemplates: true,
  })

  expect(wrapper.findComponent(ListPageSkeletonStub).exists()).toBe(true)
  expect(wrapper.find('.templates-group-mock').exists()).toBe(false)
})

it('shows a retry state instead of the business empty state when loading fails', () => {
  const { wrapper } = createWrapper({ hasLoadError: true })

  expect(wrapper.text()).toContain('Could not load templates')
  expect(wrapper.findComponent(EmptyStateStub).exists()).toBe(false)
})

it.each([
  { ownedTemplates: mockOwnedTemplates, sharedTemplates: [], count: '2' },
  { ownedTemplates: [], sharedTemplates: mockSharedTemplates, count: '1' },
  { ownedTemplates: mockOwnedTemplates, sharedTemplates: mockSharedTemplates, count: '3' },
])(
  'renders one templates group with $count templates',
  ({ ownedTemplates, sharedTemplates, count }) => {
    const { wrapper } = createWrapper({ ownedTemplates, sharedTemplates, hasTemplates: true })

    const groups = wrapper.findAll('.templates-group-mock')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.attributes('data-templates-count')).toBe(count)
    expect(wrapper.findComponent(EmptyStateStub).exists()).toBe(false)
  },
)

it('shows the empty state when there are no templates', () => {
  const { wrapper } = createWrapper()

  expect(wrapper.find('.templates-group-mock').exists()).toBe(false)
  expect(wrapper.findComponent(EmptyStateStub).props()).toMatchObject({
    illustration: 'template',
    hasSearchQuery: false,
    emptyIcon: 'eva-file-text-outline',
    emptyTitle: 'No templates yet',
    createButtonLabel: 'Create Your First Template',
  })
})

it('shows the search empty state and clears the search', async () => {
  const { wrapper, mockUseTemplates } = createWrapper({ searchQuery: 'nonexistent' })

  const emptyState = wrapper.findComponent(EmptyStateStub)
  expect(emptyState.props()).toMatchObject({
    hasSearchQuery: true,
    searchIcon: 'eva-search-outline',
    searchTitle: 'No templates found',
  })

  await emptyState.vm.$emit('clear-search')

  expect(mockUseTemplates.clearSearch).toHaveBeenCalledOnce()
})

it.each([
  { button: '.edit-btn', action: 'viewItem', arg: mockOwnedTemplates[0]!.id },
  { button: '.delete-btn', action: 'deleteItem', arg: mockOwnedTemplates[0] },
] as const)('calls $action from the templates group', async ({ button, action, arg }) => {
  const { wrapper, mockUseTemplates } = createWrapper({
    ownedTemplates: mockOwnedTemplates,
    hasTemplates: true,
  })

  await wrapper.find(button).trigger('click')

  expect(mockUseTemplates[action]).toHaveBeenCalledWith(arg)
})

it('opens the export dialog from the templates group', async () => {
  const { wrapper } = createWrapper({ ownedTemplates: mockOwnedTemplates, hasTemplates: true })

  await wrapper.find('.export-btn').trigger('click')

  expect(wrapper.findComponent(ExportDialogStub).attributes('data-model-value')).toBe('true')
})

it('opens the share dialog for the template and closes it on update:modelValue', async () => {
  const { wrapper } = createWrapper({ ownedTemplates: mockOwnedTemplates, hasTemplates: true })

  await wrapper.find('.share-btn').trigger('click')

  const shareDialog = wrapper.findComponent(ShareTemplateDialogStub)
  expect(shareDialog.attributes('data-model-value')).toBe('true')
  expect(shareDialog.attributes('data-template-id')).toBe(mockOwnedTemplates[0]!.id)

  await shareDialog.vm.$emit('update:modelValue', false)

  expect(shareDialog.attributes('data-model-value')).toBe('false')
})

it('invalidates templates queries on pull-to-refresh', async () => {
  const { wrapper } = createWrapper()

  const done = vi.fn()
  wrapper.findComponent({ name: 'QPullToRefresh' }).vm.$emit('refresh', done)
  await vi.waitFor(() => {
    expect(done).toHaveBeenCalledOnce()
  })

  expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.templates.all })
})
