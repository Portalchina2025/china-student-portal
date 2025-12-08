import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import importPlugin from "eslint-plugin-import";
import simpleImportSort from "eslint-plugin-simple-import-sort";

export default tseslint.config(
  { ignores: ["dist", "node_modules", "deployment"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      "import": importPlugin,
      "simple-import-sort": simpleImportSort,
    },
    settings: {
      "import/resolver": {
        typescript: true,
        node: true,
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
      // Allow any in specific cases (Supabase types, catch blocks)
      "@typescript-eslint/no-explicit-any": "warn",
      // Ignore missing deps in useEffect (controlled intentionally)
      "react-hooks/exhaustive-deps": "warn",
      
      // Import sorting
      "simple-import-sort/imports": [
        "warn",
        {
          groups: [
            // 1. React and external packages
            ["^react", "^@?\\w"],
            // 2. FSD aliases
            ["^@app", "^@shared", "^@entities", "^@features", "^@pages", "^@widgets", "^@processes"],
            // 3. Relative imports
            ["^\\.", "^\\.\\./"],
            // 4. Styles
            ["^.+\\.s?css$"],
          ],
        },
      ],
      "simple-import-sort/exports": "warn",
      "import/newline-after-import": "warn",
      
      // General quality
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "prefer-const": "warn",
    },
  },
);
