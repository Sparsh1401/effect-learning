import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { makeToolRegistry } from "./exercise";

describe("A.02 tool-validation", () => {
  const registry = makeToolRegistry({
    deployStatus: {
      validate: (input: unknown): input is { id: string } =>
        typeof input === "object" &&
        input !== null &&
        typeof (input as { id?: unknown }).id === "string",
      run: (input) => Effect.succeed(`status:${input.id}`),
    },
  });

  it("runs valid tool input", async () => {
    expect(
      await Effect.runPromise(registry.call("deployStatus", { id: "dep_1" })),
    ).toBe("status:dep_1");
  });

  it("fails malformed input as ToolError", async () => {
    const exit = await Effect.runPromiseExit(
      registry.call("deployStatus", { nope: true }),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
