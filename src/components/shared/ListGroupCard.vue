<template>
  <!-- Grouped rows sit together in one rounded card, like the Activity page -->
  <q-card
    v-if="grouped"
    :bordered="$q.dark.isActive"
    class="list-group-card shadow-1 overflow-hidden"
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

<style lang="scss" scoped>
// The rows carry the card surface, so a swiped row reveals the page behind it
.list-group-card {
  background: transparent;

  :deep(.q-item) {
    background: hsl(var(--card));
  }
}
</style>
