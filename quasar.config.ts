// Configuration for your app
// https://quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app'
import checker from 'vite-plugin-checker'

const extraAppleStartupImages = [
  {
    filename: 'icons/apple-launch-1206x2622.png',
    media:
      '(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)',
  },
  {
    filename: 'icons/apple-launch-2622x1206.png',
    media:
      '(device-width: 874px) and (device-height: 402px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)',
  },
  {
    filename: 'icons/apple-launch-2796x1290.png',
    media:
      '(device-width: 932px) and (device-height: 430px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)',
  },
]

const createApplePwaCompatibilityPlugin = (publicPath: string) => ({
  name: 'inject-apple-pwa-compatibility-tags',
  transformIndexHtml() {
    return [
      {
        tag: 'meta',
        attrs: {
          name: 'apple-mobile-web-app-capable',
          content: 'yes',
        },
        injectTo: 'head-prepend' as const,
      },
      ...extraAppleStartupImages.map(({ filename, media }) => ({
        tag: 'link',
        attrs: {
          rel: 'apple-touch-startup-image',
          href: `${publicPath}${filename}`,
          media,
        },
        injectTo: 'head-prepend' as const,
      })),
    ]
  },
})

// Split long-lived vendor code into separately cached chunks.
const vendorChunkGroups = [
  { name: 'vendor-vue', test: /node_modules[\\/](vue|@vue|vue-router|pinia)[\\/]/ },
  { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/ },
  { name: 'vendor-utils', test: /node_modules[\\/]@vueuse[\\/]/ },
  { name: 'vendor-query', test: /node_modules[\\/]@tanstack[\\/]/ },
]

export default defineConfig((ctx) => {
  return {
    // app boot file (/src/boot)
    // --> boot files are part of "main.js"
    // https://quasar.dev/quasar-cli-vite/boot-files
    boot: [
      ...(ctx.dev ? ['mocks'] : []),
      'vue-query',
      'auth',
      'addressbar-color',
      'icons',
      'directives',
    ],

    // https://quasar.dev/quasar-cli-vite/quasar-config-file#css
    css: ['app.scss'],

    // https://github.com/quasarframework/quasar/tree/dev/extras
    // Eva webfont: fallback for icon names without a Lucide mapping (src/utils/icons.ts).
    extras: ['eva-icons'],

    // Full list of options: https://quasar.dev/quasar-cli-vite/quasar-config-file#build
    build: {
      target: {
        browser: ['es2022', 'firefox115', 'chrome115', 'safari14'],
        node: 'node22',
      },

      typescript: {
        strict: true,
        vueShim: true,
        // Edge functions run on Deno and have their own checks (`npm run test:edge`).
        extendTsConfig(tsConfig) {
          tsConfig.exclude = [...(tsConfig.exclude ?? []), './../supabase/functions']
        },
      },

      // Expose the existing `VITE_*` variables (.env, Cloudflare build env) to client code;
      // app-vite v3 defaults to the `QCLI_` prefix.
      env: {
        clientPrefix: 'VITE_',
      },

      // Keep the `src/...` and `test/...` import aliases the codebase uses
      // (app-vite v3 only injects `@/`). Quasar also writes them into .quasar/tsconfig.json.
      alias: {
        src: ctx.appPaths.srcDir,
        test: ctx.appPaths.resolve.app('test'),
      },

      vueRouterMode: 'history',
      vueDevtools: ctx.dev,

      extendViteConf(viteConf) {
        viteConf.plugins ??= []
        viteConf.plugins.push(createApplePwaCompatibilityPlugin(viteConf.base || '/'))

        viteConf.build ??= {}
        viteConf.build.rolldownOptions = {
          ...viteConf.build.rolldownOptions,
          output: {
            ...viteConf.build.rolldownOptions?.output,
            codeSplitting: { groups: vendorChunkGroups },
            chunkFileNames: ctx.prod ? 'js/[name]-[hash].js' : '[name].js',
            entryFileNames: ctx.prod ? 'js/[name]-[hash].js' : '[name].js',
            assetFileNames: ctx.prod ? 'assets/[name]-[hash].[ext]' : '[name].[ext]',
          },
        }

        viteConf.optimizeDeps = {
          ...viteConf.optimizeDeps,
          include: [
            'vue',
            'vue-router',
            'pinia',
            'quasar',
            '@supabase/supabase-js',
            '@vueuse/core',
            '@tanstack/vue-query',
          ],
          exclude: ['@vue/test-utils', 'vitest'],
        }

        if (ctx.prod) {
          viteConf.build.cssCodeSplit = true
          viteConf.build.assetsInlineLimit = 4096
          // Avoid shipping source maps publicly in production output
          viteConf.build.sourcemap = false
        }

        viteConf.css = {
          ...viteConf.css,
          devSourcemap: !ctx.prod,
        }
      },

      vitePlugins: [
        // Imported, not named as a string: Quasar resolves a string from the app's parent
        // folder, which picks up the wrong copy inside a nested git worktree.
        [
          checker,
          {
            vueTsc: {
              tsconfigPath: 'tsconfig.json',
            },
            eslint: {
              lintCommand: 'eslint -c ./eslint.config.js "./src*/**/*.{ts,js,mjs,cjs,vue}"',
              useFlatConfig: true,
            },
            overlay: {
              initialIsOpen: false,
              position: 'br',
            },
            enableBuild: false, // Skip during build (CI handles this)
          },
          { server: true },
        ],
        // `npm run build:analyze` writes the bundle report to dist/stats.html
        process.env.ANALYZE === 'true'
          ? [
              'rollup-plugin-visualizer',
              { filename: 'dist/stats.html', gzipSize: true, template: 'treemap' },
              { client: true },
            ]
          : null,
      ],
    },

    // Full list of options: https://quasar.dev/quasar-cli-vite/quasar-config-file#devserver
    devServer: {
      open: false,
      port: 9000,
      warmup: {
        clientFiles: ['./src/layouts/*.vue', './src/pages/*.vue'],
      },
      hmr: {
        overlay: true,
      },
    },

    // https://quasar.dev/quasar-cli-vite/quasar-config-file#framework
    framework: {
      config: {
        dark: 'auto',
        notify: {
          position: 'top',
          timeout: 2500,
          progress: false,
          group: false,
        },
      },

      iconSet: 'eva-icons',

      plugins: ['Dark', 'Notify', 'Dialog', 'Meta', 'AddressbarColor'],
    },

    // https://quasar.dev/options/animations
    animations: [],

    // https://quasar.dev/quasar-cli-vite/developing-pwa/configuring-pwa
    pwa: {
      workboxMode: 'InjectManifest',
      extendPWAInjectManifestOptions(cfg) {
        cfg.globIgnores = [
          '**/_redirects',
          '**/_headers',
          '**/.DS_Store',
          '**/*.map',
          '**/mockServiceWorker.js',
          '**/icons/apple-launch-*.png',
          // Install-time assets: the OS reads them once, never offline.
          '**/screenshots/**',
          '**/icons/icon-maskable-*.png',
          '**/*.{heic,HEIC}',
          // Browsers that run the service worker load the woff2 icon font, never the woff
          // fallback; the browser fetches the favicon itself.
          '**/*.woff',
          '**/favicon.ico',
        ]
      },
    },
  }
})
