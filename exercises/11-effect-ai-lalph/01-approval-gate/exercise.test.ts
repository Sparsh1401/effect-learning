import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { deployTool } from "./exercise";

describe("AI.01 approval-gate", () => {
  it("requires explicit approval", async () => {
    const denied = await Effect.runPromiseExit(deployTool("dep_1", null));
    const allowed = await Effect.runPromise(deployTool("dep_1", "approved"));

    expect(Exit.isFailure(denied)).toBe(true);
    expect(allowed).toBe("deployed:dep_1");
  });
});
