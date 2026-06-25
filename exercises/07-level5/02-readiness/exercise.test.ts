import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { BrokenDependency, HealthyDependency, makeReadiness } from "./exercise";

describe("L5.02 readiness", () => {
  it("succeeds when dependencies are healthy", async () => {
    expect(
      await Effect.runPromise(
        makeReadiness.pipe(Effect.provide(HealthyDependency)),
      ),
    ).toBe("ready");
  });

  it("fails when a dependency is down", async () => {
    const exit = await Effect.runPromiseExit(
      makeReadiness.pipe(Effect.provide(BrokenDependency)),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
