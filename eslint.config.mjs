import prettier from 'eslint-config-prettier'
// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(prettier).append({
  // app/components/ui is vendored shadcn-vue registry output. `shadcn-vue add`
  // and `diff` rewrite these files, so linting them means re-fixing them on
  // every component update. Our own code is linted normally.
  ignores: ['app/components/ui/**'],
})
