import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { bumpTwice, Counter } from "./exercise";

describe("02 effect-service", () => {
  it("provides a working counter via .Default", async () => {
    const out = await Effect.runPromise(
      bumpTwice.pipe(Effect.provide(Counter.Default)),
    );
    expect(out).toBe(2);
  });
});
