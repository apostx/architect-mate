import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

export default defineConfig({
  // Relative asset URLs, so the build works under any path (GitHub Pages serves it from
  // /architect-mate/).
  base: "./",
  plugins: [react()],
  define: {
    // release-please keeps the version in package.json; the app shows it.
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  test: {
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
