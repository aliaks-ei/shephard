<template>
  <div
    class="row"
    role="status"
    aria-label="Loading items"
    aria-busy="true"
    :class="$q.screen.lt.md ? 'q-col-gutter-sm' : 'q-col-gutter-md'"
  >
    <div
      v-for="n in displayCount"
      :key="n"
      :class="columnClass"
    >
      <q-card
        :bordered="$q.dark.isActive"
        class="wallet-list-card full-height"
        aria-hidden="true"
      >
        <slot>
          <q-card-section class="q-pa-md">
            <div class="row items-center justify-between">
              <q-skeleton
                type="text"
                width="56%"
                height="24px"
              />
              <q-skeleton
                type="QChip"
                width="70px"
                height="22px"
              />
            </div>
            <q-skeleton
              type="text"
              width="46%"
              height="18px"
              class="q-mt-xs"
            />
            <q-skeleton
              type="rect"
              height="6px"
              class="q-mt-md rounded-borders"
            />
            <q-skeleton
              type="text"
              width="36%"
              height="28px"
              class="q-mt-sm"
            />
          </q-card-section>
        </slot>
      </q-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useQuasar } from 'quasar'

const props = withDefaults(
  defineProps<{
    count?: number
    mobileCount?: number
    columnClass?: string
  }>(),
  {
    count: 6,
    mobileCount: 3,
    columnClass: 'col-12 col-sm-6 col-md-4',
  },
)

const $q = useQuasar()

const displayCount = computed(() => {
  return $q.screen.lt.md ? props.mobileCount : props.count
})
</script>
