import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'

export default defineConfig({
  output: 'static',
  site: 'https://dollector.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{ name: 'catalog', test: /[\\/]reference[\\/]library\.ts$/ }],
          },
        },
      },
    },
  },
  integrations: [vue({ devtools: false })],
})
