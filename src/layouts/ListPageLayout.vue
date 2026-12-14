<template>
  <div class="row justify-center page-content-spacing">
    <div class="col-12 col-lg-10 col-xl-8">
      <!-- Header Section -->
      <div
        class="row items-center no-wrap"
        :class="
          $q.screen.lt.md
            ? 'q-col-gutter-sm section-spacing-compact'
            : 'q-col-gutter-md section-spacing-compact'
        "
      >
        <div class="col min-w-0">
          <h1
            :class="$q.screen.xs ? 'text-h5' : 'text-h4'"
            class="page-title q-my-none"
          >
            {{ title }}
          </h1>
          <p
            v-if="description"
            class="list-page-description text-body2 text-muted q-mb-none"
          >
            {{ description }}
          </p>
        </div>
        <div
          v-if="showCreateButton"
          class="col-auto"
        >
          <!-- Mobile: text action, so it never looks like the tab bar add-expense button -->
          <q-btn
            v-if="$q.screen.lt.md"
            color="primary"
            :label="createButtonLabel"
            flat
            rounded
            no-caps
            class="list-page-create-action pressable"
            :disable="createButtonDisabled"
            @click="emit('create')"
          />
          <q-btn
            v-else
            color="primary"
            :label="createButtonLabel"
            unelevated
            no-caps
            dense
            :disable="createButtonDisabled"
            @click="emit('create')"
          />
        </div>
      </div>

      <BannerContainer />

      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar'
import BannerContainer from 'src/components/shared/BannerContainer.vue'

const $q = useQuasar()

const emit = defineEmits<{
  (e: 'create'): void
}>()

withDefaults(
  defineProps<{
    title: string
    description?: string
    createButtonLabel?: string
    showCreateButton?: boolean
    createButtonDisabled?: boolean
  }>(),
  {
    showCreateButton: true,
    createButtonDisabled: false,
  },
)
</script>

<style lang="scss" scoped>
.list-page-create-action {
  min-height: 44px;
  padding-inline: 14px;
  background: hsl(var(--primary) / 0.09);
  letter-spacing: -0.01em;
  font-weight: 600;
}

.list-page-description {
  @media (max-width: 1023px) {
    max-width: 42ch;
    line-height: 1.3;
  }
}
</style>
