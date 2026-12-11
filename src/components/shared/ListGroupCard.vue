<template>
  <!-- Grouped rows sit together in one rounded card, like the Activity page -->
  <q-card
    v-if="grouped"
    flat
    class="swipe-list-surface"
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
