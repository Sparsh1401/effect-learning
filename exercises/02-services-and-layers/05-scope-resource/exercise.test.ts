import { describe, expect, it } from "vitest";
import { Effect, Fiber, Ref } from "effect";
import { tracked } from "./exercise";

describe("05 scope-resource", () => {
  it("releases on success", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      yield* Effect.scoped(
        tracked(log).pipe(Effect.flatMap(() => Effect.void)),
      );
      return yield* Ref.get(log);
    });
    expect(await Effect.runPromise(program)).toEqual(["open", "close"]);
  });

  it("releases on failure", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      yield* Effect.scoped(
        tracked(log).pipe(Effect.flatMap(() => Effect.fail("boom"))),
      ).pipe(Effect.ignore);
      return yield* Ref.get(log);
    });
    expect(await Effect.runPromise(program)).toEqual(["open", "close"]);
  });

  it("releases on interruption", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      const fiber = yield* Effect.fork(
        Effect.scoped(tracked(log).pipe(Effect.flatMap(() => Effect.never))),
      );
      // give the fiber a tick to acquire
      yield* Effect.sleep("10 millis");
      yield* Fiber.interrupt(fiber);
      return yield* Ref.get(log);
    });
    expect(await Effect.runPromise(program)).toEqual(["open", "close"]);
  });
});
