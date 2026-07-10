import js from '@eslint/js';
import globals from 'globals';

export default [
  // 保存済み X ページの付随アセット（フィクスチャ）は lint 対象外
  { ignores: ['**/*_files/**', 'tests/**/*.html'] },
  js.configs.recommended,
  {
    files: ['src/content/**/*.js', 'src/options/**/*.js', 'src/shared/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        chrome: 'readonly',
      },
    },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
  },
];
