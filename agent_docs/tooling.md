# Tooling And Operations

## Read This When

- You need the correct commands for development, testing, or builds.
- You are touching Quasar, PWA, MSW, or Supabase code.
- You need to know what environment variables and verification steps matter.

## Core Commands

Source of truth: `package.json`

- `npm run dev`: Quasar PWA dev server
- `npm run dev:mock`: dev server with MSW enabled
- `npm run build`: production PWA build
- `npm run build:analyze`: production build plus a treemap report at `dist/stats.html`
- `npm run build:production`: explicit production build
- `npm run preview`: build and serve locally on port `4173`
- `npm run lint`: ESLint over app files
- `npm run format`: Prettier over repo files
- `npm run type-check`: `vue-tsc --noEmit` for the app, then `tsc` for the service worker (`src-pwa/sw/tsconfig.json`)
- `npm run test:unit`: Vitest watch mode
- `npm run test:unit:ci`: single-run Vitest
- `npm run test:edge`: Deno tests for Edge Function helpers

Changed-file helpers also exist:

- `npm run lint:changed`
- `npm run format:changed`

Operational nuance:

- `npm run dev` explicitly runs Quasar in PWA mode.
- `npm run dev:mock` enables MSW but does not exactly mirror the normal PWA dev command, so do not assume mock mode is a perfect proxy for the production PWA shell.
- `postinstall` runs `quasar prepare`.
- `prepare` installs Husky.

## Verification Guidance

Run the smallest relevant checks for the change.

- UI or state changes: `npm run test:unit:ci`
- Type-level or composable changes: `npm run type-check`
- Broad app behavior changes: `npm run lint` and `npm run test:unit:ci`
- Build/config/perf changes: `npm run build`
- Edge Function changes: `npm run test:edge`, then deploy and verify the live function version

## Environment

