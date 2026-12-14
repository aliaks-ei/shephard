<template>
  <q-card
    flat
    class="wallet-feedback text-center"
    role="status"
  >
    <q-card-section>
      <BrandIllustration
        v-if="illustration && !hasSearchQuery"
        :name="illustration"
        class="q-mb-sm"
      />
      <span
        v-else
        class="wallet-feedback__symbol"
        aria-hidden="true"
        ><q-icon
          :name="currentIcon"
          size="26px"
      /></span>
      <h3 class="wallet-section-title q-mb-sm q-mt-none">
        {{ currentTitle }}
      </h3>

      <p class="text-body2 text-muted q-mb-md">
        {{ currentDescription }}
      </p>

      <div class="q-gutter-sm">
        <q-btn
          v-if="showClearSearch"
          outline
          color="primary"
          label="Clear search"
          dense
          no-caps
          @click="emit('clearSearch')"
        />

        <q-btn
          v-if="showCreateButton"
          color="primary"
          icon="eva-plus-outline"
          :label="createButtonLabel"
          unelevated
          no-caps
          dense
          @click="emit('create')"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BrandIllustration from 'src/components/shared/BrandIllustration.vue'

const emit = defineEmits<{
  (e: 'clearSearch'): void
  (e: 'create'): void
}>()

const props = withDefaults(
  defineProps<{
    hasSearchQuery: boolean
    illustration?: 'sheep' | 'plan' | 'receipt' | 'template'
    searchIcon?: string
    emptyIcon?: string
    searchTitle?: string
    emptyTitle?: string
    searchDescription?: string
    emptyDescription?: string
    createButtonLabel?: string
    showCreateButton?: boolean
  }>(),
  {
    searchIcon: 'eva-search-outline',
    emptyIcon: 'eva-grid-outline',
    searchTitle: 'No results found',
    emptyTitle: 'No items yet',
    searchDescription: 'Try adjusting your search terms or create a new item',
    emptyDescription: 'Create your first item to get started',
    createButtonLabel: 'Create Item',
    showCreateButton: true,
  },
)

const currentIcon = computed(() => (props.hasSearchQuery ? props.searchIcon : props.emptyIcon))
const currentTitle = computed(() => (props.hasSearchQuery ? props.searchTitle : props.emptyTitle))
const showClearSearch = computed(() => props.hasSearchQuery)
const currentDescription = computed(() =>
  props.hasSearchQuery ? props.searchDescription : props.emptyDescription,
)
</script>
