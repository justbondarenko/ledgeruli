// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  ssr: false,
  app: {
    head: {
      // Set the saved appearance before this client-rendered app paints.
      script: [
        {
          innerHTML: `(() => {
          let mode
          try { mode = localStorage.getItem('gil-theme') } catch {}
          const dark = mode === 'dark' || (mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
          document.documentElement.classList.toggle('dark', dark)
        })()`,
        },
      ],
      style: [{ innerHTML: '@media screen { html.dark { color-scheme: dark } }' }],
    },
  },
  modules: ['@nuxt/eslint', '@nuxt/test-utils/module'],
  // shadcn-vue ships each component as <Name>.vue plus an index.ts barrel, and
  // both resolve to the same auto-import name. We import them explicitly from
  // @/components/ui/*, so keep that directory out of the auto-scan.
  components: [{ path: '~/components', ignore: ['**/ui/**'] }],
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    telegramBotToken: '',
    telegramChatId: '',
    ledgeruliOrigin: '',
  },
  nitro: {
    preset: 'cloudflare-module',
  },
  vite: {
    // Pre-bundle the UI dependencies used by lazy page chunks. Otherwise Vite
    // discovers them during the first browser test and reloads the page while
    // Playwright is interacting with it.
    optimizeDeps: {
      include: [
        '@internationalized/date',
        '@lucide/vue',
        '@vueuse/core',
        'class-variance-authority',
        'clsx',
        'reka-ui',
        'reka-ui/date',
        'tailwind-merge',
        'vue-sonner',
        'zod/v4',
      ],
    },
    server: {
      watch: {
        // Wrangler writes local D1 data inside the project during E2E tests.
        // Those database mutations are not source changes and must not reload
        // the browser while Playwright is interacting with the page.
        ignored: ['**/.wrangler/**'],
      },
    },
    plugins: [tailwindcss()],
  },
})
