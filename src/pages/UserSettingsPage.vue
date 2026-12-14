<template>
  <div class="row justify-center page-content-spacing">
    <div class="col-12 col-lg-10 col-xl-8">
      <h1 class="page-title text-h5 q-mt-none q-mb-md">Settings</h1>
      <div class="profile-summary row items-center no-wrap q-mb-lg q-pa-md">
        <div class="col-auto q-mr-md">
          <UserAvatar
            :avatar-url="userStore.userProfile?.avatarUrl"
            :name-initial="userStore.userProfile?.nameInitial"
            :size="$q.screen.lt.md ? '52px' : '60px'"
          />
        </div>
        <div class="col min-w-0">
          <div class="wallet-section-title q-mb-xs">
            {{ userStore.userProfile?.displayName }}
          </div>
          <div class="text-caption">{{ userStore.userProfile?.email }}</div>
        </div>
      </div>

      <!-- Preferences -->
      <SettingsSectionCard title="Preferences">
        <q-list>
          <q-item class="q-pa-sm">
            <q-item-section avatar>
              <q-avatar
                size="36px"
                class="settings-section-card__icon-avatar"
                text-color="primary"
              >
                <q-icon
                  name="eva-credit-card-outline"
                  size="18px"
                />
              </q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-body2">Currency</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-select
                :model-value="selectedCurrency"
                :options="currencyOptions"
                dense
                outlined
                class="settings-select"
                emit-value
                options-dense
                hide-bottom-space
                @update:model-value="updatePreference('currency', $event)"
              />
            </q-item-section>
          </q-item>

          <q-item class="q-pa-sm settings-theme">
            <q-item-section avatar>
              <q-avatar
                size="36px"
                class="settings-section-card__icon-avatar"
                text-color="primary"
              >
                <q-icon
                  :name="themeIcon"
                  size="18px"
                />
              </q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-body2">Theme</q-item-label>
            </q-item-section>
            <q-item-section side>
              <!-- Three values: a segmented control is one tap, a dropdown is two -->
              <q-btn-toggle
                :model-value="selectedTheme"
                :options="themeOptions"
                no-caps
                unelevated
                dense
                toggle-color="primary"
                class="theme-toggle"
                aria-label="Theme"
                @update:model-value="updatePreference('theme', $event)"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </SettingsSectionCard>

      <NotificationSettingsSection />

      <AppInstallSettingsSection />

      <!-- Sign out -->
      <div class="settings-sign-out text-center">
        <q-btn
          outline
          no-caps
          color="negative"
          icon="eva-log-out-outline"
          label="Sign out"
          dense
          padding="sm lg"
          :loading="isSigningOut"
          @click="handleSignOut"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useMeta } from 'quasar'
import { useRouter } from 'vue-router'

useMeta({ title: 'Settings' })

import UserAvatar from 'src/components/UserAvatar.vue'
import NotificationSettingsSection from 'src/components/settings/NotificationSettingsSection.vue'
import AppInstallSettingsSection from 'src/components/settings/AppInstallSettingsSection.vue'
import SettingsSectionCard from 'src/components/settings/SettingsSectionCard.vue'
import { useUserStore } from 'src/stores/user'

const userStore = useUserStore()
const router = useRouter()

const isSigningOut = ref(false)

const currencyOptions = [
  { label: 'Euro (EUR)', value: 'EUR' },
  { label: 'US Dollar (USD)', value: 'USD' },
  { label: 'British Pound (GBP)', value: 'GBP' },
  { label: 'Japanese Yen (JPY)', value: 'JPY' },
]

const themeOptions = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
]

const selectedCurrency = computed(() => userStore.preferences.currency)
const selectedTheme = computed(() => userStore.preferences.theme)

const themeIcon = computed(() => {
  const theme = selectedTheme.value
  if (theme === 'system') return 'eva-monitor-outline'
  if (theme === 'dark') return 'eva-moon-outline'
  return 'eva-sun-outline'
})

function updatePreference(preferenceKey: 'theme' | 'currency', value: string) {
  userStore.updateUserPreferences({
    preferences: { [preferenceKey]: value },
  })
}

async function handleSignOut() {
  isSigningOut.value = true

  await userStore.signOut()
  await router.push('/auth')

  isSigningOut.value = false
}
</script>

<style lang="scss" scoped>
.settings-select :deep(.q-field__control) {
  border-radius: var(--radius-full);
  background: hsl(var(--muted));
  border-color: transparent;
  box-shadow: none;
  padding-inline: 12px 6px;
  min-height: 36px;
}

.profile-summary {
  background: hsl(var(--primary) / 0.08);
  border-radius: var(--radius-card);
  overflow-wrap: anywhere;
}
.settings-select :deep(.q-field__control:focus-within) {
  box-shadow: 0 0 0 3px hsl(var(--ring) / 0.18);
}

.settings-select :deep(.q-field__native) {
  font-weight: 500;
}

// Segmented control: one track, the active value as a raised pill
.theme-toggle {
  padding: 3px;
  border-radius: var(--radius-full);
  background: hsl(var(--tab-surface));
  box-shadow: inset 0 0 0 1px hsl(var(--tab-surface-border));

  :deep(.q-btn) {
    min-height: 44px;
    padding: 0 clamp(7px, 2vw, 12px);
    border-radius: var(--radius-full);
    color: hsl(var(--tab-inactive-foreground));
    font-weight: 600;
  }

  :deep(.q-btn.bg-primary) {
    background: hsl(var(--tab-active-bg)) !important;
    color: hsl(var(--tab-active-foreground)) !important;
    box-shadow: var(--tab-active-shadow);
  }
}

// Keep Sign out clear of the floating tab bar
.settings-sign-out {
  padding-bottom: 24px;
}
@media (max-width: 420px) {
  .settings-theme {
    flex-wrap: wrap;
  }
  .settings-theme :deep(.q-item__section:last-child) {
    flex: 0 0 100%;
    padding: 8px 0 0;
  }
  .theme-toggle {
    width: 100%;
  }
  .theme-toggle :deep(.q-btn) {
    flex: 1;
  }
}
</style>
