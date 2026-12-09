<template>
  <TransitionGroup
    name="banner"
    tag="div"
    class="banner-list full-width"
  >
    <AppBanner
      v-for="banner in banners"
      :key="banner.id"
      :variant="banner.variant"
      :message="banner.message"
      :dismissible="banner.dismissible ?? false"
      :auto-dismiss-ms="banner.autoDismissMs ?? 0"
      v-bind="banner.action ? { action: banner.action } : {}"
      class="q-mb-md"
      @dismiss="dismissBanner(banner.id)"
    />
  </TransitionGroup>
</template>

<script setup lang="ts">
import AppBanner from './AppBanner.vue'
import { useBanner } from 'src/composables/useBanner'

const { banners, dismissBanner } = useBanner()
</script>

<style lang="scss" scoped>
// Leaving banners are taken out of flow so the content below slides up (transform)
// instead of jumping when the banner is removed.
.banner-list {
  position: relative;
}

.banner-enter-active,
.banner-leave-active {
  transition:
    opacity var(--duration-base) var(--ease-out-quint),
    transform var(--duration-base) var(--ease-out-quint);
}

.banner-leave-active {
  position: absolute;
  width: 100%;
}

.banner-move {
  transition: transform var(--duration-base) var(--ease-out-quint);
}

.banner-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}

.banner-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
