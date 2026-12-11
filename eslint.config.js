import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', 'coverage/', 'sdk/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['src/**'], languageOptions: { globals: globals.browser } },
  { files: ['scripts/**', '*.config.*'], languageOptions: { globals: globals.node } },
  { rules: { 'no-console': ['error', { allow: ['info', 'warn', 'error'] }] } },
  prettier,
);
