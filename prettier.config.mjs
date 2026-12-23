export default {
  plugins: ['prettier-plugin-astro'],
  singleQuote: true,
  semi: false,
  printWidth: 105,
  overrides: [
    { files: '*.astro', options: { parser: 'astro' } },
    { files: 'src/reference/releases.ts', options: { printWidth: 512, singleQuote: false } },
  ],
}
