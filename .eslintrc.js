module.exports = {
  env: {
    node: true,
  },
  extends: [
    'plugin:vue/vue3-essential',
    'eslint:recommended',
    'plugin:prettier/recommended',
  ],
  parserOptions: {
    parser: '@babel/eslint-parser',
    sourceType: 'module',
  },
  plugins: ['require-sort', 'sort-requires-by-path'],
  root: true,
  rules: {
    'no-console': 'off',
    'no-debugger': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
    'prettier/prettier': [
      'warn',
      {
        endOfLine: 'auto',
        semi: true,
        singleQuote: true,
        trailingComma: 'all',
      },
    ],
    'require-sort/require-sort': ['warn', { ignoreDeclarationSort: true }],
    'sort-requires-by-path/sort-requires-by-path': 'warn',
  },
};
