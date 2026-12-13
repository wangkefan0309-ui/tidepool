import { defineConfig } from 'eslint/config';
import obsidianmd from 'eslint-plugin-obsidianmd';

export default defineConfig([
  ...obsidianmd.configs.recommended,
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true },
    },
  },
  {
    // Keep the pinned XML validator and RSS entity decoder for their existing parsing behavior.
    files: ['src/core/xml-validation.ts', 'src/server/rss.ts'],
    rules: { '@typescript-eslint/no-deprecated': 'off' },
  },
  {
    // Obsidian skips display() when definitions are non-empty. The draft settings editor uses display().
    files: ['src/plugin/main.ts'],
    rules: { 'obsidianmd/settings-tab/prefer-setting-definitions': 'off' },
  },
  {
    files: ['src/{core,plugin,ui}/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: ':matches(MemberExpression[property.name=/^(innerHTML|outerHTML|insertAdjacentHTML)$/], MemberExpression[property.value=/^(innerHTML|outerHTML|insertAdjacentHTML)$/])',
        message: 'Build or read DOM content through nodes and text APIs.',
      }, {
        selector: ':matches(CallExpression[callee.name="setInterval"], CallExpression[callee.property.name="setInterval"]):not(CallExpression[callee.property.name="registerInterval"] > CallExpression)',
        message: 'Register interval timers with the owning Obsidian component.',
      }],
    },
  },
]);
