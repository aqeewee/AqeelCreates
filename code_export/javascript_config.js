// ==========================================================================
// FILE: eslint.config.js
// ==========================================================================
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'code_export/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
