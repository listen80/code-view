import standardPackage from 'eslint-config-standard-flat'

const standard = standardPackage.default || standardPackage

export default [
  {
    ignores: ['dist/**', 'scripts/**']
  },
  standard,
  {
    files: ['src/**/*.js', 'test/**/*.mjs'],
    languageOptions: {
      sourceType: 'module',
      globals: {
        document: 'readonly',
        HTMLElement: 'readonly',
        getComputedStyle: 'readonly',
        setTimeout: 'readonly'
      }
    },
    rules: {
      'no-debugger': 'warn',
      'comma-dangle': ['warn', 'always-multiline'],
      'no-extra-semi': 'error',
      camelcase: 'off',
      'no-unused-vars': 'warn',
      'no-new': 'warn',
      'no-duplicate-imports': 'error'
    }
  }
]
