<template>
  <div class="budget-daily">
    <span class="text-amount">{{ amount }} a day</span>
    <span>{{ pace.daysLeft === 1 ? 'Today' : `${pace.daysLeft} days incl. today` }}</span>
  </div>
</template>

<script setup lang="ts">
import type { PlanPace } from 'src/utils/plans'
defineProps<{ pace: PlanPace; amount: string }>()
</script>
