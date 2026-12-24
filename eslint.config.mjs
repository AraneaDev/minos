import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import jsdoc from 'eslint-plugin-jsdoc'

/** Exported declarations that carry the public surface, and so must be documented. */
const EXPORTED_DECLARATIONS = [
  'ExportNamedDeclaration > FunctionDeclaration',
  'ExportNamedDeclaration > ClassDeclaration',
  'ExportNamedDeclaration > TSInterfaceDeclaration',
  'ExportNamedDeclaration > TSTypeAliasDeclaration',
  'ExportNamedDeclaration > VariableDeclaration',
]

export default tseslint.config(
  { ignores: ['node_modules/**', 'website/.vitepress/dist/**', 'website/.vitepress/cache/**', 'dist/**', 'coverage/**', 'docs/**', '.claude-plugin/types/**', 'hooks/kit/**', 'scripts/check-ui-kit.mjs'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: tseslint.parser },
    plugins: { jsdoc },
    rules: {
      // The repo documents intent, not signatures: types already state the shape,
      // so a docblock that repeats them earns nothing. Require the comment and a
      // real description, and check any tags that are written, but never demand
      // @param/@returns boilerplate.
      'jsdoc/require-jsdoc': ['error', {
        publicOnly: true,
        // Contexts alone decide what needs a docblock: leaving the default
        // `require` on would report an exported function twice.
        require: {
          FunctionDeclaration: false,
          ClassDeclaration: false,
          MethodDefinition: false,
          ArrowFunctionExpression: false,
          FunctionExpression: false,
        },
        contexts: EXPORTED_DECLARATIONS,
      }],
      'jsdoc/require-description': ['error', { contexts: EXPORTED_DECLARATIONS }],
      'jsdoc/check-alignment': 'error',
      'jsdoc/check-param-names': 'error',
      'jsdoc/check-tag-names': 'error',
      // TypeScript already carries the types, so a `{string}` in a docblock is a
      // second copy that can go stale without anything noticing.
      'jsdoc/no-types': 'error',
      'jsdoc/no-undefined-types': 'off',
      'jsdoc/empty-tags': 'error',
      'jsdoc/no-multi-asterisks': 'error',

      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrors: 'none',
      }],
      '@typescript-eslint/no-explicit-any': 'error',
      // The report prints file paths and prompt text taken straight out of a
      // transcript. The control and bidi ranges in the sanitising patterns are
      // the point of those patterns, not an accident.
      'no-control-regex': 'off',
      // A transcript line that does not parse is skipped and counted, never
      // fatal: real transcripts contain them. That is what the empty catch
      // around the per-line parse is for.
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-console': ['error', { allow: ['error'] }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },

  {
    // Tests and one-off scripts are not a public surface, and they print by design.
    files: ['test/**/*.ts', 'test/**/*.tsx', 'scripts/**/*.ts'],
    rules: {
      'jsdoc/require-jsdoc': 'off',
      'jsdoc/require-description': 'off',
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  {
    // The CLI writes the report to stdout: that is its output, not a stray
    // debug print.
    files: ['src/cli.ts', 'src/commands/**/*.ts', 'src/report.ts'],
    rules: { 'no-console': 'off' },
  },
)
