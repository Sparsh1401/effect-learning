import { describe, expect, it } from "vitest";
import { Effect, Fiber, Ref } from "effect";
import { withSandbox } from "./exercise";

describe("A.04 sandbox-finalizer", () => {
  it("releases on interruption", async () => {
    const program = Effect.gen(function* () {
      const log = yield* Ref.make<ReadonlyArray<string>>([]);
      const fiber = yield* Effect.fork(
        Effect.scoped(withSandbox(log, Effect.never)),
      );
      yield* Effect.sleep("10 millis");
      yield* Fiber.interrupt(fiber);
      return yield* Ref.get(log);
    });

    expect(await Effect.runPromise(program)).toEqual(["open", "close"]);
  });
});
