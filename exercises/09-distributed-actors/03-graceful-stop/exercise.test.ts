import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { makeStoppableActor } from "./exercise";

describe("D.03 graceful-stop", () => {
  it("runs cleanup and rejects future sends", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      const actor = yield* makeStoppableActor(log);
      yield* actor.stop;
      yield* actor.stop;
      const exit = yield* Effect.exit(actor.send("late"));
      return { failed: Exit.isFailure(exit), log: yield* Ref.get(log) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      failed: true,
      log: ["close"],
    });
  });
});
