import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { addTool } from "./exercise";

describe("MCP.01 hello-tool", () => {
  it("validates input and returns the add result", async () => {
    expect(await Effect.runPromise(addTool({ a: 2, b: 3 }))).toBe(5);
    expect(Exit.isFailure(await Effect.runPromiseExit(addTool({ a: 2 })))).toBe(
      true,
    );
  });
});
