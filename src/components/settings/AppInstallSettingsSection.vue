<template>
  <SettingsSectionCard
    v-if="installState !== 'unavailable'"
    title="App"
  >
    <q-list>
      <q-item
        class="bg-transparent q-pa-sm"
        data-testid="app-install-row"
        :data-state="installState"
      >
        <q-item-section avatar>
          <q-avatar
            size="36px"
            class="settings-section-card__icon-avatar"
            text-color="primary"
          >
            <q-icon
              :name="rowIcon"
              size="18px"
            />
          </q-avatar>
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-body2">{{ rowTitle }}</q-item-label>
          <q-item-label caption>{{ rowCaption }}</q-item-label>
        </q-item-section>
        <q-item-section
          v-if="installState === 'installable'"
          side
        >
          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Install"
            class="app-install__button"
            data-testid="app-install-button"
            @click="handleInstall"
          />
        </q-item-section>
      </q-item>
    </q-list>
  </SettingsSectionCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SettingsSectionCard from 'src/components/settings/SettingsSectionCard.vue'
import { usePwaInstall } from 'src/composables/usePwaInstall'

type InstallState = 'installed' | 'installable' | 'ios-guidance' | 'unavailable'

const { isInstalled, isInstallable, isIosInstallGuidanceAvailable, promptInstall } = usePwaInstall()

const installState = computed((): InstallState => {
  if (isInstalled.value) return 'installed'
  if (isInstallable.value) return 'installable'
  if (isIosInstallGuidanceAvailable.value) return 'ios-guidance'
  return 'unavailable'
})

const rowIcon = computed(() =>
  installState.value === 'installed' ? 'eva-checkmark-circle-2-outline' : 'eva-smartphone-outline',
)

const rowTitle = computed(() =>
  installState.value === 'installed' ? 'App installed' : 'Install Shephard',
)

const rowCaption = computed(() => {
  if (installState.value === 'installed') return 'You are using the installed app.'
  if (installState.value === 'ios-guidance') return 'Tap Share, then Add to Home Screen.'
  return 'Open Shephard from your home screen, full screen.'
})

async function handleInstall() {
  await promptInstall()
}
</script>

<style lang="scss" scoped>
.app-install__button {
  min-height: 44px;
  border-radius: var(--radius-full);
}
</style>
