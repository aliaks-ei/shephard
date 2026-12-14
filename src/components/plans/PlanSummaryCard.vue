<template>
  <q-card
    flat
    class="plan-summary budget-surface"
  >
    <q-card-section>
      <div class="row items-start justify-between no-wrap q-gutter-x-sm">
        <div class="col min-w-0">
          <h2 class="plan-summary__name q-my-none ellipsis">
            {{ remaining < 0 ? 'Over budget' : 'Remaining budget' }}
          </h2>
          <div class="text-caption q-mt-xs">{{ dateCaption }}</div>
        </div>
        <StatusPill
          :label="statusPill.label"
          :icon="statusPill.icon"
          :tone="statusPill.tone"
          size="md"
        />
      </div>

      <!-- One money line: what is left, or how much over -->
      <div class="plan-summary__money q-mt-md">
        <span
          class="plan-summary__amount text-amount"
          :class="{ 'text-over': remaining < 0 }"
        >
          {{ format(Math.abs(animatedRemaining), currency) }}
        </span>
        <span class="plan-summary__amount-label">
          {{ remaining >= 0 ? 'left of' : 'over' }}
          <span class="text-amount">{{ format(totalBudget, currency) }}</span>
        </span>
      </div>

      <div class="plan-summary__bar q-mt-md">
        <q-linear-progress
          :value="overallProgress"
          size="8px"
          class="progress-animated"
          :class="`plan-summary__progress--${statusPill.tone}`"
          :aria-label="`${Math.round(progressPercentage)}% of budget spent`"
        />
      </div>

      <div class="row items-center justify-between text-caption q-mt-sm">
        <span>
          <span class="text-amount">{{ format(animatedSpent, currency) }}</span> spent,
          {{ Math.round(progressPercentage) }}%
        </span>
      </div>
      <BudgetDaily
        v-if="pace && remaining >= 0"
        :pace="pace"
        :amount="format(pace.dailyAllowance, currency)"
      />
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BudgetDaily from 'src/components/shared/BudgetDaily.vue'
import StatusPill from 'src/components/shared/StatusPill.vue'
import { statusColorToTone, type StatusTone } from 'src/components/shared/status-tone'
import { useCountUp } from 'src/composables/useCountUp'
import type { CurrencyCode } from 'src/utils/currency'
import { useMoneyFormat } from 'src/composables/useMoneyFormat'
import {
  getStatusText,
  getStatusColor,
  getStatusIcon,
  getPlanPace,
  formatDateRange,
} from 'src/utils/plans'
import type { PlanWithItems } from 'src/api'

const props = defineProps<{
  plan: (PlanWithItems & { permission_level?: string }) | null
  totalBudget: number
  totalSpent: number
  stillToPay: number
  currency: CurrencyCode
}>()

const { format } = useMoneyFormat()

const remaining = computed(() => props.stillToPay)

const { displayValue: animatedSpent } = useCountUp(() => props.totalSpent)
const { displayValue: animatedRemaining } = useCountUp(remaining)

const progressPercentage = computed(() => {
  if (props.totalBudget === 0) return 0
  return (props.totalSpent / props.totalBudget) * 100
})

const overallProgress = computed(() => {
  if (props.totalBudget === 0) return 0
  return Math.min(props.totalSpent / props.totalBudget, 1)
})

const pace = computed(() =>
  props.plan ? getPlanPace(props.plan, props.totalBudget, props.totalSpent) : null,
)

const dateCaption = computed(() => {
  if (!props.plan) return ''
  return formatDateRange(props.plan.start_date, props.plan.end_date)
})

const statusPill = computed((): { label: string; tone: StatusTone; icon?: string } => {
  if (!props.plan) return { label: 'Unknown', tone: 'muted', icon: 'eva-question-mark-outline' }
  if (remaining.value < 0) return { label: 'Over budget', tone: 'over' }
  if (pace.value?.status === 'ahead') return { label: 'Ahead of plan', tone: 'pace' }
  if (pace.value) return { label: 'On track', tone: 'success' }
  return {
    label: getStatusText(props.plan),
    tone: statusColorToTone(getStatusColor(props.plan)),
    icon: getStatusIcon(props.plan),
  }
})
</script>

<style scoped lang="scss">
.plan-summary {
  .text-caption {
    color: hsl(var(--hero-muted));
  }
  :deep(.status-pill) {
    background: hsl(var(--hero-track));
    color: hsl(var(--hero-foreground));
  }
}
.plan-summary__name {
  font-family: var(--font-display);
  font-size: 16px;
  line-height: 1.2;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.plan-summary__money {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 8px;
}

.plan-summary__amount {
  font-size: clamp(30px, 9vw, 40px);
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.03em;
  color: hsl(var(--hero-foreground));

  &.text-over {
    color: hsl(355 100% 86%);
  }
}

.plan-summary__amount-label {
  color: hsl(var(--hero-muted));
}

.plan-summary__bar {
  position: relative;
}

.plan-summary__progress--pace {
  color: hsl(var(--pace));
}

.plan-summary__progress--over {
  color: hsl(355 100% 86%);
}

.plan-summary__progress--success,
.plan-summary__progress--primary {
  color: hsl(var(--hero-fill));
}
</style>
