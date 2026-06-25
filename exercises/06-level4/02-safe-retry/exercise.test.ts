import { describe, expect, it } from "vitest";
import { Effect, Exit, Ref } from "effect";
import { retryUpload, StorageTransient, Unauthorized } from "./exercise";

describe("L4.02 safe-retry", () => {
  it("retries transient storage and eventually succeeds", async () => {
    const program = Effect.gen(function* () {
      const calls = yield* Ref.make(0);
      const upload = Ref.updateAndGet(calls, (n) => n + 1).pipe(
        Effect.flatMap((n) =>
          n >= 3 ? Effect.succeed("ok") : Effect.fail(new StorageTransient()),
        ),
      );
      const result = yield* retryUpload(upload);
      return { result, calls: yield* Ref.get(calls) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      result: "ok",
      calls: 3,
    });
  });

  it("does not retry Unauthorized", async () => {
    const program = Effect.gen(function* () {
      const calls = yield* Ref.make(0);
      const upload = Ref.update(calls, (n) => n + 1).pipe(
        Effect.zipRight(Effect.fail(new Unauthorized())),
      );
      const exit = yield* Effect.exit(retryUpload(upload));
      return { failed: Exit.isFailure(exit), calls: yield* Ref.get(calls) };
    });

    expect(await Effect.runPromise(program)).toEqual({
      failed: true,
      calls: 1,
    });
  });
});
