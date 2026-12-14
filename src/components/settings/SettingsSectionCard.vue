<template>
  <q-card
    :bordered="$q.dark.isActive"
    class="settings-section q-mb-md"
  >
    <q-card-section>
      <h2 class="wallet-section-title q-ma-none">
        {{ title }}
      </h2>
      <div
        v-if="description"
        class="text-caption q-mt-xs"
      >
        {{ description }}
      </div>

      <div class="q-mt-sm">
        <slot />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<style lang="scss">
.settings-section .q-item {
  min-height: 60px;
  padding-inline: 0;
}
.settings-section .q-item__section--avatar {
  min-width: 46px;
  padding-right: 10px;
}
.settings-section-card__icon-avatar {
  border-radius: var(--radius-tile);
  background: hsl(var(--primary) / 0.09);
}

.body--dark .settings-section-card__icon-avatar {
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid hsl(var(--border));
}
</style>
