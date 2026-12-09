export default [
  {ignores:['data/**','artifacts/**','docs/assets/**']},
  {
    files:['**/*.mjs','**/*.js'],
    languageOptions:{ecmaVersion:'latest',sourceType:'module'},
    rules:{'no-debugger':'error','no-dupe-keys':'error','no-unreachable':'error','no-duplicate-case':'error','no-invalid-regexp':'error'},
  },
];
