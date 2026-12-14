<template>
  <q-card
    flat
    role="status"
    class="wallet-feedback query-error-state text-center"
    :class="{ 'query-error-state--compact': compact }"
  >
    <q-card-section>
      <span
        class="wallet-feedback__symbol"
        aria-hidden="true"
      >
        <q-icon
          :name="content.icon"
          :color="content.color"
          size="26px"
          :class="content.iconClass"
        />
      </span>
      <div class="wallet-section-title q-mb-xs">{{ resolvedTitle }}</div>
      <p class="text-body2 text-muted q-mb-md">
        {{ resolvedMessage }}
      </p>
      <div class="row justify-center q-gutter-sm">
        <q-btn
          v-if="showRetry"
          color="primary"
          no-caps
          unelevated
          label="Retry"
          :loading="retrying"
          :disable="isOffline"
          @click="emit('retry')"
        />
        <q-btn
          v-if="showBack"
          flat
          no-caps
          color="primary"
          :label="backLabel"
          @click="emit('back')"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useNetworkStatus } from 'src/composables/useNetworkStatus'

export type QueryErrorStateKind = 'not-found' | 'denied' | 'error'

const emit = defineEmits<{
  retry: []
  back: []
}>()

const props = withDefaults(
  defineProps<{
    kind?: QueryErrorStateKind
    entityName?: string
    title?: string
    message?: string
    showRetry?: boolean
    retrying?: boolean
    showBack?: boolean
    backLabel?: string
    compact?: boolean
  }>(),
  {
    kind: 'error',
    entityName: 'data',
    showRetry: true,
    retrying: false,
    showBack: false,
    backLabel: 'Go back',
    compact: false,
  },
)

const { isOffline } = useNetworkStatus()

// "Plans" -> "plans" inside a sentence, but "AI connections" keeps its acronym
const entityInSentence = computed(() =>
  /^[A-Z][a-z]/.test(props.entityName)
    ? props.entityName.charAt(0).toLowerCase() + props.entityName.slice(1)
    : props.entityName,
)

const content = computed(() => {
  if (isOffline.value) {
    return {
      icon: 'eva-wifi-off-outline',
      color: 'warning',
      iconClass: undefined,
      title: 'You are offline',
      message: `Connect to the internet to load ${entityInSentence.value}.`,
    }
  }

  switch (props.kind) {
    case 'not-found':
      return {
        icon: 'eva-search-outline',
        color: undefined,
        iconClass: 'text-faint',
        title: `${props.entityName} not found`,
        message: `This ${entityInSentence.value} may have been deleted or the link is no longer valid.`,
      }
    case 'denied':
      return {
        icon: 'eva-lock-outline',
        color: 'warning',
        iconClass: undefined,
        title: 'Access denied',
        message: `You do not have permission to view this ${entityInSentence.value}.`,
      }
    case 'error':
      return {
        icon: 'eva-alert-triangle-outline',
        color: 'negative',
        iconClass: undefined,
        title: `Could not load ${entityInSentence.value}`,
        message: 'Check your connection and try again.',
      }
    default: {
      const exhaustiveKind: never = props.kind
      return exhaustiveKind
    }
  }
})

const resolvedTitle = computed(() => props.title ?? content.value.title)
const resolvedMessage = computed(() => props.message ?? content.value.message)
</script>

<style lang="scss" scoped>
.query-error-state {
  max-width: 560px;
  margin: 24px auto;
  border-color: hsl(var(--border));
  background: hsl(var(--card));
}

.query-error-state.wallet-feedback.query-error-state--compact {
  box-shadow: none;
  background: transparent;
  .q-card__section {
    padding: 16px;
  }
  .wallet-feedback__symbol {
    width: 40px;
    height: 40px;
    border-radius: 14px;
  }

  margin: 0;
  max-width: none;
}
</style>
