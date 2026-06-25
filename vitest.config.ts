import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["exercises/**/*.test.ts", "src/**/*.test.ts"],
    // exercises import "./exercise" (the learner's WIP), not the solution.
  },
});
