import { defineConfig, mergeConfig } from 'vitest/config'
import { quasarViteTestingConfig } from '@quasar/quasar-app-extension-testing-unit-vitest/config'

// Derives Vite config (plugins, `src/` and `test/` aliases) from quasar.config.ts.
export default defineConfig(async () =>
  mergeConfig(await quasarViteTestingConfig(), {
    test: {
      environment: 'happy-dom',
      setupFiles: 'test/vitest/setup-file.ts',
      include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
      env: {
        VITE_SUPABASE_URL: 'https://mock-supabase-url.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'mock-anon-key',
        VITE_GOOGLE_CLIENT_ID: 'test-client-id',
      },
    },
  }),
)
