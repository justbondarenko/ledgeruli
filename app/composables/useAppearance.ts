import {
  createSharedComposable,
  useColorMode,
  useStorage,
  type BasicColorMode,
  type BasicColorSchema,
} from '@vueuse/core'

export const useAppearance = createSharedComposable(() => {
  const preference = useStorage<BasicColorSchema>('gil-theme', 'auto', undefined, {
    writeDefaults: false,
    serializer: {
      read: (value) => (value === 'dark' || value === 'light' ? value : 'auto'),
      write: (value) => value,
    },
  })
  return useColorMode<BasicColorMode>({ storageRef: preference, disableTransition: false })
})
