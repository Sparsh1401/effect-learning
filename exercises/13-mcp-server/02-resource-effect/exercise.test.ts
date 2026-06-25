import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { readResource } from "./exercise";

describe("MCP.02 resource-effect", () => {
  it("reads existing resources and fails missing ones", async () => {
    expect(await Effect.runPromise(readResource("effect://readme/core"))).toBe(
      "Effect core docs",
    );
    expect(
      Exit.isFailure(
        await Effect.runPromiseExit(readResource("effect://missing")),
      ),
    ).toBe(true);
  });
});
