interface ImportMetaEnv {
  // Quasar injects the literal values `true` and `false` as booleans, not strings
  readonly VITE_MSW_ENABLED?: boolean
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_GOOGLE_CLIENT_ID: string
}
