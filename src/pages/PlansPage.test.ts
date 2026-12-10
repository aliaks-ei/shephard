import { mount } from '@vue/test-utils'
import { it, expect, vi, beforeEach } from 'vitest'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { ref, computed } from 'vue'
import { Screen } from 'quasar'
import PlansPage from './PlansPage.vue'
import { usePlans } from 'src/composables/usePlans'
import { queryKeys } from 'src/queries/query-keys'
import type { PlanWithPermission } from 'src/api'
import { getAllExpensesByPlanForExport, getPlanExpenseSummary, getPlanWithItems } from 'src/api'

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

vi.mock('src/api', async () => {
  const actual = await vi.importActual('src/api')
  return {
    ...actual,
    getPlanWithItems: vi.fn(),
    getAllExpensesByPlanForExport: vi.fn(),
    getPlanExpenseSummary: vi.fn(),
  }
})

vi.mock('src/queries/expenses', () => ({
  usePlanOverviewSnapshotsQuery: vi.fn(() => ({
    snapshots: ref([]),
    isSuccess: ref(true),
  })),
}))

vi.mock('src/queries/sharing', () => ({
  usePlanMembersQueries: vi.fn(() => ({ membersByPlanId: ref({}) })),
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

const mockShowError = vi.fn()
const mockShowSuccess = vi.fn()

vi.mock('src/composables/useBanner', () => ({
  useBanner: vi.fn(() => ({
    showError: mockShowError,
    showSuccess: mockShowSuccess,
  })),
}))

installQuasarPlugin()

vi.mock('src/composables/usePlans')

const PlansGroupStub = {
  template: `
    <div
      class="plans-group-mock"
      :data-title="title"
      :data-plans-count="plans ? plans.length : 0"
      :data-chip-color="chipColor"
    >
      <div v-for="plan in plans" :key="plan.id" class="plan-item">
        <button @click="$emit('edit', plan.id)" class="edit-btn">Edit</button>
        <button @click="$emit('export', plan.id)" class="export-btn">Export</button>
        <button @click="$emit('delete', plan)" class="delete-btn">Delete</button>
        <button @click="$emit('share', plan.id)" class="share-btn">Share</button>
        <button @click="$emit('cancel', plan)" class="cancel-btn">Cancel</button>
      </div>
    </div>
  `,
  props: ['title', 'plans', 'chipColor'],
  emits: ['edit', 'export', 'delete', 'share', 'cancel'],
}

const SharePlanDialogStub = {
  template: `
    <div
      class="share-dialog-mock"
      :data-model-value="modelValue"
      :data-plan-id="planId"
    >
      <button @click="$emit('shared')" class="share-confirm-btn">Share</button>
    </div>
  `,
  props: ['modelValue', 'planId'],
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

const mockOwnedPlans: PlanWithPermission[] = [
  {
    id: 'plan-1',
    name: 'Monthly Budget',
    template_id: 'template-1',
    start_date: '2023-06-01',
    end_date: '2023-06-30',
    status: 'active',
    total: 1500,
    currency: 'USD',
    owner_id: 'user-1',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
    permission_level: 'owner',
  },
  {
    id: 'plan-2',
    name: 'Weekly Groceries',
    template_id: 'template-2',
    start_date: '2023-06-01',
    end_date: '2023-06-07',
    status: 'pending',
    total: 500,
    currency: 'USD',
    owner_id: 'user-1',
    created_at: '2023-01-02T00:00:00Z',
    updated_at: '2023-01-02T00:00:00Z',
    permission_level: 'owner',
  },
]

const mockSharedPlans: PlanWithPermission[] = [
  {
    id: 'plan-3',
    name: 'Team Lunch',
    template_id: 'template-3',
    start_date: '2023-06-01',
    end_date: '2023-06-07',
    status: 'active',
    total: 800,
    currency: 'USD',
    owner_id: 'user-2',
    created_at: '2023-01-03T00:00:00Z',
    updated_at: '2023-01-03T00:00:00Z',
    permission_level: 'edit',
  },
]

function createWrapper(
  options: {
    ownedPlans?: PlanWithPermission[]
    sharedPlans?: PlanWithPermission[]
    isLoading?: boolean
    hasPlans?: boolean
    searchQuery?: string
    sortBy?: string
    hasLoadError?: boolean
  } = {},
) {
  const {
    ownedPlans = [],
    sharedPlans = [],
    isLoading = false,
    hasPlans = false,
    searchQuery = '',
    sortBy = 'created_at',
    hasLoadError = false,
  } = options

  const mockUsePlansReturn = {
    searchQuery: ref(searchQuery),
    sortBy: ref(sortBy),
    areItemsLoading: computed(() => isLoading),
    hasLoadError: computed(() => hasLoadError),
    isRetrying: computed(() => false),
    filteredAndSortedOwnedItems: computed(() => ownedPlans),
    filteredAndSortedSharedItems: computed(() => sharedPlans),
    allFilteredAndSortedItems: computed(() => [...ownedPlans, ...sharedPlans]),
    hasItems: computed(() => hasPlans),
    sortOptions: [
      { label: 'Name', value: 'name' },
      { label: 'Total amount', value: 'total' },
      { label: 'Start date', value: 'start_date' },
      { label: 'Created date', value: 'created_at' },
    ],
    emptyStateConfig: computed(() => ({
      searchIcon: 'eva-search-outline',
      emptyIcon: 'eva-calendar-outline',
      searchTitle: 'No plans found',
      emptyTitle: 'No plans yet',
      searchDescription: 'Try adjusting your search terms or create a new plan',
      emptyDescription: 'Create your first plan to start tracking your financial goals',
      createLabel: 'Create Your First Plan',
    })),
    goToNew: vi.fn(),
    viewItem: vi.fn(),
    deleteItem: vi.fn(),
    clearSearch: vi.fn(),
    retryItems: vi.fn(),
    cancelPlan: vi.fn(),
  }

  vi.mocked(usePlans).mockReturnValue(mockUsePlansReturn)
  vi.mocked(getPlanWithItems).mockResolvedValue({
    id: mockOwnedPlans[0]!.id,
    name: mockOwnedPlans[0]!.name,
    template_id: mockOwnedPlans[0]!.template_id,
    start_date: mockOwnedPlans[0]!.start_date,
    end_date: mockOwnedPlans[0]!.end_date,
    status: mockOwnedPlans[0]!.status,
    total: mockOwnedPlans[0]!.total,
    currency: mockOwnedPlans[0]!.currency,
    owner_id: mockOwnedPlans[0]!.owner_id,
    created_at: mockOwnedPlans[0]!.created_at,
    updated_at: mockOwnedPlans[0]!.updated_at,
    ...(mockOwnedPlans[0]!.permission_level
      ? { permission_level: mockOwnedPlans[0]!.permission_level }
      : {}),
    plan_items: [],
  })
  vi.mocked(getAllExpensesByPlanForExport).mockResolvedValue([])
  vi.mocked(getPlanExpenseSummary).mockResolvedValue([])

  const wrapper = mount(PlansPage, {
    global: {
      stubs: {
        PlansGroup: PlansGroupStub,
        SharePlanDialog: SharePlanDialogStub,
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
    mockUsePlans: mockUsePlansReturn,
  }
}

function setScreenWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })

  window.dispatchEvent(new Event('resize'))
}

beforeEach(() => {
  Screen.setDebounce(0)
  setScreenWidth(1280)
  vi.clearAllMocks()
  mockInvalidateQueries.mockResolvedValue(undefined)
})

it('calls goToNew from the header button and the empty state', async () => {
  const { wrapper, mockUsePlans } = createWrapper()

  await wrapper.find('[data-label="New plan"]').trigger('click')
  await wrapper.findComponent(EmptyStateStub).vm.$emit('create')

  expect(mockUsePlans.goToNew).toHaveBeenCalledTimes(2)
})

it('binds search and sort state to SearchAndSort', async () => {
  const { wrapper, mockUsePlans } = createWrapper({ searchQuery: 'initial', sortBy: 'name' })

  const searchAndSort = wrapper.findComponent(SearchAndSortStub)
  expect(searchAndSort.props()).toMatchObject({
    searchQuery: 'initial',
    sortBy: 'name',
    searchPlaceholder: 'Search plans',
    sortOptions: mockUsePlans.sortOptions,
  })

  await searchAndSort.vm.$emit('update:searchQuery', 'test query')
  await searchAndSort.vm.$emit('update:sortBy', 'total')

  expect(mockUsePlans.searchQuery.value).toBe('test query')
  expect(mockUsePlans.sortBy.value).toBe('total')
})

it('shows the loading skeleton instead of plan groups while loading', () => {
  const { wrapper } = createWrapper({ isLoading: true, ownedPlans: mockOwnedPlans, hasPlans: true })

  expect(wrapper.findComponent(ListPageSkeletonStub).exists()).toBe(true)
  expect(wrapper.find('.plans-group-mock').exists()).toBe(false)
})

it('shows a retry state instead of the business empty state when loading fails', () => {
  const { wrapper } = createWrapper({ hasLoadError: true })

  expect(wrapper.text()).toContain('Could not load plans')
  expect(wrapper.findComponent(EmptyStateStub).exists()).toBe(false)
})

it.each([
  { ownedPlans: mockOwnedPlans, sharedPlans: [], count: '2' },
  { ownedPlans: [], sharedPlans: mockSharedPlans, count: '1' },
  { ownedPlans: mockOwnedPlans, sharedPlans: mockSharedPlans, count: '3' },
])('renders one plans group with $count plans', ({ ownedPlans, sharedPlans, count }) => {
  const { wrapper } = createWrapper({ ownedPlans, sharedPlans, hasPlans: true })

  const groups = wrapper.findAll('.plans-group-mock')
  expect(groups).toHaveLength(1)
  expect(groups[0]!.attributes('data-plans-count')).toBe(count)
  expect(wrapper.findComponent(EmptyStateStub).exists()).toBe(false)
})

it('shows the empty state when there are no plans', () => {
  const { wrapper } = createWrapper()

  expect(wrapper.find('.plans-group-mock').exists()).toBe(false)
  expect(wrapper.findComponent(EmptyStateStub).props()).toMatchObject({
    illustration: 'plan',
    hasSearchQuery: false,
    emptyIcon: 'eva-calendar-outline',
    emptyTitle: 'No plans yet',
    createButtonLabel: 'Create Your First Plan',
  })
})

it('shows the search empty state and clears the search', async () => {
  const { wrapper, mockUsePlans } = createWrapper({ searchQuery: 'nonexistent' })

  const emptyState = wrapper.findComponent(EmptyStateStub)
  expect(emptyState.props()).toMatchObject({
    hasSearchQuery: true,
    searchIcon: 'eva-search-outline',
    searchTitle: 'No plans found',
  })

  await emptyState.vm.$emit('clear-search')

  expect(mockUsePlans.clearSearch).toHaveBeenCalledOnce()
})

it.each([
  { button: '.edit-btn', action: 'viewItem', arg: 'plan-1' },
  { button: '.delete-btn', action: 'deleteItem', arg: mockOwnedPlans[0] },
  { button: '.cancel-btn', action: 'cancelPlan', arg: mockOwnedPlans[0] },
] as const)('calls $action from the plans group', async ({ button, action, arg }) => {
  const { wrapper, mockUsePlans } = createWrapper({ ownedPlans: mockOwnedPlans, hasPlans: true })

  await wrapper.find(button).trigger('click')

  expect(mockUsePlans[action]).toHaveBeenCalledWith(arg)
})

it('opens the export dialog from the plans group', async () => {
  const { wrapper } = createWrapper({ ownedPlans: mockOwnedPlans, hasPlans: true })

  await wrapper.find('.export-btn').trigger('click')

  expect(wrapper.findComponent(ExportDialogStub).attributes('data-model-value')).toBe('true')
})

it('opens the share dialog for the plan and closes it on update:modelValue', async () => {
  const { wrapper } = createWrapper({ ownedPlans: mockOwnedPlans, hasPlans: true })

  await wrapper.find('.share-btn').trigger('click')

  const shareDialog = wrapper.findComponent(SharePlanDialogStub)
  expect(shareDialog.attributes('data-model-value')).toBe('true')
  expect(shareDialog.attributes('data-plan-id')).toBe('plan-1')

  await shareDialog.vm.$emit('update:modelValue', false)

  expect(shareDialog.attributes('data-model-value')).toBe('false')
})

it('does not duplicate the primary Templates destination on mobile', async () => {
  setScreenWidth(600)
  const { wrapper } = createWrapper()
  await wrapper.vm.$nextTick()

  expect(wrapper.find('[data-label="Browse templates"]').exists()).toBe(false)
})

it('invalidates plans queries on pull-to-refresh', async () => {
  const { wrapper } = createWrapper()

  const done = vi.fn()
  wrapper.findComponent({ name: 'QPullToRefresh' }).vm.$emit('refresh', done)
  await vi.waitFor(() => {
    expect(done).toHaveBeenCalledOnce()
  })

  expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.plans.all })
})
