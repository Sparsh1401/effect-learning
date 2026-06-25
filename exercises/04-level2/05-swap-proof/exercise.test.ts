import { describe, expect, it } from "vitest";
import { Effect, Exit } from "effect";
import { BrokenStore, WorkingStore, fetchOrFail } from "./exercise";

describe("L2.05 swap-proof", () => {
  it("works with the working layer", async () => {
    expect(
      await Effect.runPromise(
        fetchOrFail("d1").pipe(Effect.provide(WorkingStore)),
      ),
    ).toBe("value:d1");
  });
  it("propagates RepoError with the broken layer", async () => {
    const exit = await Effect.runPromiseExit(
      fetchOrFail("d1").pipe(Effect.provide(BrokenStore)),
    );
    expect(Exit.isFailure(exit)).toBe(true);
  });
});
