import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    ignores: [
      'node_modules/',
      'dist/',
      'src/generated/',
      'openapi.json',
      'babel.config.js',
      'eslint.config.js',
      'scripts/**',
      'jest.setup.ts',
      '**/*.spec.ts',
      '**/*.spec.tsx',
      'src/fonts.ts',
      'jest.config.cjs',
      'jest.globals.cjs',
    ],
  },
)