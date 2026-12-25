import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([".open-next/**", ".wrangler/**", ".cf-dry/**", ".claude/**", ".next/**", "out/**", "build/**", "next-env.d.ts", ".playwright-mcp/**", ".desmo-debug/**", ".solveplot-debug/**"]),
]);
