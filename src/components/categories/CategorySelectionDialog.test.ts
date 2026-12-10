import { mount } from '@vue/test-utils'
import { installQuasarPlugin } from '@quasar/quasar-app-extension-testing-unit-vitest'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import type { ComponentProps } from 'vue-component-type-helpers'

import CategorySelectionDialog from './CategorySelectionDialog.vue'
import type { Category } from 'src/api'

installQuasarPlugin()

type CategorySelectionDialogProps = ComponentProps<typeof CategorySelectionDialog>

const mockCategories: Category[] = [
  {
    id: 'category-1',
    name: 'Rent/Mortgage',
    color: '#1d4ed8',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
  },
  {
    id: 'category-2',
    name: 'Transportation',
    color: '#6366f1',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-02T00:00:00Z',
    updated_at: '2023-01-02T00:00:00Z',
  },
  {
    id: 'category-3',
    name: 'Entertainment',
    color: '#e879f9',
    icon: 'eva-pricetags-outline',
    created_at: '2023-01-03T00:00:00Z',
    updated_at: '2023-01-03T00:00:00Z',
  },
]

const defaultProps: CategorySelectionDialogProps = {
  modelValue: true,
  usedCategoryIds: [],
  categories: mockCategories,
}

const renderCategorySelectionDialog = (props: Partial<CategorySelectionDialogProps> = {}) => {
  return mount(CategorySelectionDialog, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        QDialog: {
          template: '<div><slot /></div>',
        },
      },
    },
  })
}

describe('CategorySelectionDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Category filtering', () => {
    it('filters out used categories', () => {
      const wrapper = renderCategorySelectionDialog({
        usedCategoryIds: ['category-1', 'category-2'],
      })

      const text = wrapper.text()
      expect(text).not.toContain('Rent/Mortgage')
      expect(text).not.toContain('Transportation')
      expect(text).toContain('Entertainment')
    })

    it.each([
      ['all categories are used', { usedCategoryIds: ['category-1', 'category-2', 'category-3'] }],
      ['there are no categories', { categories: [], usedCategoryIds: [] }],
    ])('shows the all-in-use empty state when %s', (_case, props) => {
      const wrapper = renderCategorySelectionDialog(props)

      expect(wrapper.text()).toContain('All categories are already in use')
    })
  })

  describe('Search functionality', () => {
    it('filters categories by a case-insensitive search query', async () => {
      const wrapper = renderCategorySelectionDialog()

      const searchInput = wrapper.find('input')
      await searchInput.setValue('RENT')
      await nextTick()

      const text = wrapper.text()
      expect(text).toContain('Rent/Mortgage')
      expect(text).not.toContain('Transportation')
      expect(text).not.toContain('Entertainment')
    })

    it('shows empty state when search has no matches', async () => {
      const wrapper = renderCategorySelectionDialog()

      const searchInput = wrapper.find('input')
      await searchInput.setValue('nonexistent')
      await nextTick()

      expect(wrapper.text()).toContain('No categories match your search')
    })

    it('clears search when dialog is closed', async () => {
      const wrapper = renderCategorySelectionDialog()

      const searchInput = wrapper.find('input')
      await searchInput.setValue('transport')
      await nextTick()

      await wrapper.setProps({ modelValue: false })
      await nextTick()

      await wrapper.setProps({ modelValue: true })
      await nextTick()

      const input = wrapper.find('input')
      expect((input.element as HTMLInputElement).value).toBe('')
    })
  })

  describe('Event emissions', () => {
    it('emits update:modelValue when close button is clicked', async () => {
      const wrapper = renderCategorySelectionDialog()

      const closeButton = wrapper
        .findAll('button')
        .find((btn) => btn.attributes('class')?.includes('q-btn--round'))

      await closeButton?.trigger('click')

      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    })
  })
})