Required frontend env vars:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_GOOGLE_CLIENT_ID`

See:

- `.env.example`
- `README.md`
- `src/lib/supabase/client.ts`

The Supabase client throws early if required env vars are missing.

## Quasar And Build Configuration

Source of truth: `quasar.config.ts`

Important behavior already configured there:

- Boot order: dev-only `mocks`, then `vue-query`, `auth`, `addressbar-color`
- Router mode: history
- Strict TypeScript via Quasar build config
- Production chunk splitting for Vue, Query, Supabase, and VueUse
- No build-time compression: Cloudflare compresses responses on the fly
- Checker plugin for TypeScript and ESLint in dev
- PWA runtime caching rules for Supabase API/auth, static assets, fonts, and images
- Node 22.22+ is the minimum local/CI runtime (`@quasar/app-vite` v3).
- Client env vars must start with `VITE_`: `build.env.clientPrefix` overrides the app-vite v3 default (`QCLI_`).
- Quasar injects the env values `true`, `false`, `null` and numbers as literals, so `import.meta.env.VITE_MSW_ENABLED` is a boolean. Compare with `=== true`, not `=== 'true'`.
- Import aliases `src/` and `test/` come from `build.alias`; Quasar writes them to `.quasar/tsconfig.json`, and Vitest reads them through `quasarViteTestingConfig()`. Do not add `paths` to the root `tsconfig.json`: it replaces the generated ones.
- The app does not accept HEIC photos: iOS converts library photos to JPEG when the picker does not list `image/heic`. Do not add a client-side HEIC decoder; the CSP (`script-src 'self'`, no `'unsafe-eval'`) blocks the Emscripten-based ones.

Treat `quasar.config.ts` as the place to change app-level runtime/build behavior, not individual feature files.

## Linting And Formatting

Primary references:

- `eslint.config.js`
- `.prettierrc.json`
- `.husky/pre-commit`

Important rules already encoded in tooling:

- `supabase/functions/**` is excluded from frontend ESLint
- `supabase/functions/**` is also excluded from the root TypeScript config
- Type-only imports are enforced
- unused vars are enforced
- accessibility rules apply to Vue files
- `console.warn` is disallowed in tests because warnings fail the shared Vitest setup

Prefer fixing formatting and linting with the configured tools instead of adding more prose rules to docs.

Important limitation:

- Root `npm run lint` and `npm run type-check` do not validate Deno edge functions under `supabase/functions/`. Use `npm run test:edge` for the existing Deno suite and deploy validation for function entrypoints.

Pre-commit behavior is intentionally light:

- the Husky pre-commit hook runs `npx lint-staged`
- `lint-staged` formats matching files with Prettier
- it does not run lint, tests, or type-checking

## Mock Runtime

MSW support exists for local development.

- `npm run dev:mock` enables mock mode
- `src/boot/mocks.ts` loads `src/mocks/enable.ts`
- `src/mocks/enable.ts` seeds auth and starts the worker only when `VITE_MSW_ENABLED=true`

Mock data and handlers live in:

- `src/mocks/data/*`
- `src/mocks/handlers/*`

Use mock mode for isolated UI work when backend dependency would slow iteration.

Remember that mock mode is both dev-only and env-gated.

## Supabase And Edge Functions

Frontend access:

- `src/lib/supabase/client.ts`
- `src/lib/supabase/types.ts`

Backend-local config:

- `supabase/config.toml`

Local database workflow:

- This machine uses Colima. Start it with `colima start` before any local Supabase command.
- Colima's Docker runtime also requires the Docker CLI to be installed and available on `PATH`.
- For managed schema changes in the production `shephard` project (`rirgsoufkldfcogfjwwy`), use the connected Supabase MCP, then verify migration history and advisors.

Edge functions currently cover:

- expense photo analysis
- expense categorization
- currency conversion
- notification event emission
- web push subscription management

Primary references:

- `supabase/functions/analyze-expense-photo/index.ts`
- `supabase/functions/categorize-expense/index.ts`
- `supabase/functions/convert-currency/index.ts`
- `supabase/functions/emit-notification-event/index.ts`
- `supabase/functions/push-subscriptions/index.ts`
- `supabase/functions/_shared/ai-utils.ts`

Important nuance:

- Edge functions run in Deno and are operationally separate from the frontend build/lint setup.
- Frontend docs and tests should not assume ESLint coverage or Node runtime conventions apply there.
- Each edge function has a `[functions.<name>]` entry in `supabase/config.toml`. Add one when you add a function.
- Each function pins its import-map dependencies; do not replace exact versions with floating major ranges.
- `emit-notification-event` claims durable outbox rows and schedules web-push delivery with `EdgeRuntime.waitUntil`.

## PWA

PWA-specific files:

- `src-pwa/manifest.json`
- `src-pwa/sw/custom-sw.ts` (service worker; WebWorker types from `src-pwa/sw/tsconfig.json`)
- `src-pwa/register-sw.ts`
- `src-pwa/package.json`: PWA-mode dependencies (`register-service-worker`, `workbox-*`). The root `postinstall` installs them, and `quasar build` installs them if `src-pwa/node_modules` is missing.

Important PWA nuance:

- The app currently uses `InjectManifest` in `quasar.config.ts`.
- `src-pwa/sw/custom-sw.ts` is the shipping service worker; edits there affect production PWA behavior.
- `extendPWAInjectManifestOptions` in `quasar.config.ts` is the extension point for tuning precache globs and other InjectManifest options.
- Manifest behavior is split between `src-pwa/manifest.json` and runtime overrides in `quasar.config.ts`; check both when changing installability metadata.

Treat `src/` as the main app source. Use `src-pwa/` only when the task is explicitly about installability, offline behavior, or deployment packaging.

## Deployment

Primary references:

- `wrangler.jsonc` - Cloudflare Workers config
- `public/_headers` - security and cache headers, copied to `dist/pwa` at build time

Important deployment behavior:

- published output is `dist/pwa`
- production PWA domain is `https://shephard.app`
- SPA routing uses `assets.not_found_handling = "single-page-application"`
- CSP and cache headers are tightly coupled to the current Supabase + Google Sign-In setup
- `public/_headers` must stay in the Workbox `globIgnores` list in `quasar.config.ts`, or the service worker precaches a file Cloudflare never serves

Deploy commands:

- `npm run deploy` - build output in `dist/pwa` is uploaded with `wrangler deploy`
- `npm run deploy:preview` - `wrangler versions upload`, used for non-production branch builds
- `npm run deploy:check` - `wrangler deploy --dry-run`, validates config without uploading

Builds run through Workers Builds on push to `main`. The three `VITE_*` values are build variables in the Worker's build settings, not runtime variables: Vite inlines them at build time and a Worker serving only static assets cannot hold runtime variables at all.

If you change auth providers, external scripts, remote assets, or PWA asset paths, review `public/_headers` along with the app code.
