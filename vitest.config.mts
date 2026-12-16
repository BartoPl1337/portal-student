import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": rootDir,
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "convex",
          include: ["convex/**/*.test.{ts,js}"],
          environment: "edge-runtime",
          server: {
            deps: {
              inline: ["convex-test", "@convex-dev/better-auth"],
            },
          },
        },
      },
      {
        extends: true,
        test: {
          name: "frontend",
          include: ["lib/**/*.test.{ts,tsx}", "components/**/*.test.{ts,tsx}"],
          exclude: ["convex/**"],
          environment: "jsdom",
        },
      },
    ],
  },
});
