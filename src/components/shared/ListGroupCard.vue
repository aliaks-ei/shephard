<template>
  <!-- Grouped rows sit together in one rounded card, like the Activity page -->
  <q-card
    v-if="grouped"
    :bordered="$q.dark.isActive"
    class="shadow-1 overflow-hidden"
  >
    <slot />
  </q-card>
  <div v-else>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  grouped: boolean
}>()
</script>
