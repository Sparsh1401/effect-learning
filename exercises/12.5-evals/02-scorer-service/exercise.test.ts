import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { ExactMatchScorer, scoreOne } from "./exercise";

describe("E.02 scorer-service", () => {
  it("scores 1.0 when equal", async () => {
    const s = await Effect.runPromise(
      scoreOne(" hi ", "hi").pipe(Effect.provide(ExactMatchScorer)),
    );
    expect(s.value).toBe(1.0);
  });
  it("scores 0.0 when different", async () => {
    const s = await Effect.runPromise(
      scoreOne("a", "b").pipe(Effect.provide(ExactMatchScorer)),
    );
    expect(s.value).toBe(0.0);
  });
});
