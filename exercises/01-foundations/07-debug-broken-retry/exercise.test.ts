import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { makeCharger, safeCharge } from "./exercise";

describe("07 debug-broken-retry", () => {
  it("does not retry CardDeclined (exactly one call)", async () => {
    const run = Effect.gen(function* () {
      const charger = yield* makeCharger();
      const exit = yield* Effect.exit(safeCharge(charger, "declined"));
      const calls = yield* Ref.get(charger.calls);
      return { failed: Exit.isFailure(exit), calls };
    });
    const result = await Effect.runPromise(run);
    expect(result.failed).toBe(true);
    expect(result.calls).toBe(1);
  });

  it("retries flaky and eventually succeeds", async () => {
    const run = Effect.gen(function* () {
      const charger = yield* makeCharger();
      return yield* safeCharge(charger, "flaky");
    });
    expect(await Effect.runPromise(run)).toBe("charged");
  });
});
