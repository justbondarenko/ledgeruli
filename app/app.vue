<script setup lang="ts">
import { ConfigProvider } from 'reka-ui'
import { Toaster } from '@/components/ui/sonner'
import { pageMotion } from '@/lib/pageMotion'

// With a stable root gutter, a scroll lock needs no extra body padding.
const compensateScrollbar = !globalThis.CSS?.supports?.('scrollbar-gutter', 'stable')

useMenuMotion()
const router = useRouter()
const target = useState('pending-destination', () => '')
const clear = () => { target.value = '' }
const reset = router.beforeEach((to, from) => {
  if (to.path === from.path) return
  target.value = !from.matched.length || to.meta.layout === false || from.meta.layout === false
    ? ''
    : to.path
})
const settled = router.afterEach((to, _from, failure) => {
  if (failure && target.value === to.path) clear()
})
const failed = router.onError(clear)
const finished = useNuxtApp().hook('page:loading:end', () => {
  if (router.currentRoute.value.path === target.value) clear()
})
onScopeDispose(() => {
  reset()
  settled()
  failed()
  finished()
})

const { state: appearance } = useAppearance()

useHead({
  titleTemplate: (title) => (title ? `${title} - Ledgeruli` : 'Ledgeruli'),
  meta: [{ name: 'theme-color', content: '#000000' }],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/ledgeruli.svg' },
    {
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      href: '/fonts/inter-variable.woff2',
      crossorigin: 'anonymous',
    },
  ],
})
</script>

<template>
  <ConfigProvider :scroll-body="compensateScrollbar">
    <NuxtLayout>
      <Suspense>
        <NuxtPage :transition="pageMotion" />
        <template #fallback>
          <LoadingSection
            v-if="router.currentRoute.value.meta.layout !== false"
            :path="router.currentRoute.value.path"
            label="Loading page…"
          />
        </template>
      </Suspense>
    </NuxtLayout>
    <Toaster position="top-right" :theme="appearance" />
  </ConfigProvider>
</template>
