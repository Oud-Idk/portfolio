import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        ".open-next/**",
        ".wrangler/**",
        "out/**",
        "build/**",
        "dist/**",
        "**/dist/**",
        "studio/node_modules/**",
        "next-env.d.ts",
    ]),
    // Must be last: disables ESLint rules that conflict with Prettier.
    prettier,
]);
export default eslintConfig;
