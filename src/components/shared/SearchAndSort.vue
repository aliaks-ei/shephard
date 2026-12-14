<template>
  <q-card
    class="bg-transparent"
    :class="$q.screen.lt.md ? 'q-mb-md' : 'q-mb-lg'"
    flat
  >
    <q-card-section class="q-pa-none">
      <div
        class="row items-center"
        :class="$q.screen.lt.md ? 'q-col-gutter-sm' : 'q-col-gutter-md'"
      >
        <div class="col col-sm-9">
          <q-input
            :model-value="searchQuery"
            :placeholder="searchPlaceholder"
            :aria-label="searchPlaceholder"
            dense
            debounce="300"
            outlined
            class="search-field"
            clearable
            no-error-icon
            inputmode="search"
            hide-bottom-space
            @update:model-value="emit('update:searchQuery', $event?.toString() ?? '')"
          >
            <template #prepend>
              <q-icon name="eva-search-outline" />
            </template>
          </q-input>
        </div>
        <div class="col-auto col-sm-3">
          <q-select
            :model-value="sortBy"
            :options="sortOptions"
            :label="sortLabel"
            aria-label="Sort order"
            dense
            options-dense
            :display-value="displayValue"
            :hide-dropdown-icon="$q.screen.lt.md"
            option-label="label"
            option-value="value"
            outlined
            class="sort-field"
            emit-value
            map-options
            hide-bottom-space
            @update:model-value="emit('update:sortBy', $event)"
          >
            <template
              v-if="$q.screen.lt.md"
              #prepend
            >
              <q-icon
                class="q-pl-xs"
                name="eva-swap-outline"
              />
            </template>
          </q-select>
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar'
import { computed } from 'vue'

type SortOption = {
  label: string
  value: string
}

const emit = defineEmits<{
  (e: 'update:searchQuery', value: string): void
  (e: 'update:sortBy', value: string): void
}>()

withDefaults(
  defineProps<{
    searchQuery: string
    sortBy: string
    searchPlaceholder: string
    sortOptions: SortOption[]
  }>(),
  {
    searchPlaceholder: 'Search...',
  },
)

const $q = useQuasar()

// Hide the label on mobile screens to make the sort select more compact
const sortLabel = computed(() => ($q.screen.lt.md ? undefined : 'Sort by'))

// Hide the display value on mobile to show only the icon
const displayValue = computed(() => ($q.screen.lt.md ? ' ' : undefined))
</script>

<style lang="scss" scoped>
// Tonal pill controls (no outline) — reads as a native search bar on mobile
.search-field :deep(.q-field__control),
.sort-field :deep(.q-field__control) {
  border-radius: var(--radius-full);
  background: hsl(var(--card));
  transition:
    box-shadow var(--duration-fast),
    background-color var(--duration-fast);
  border-color: transparent;
  box-shadow: none;
  min-height: 44px;
}

.search-field :deep(.q-field__control:focus-within),
.sort-field :deep(.q-field__control:focus-within) {
  background: hsl(var(--card));
  border-color: hsl(var(--ring) / 0.5);
  box-shadow: 0 0 0 3px hsl(var(--ring) / 0.18);
}

.search-field :deep(.q-field__prepend),
.sort-field :deep(.q-field__prepend) {
  color: hsl(var(--muted-foreground));
}

.sort-field {
  min-width: 44px;
}
</style>
