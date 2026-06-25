import { describe, expect, it } from "vitest";
import { Effect } from "effect";
import { makeActor } from "./exercise";

describe("D.01 mini-actor", () => {
  it("handles concurrent increment messages", async () => {
    const program = Effect.gen(function* () {
      const actor = yield* makeActor;
      yield* Effect.all(
        Array.from({ length: 100 }, () => actor.increment),
        {
          concurrency: "unbounded",
        },
      );
      return yield* actor.get;
    });

    expect(await Effect.runPromise(program)).toBe(100);
  });
});
