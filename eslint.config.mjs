import hooks from "eslint-plugin-react-hooks";
import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["apps/web/public/mediapipe/**", "**/node_modules/**", "**/.next/**", "**/dist/**", "**/.expo/**", "**/next-env.d.ts", "packages/database/src/types.ts", "supabase/.temp/**", "**/test-results/**"] },
  ...ts.configs.recommended,
  { files: ["**/*.{ts,tsx}"], plugins: { "react-hooks": hooks }, rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "warn" } },
  { rules: { "@typescript-eslint/no-explicit-any": "off", "@typescript-eslint/no-unused-expressions": ["error", { allowShortCircuit: true, allowTernary: true }], "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_", ignoreRestSiblings: true }], "no-eval": "error", "no-debugger": "error" } },
  { files: ["**/*.config.{js,cjs}", "apps/mobile/*.js"], rules: { "@typescript-eslint/no-require-imports": "off" } },
);
