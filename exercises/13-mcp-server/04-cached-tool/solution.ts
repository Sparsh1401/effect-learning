import { Data, Effect, HashMap, Option, Ref } from "effect";

export class ToolFailed extends Data.TaggedError("ToolFailed")<{
  readonly reason: string;
}> {}

type Entry =
  | {
      readonly type: "success";
      readonly value: string;
      readonly expiresAt: number;
    }
  | {
      readonly type: "failure";
      readonly error: ToolFailed;
      readonly expiresAt: number;
    };

export const makeCachedTool = (
  work: (key: string) => Effect.Effect<string, ToolFailed>,
  successTtlMs: number,
  failureTtlMs: number,
) =>
  Effect.gen(function* () {
    const cache = yield* Ref.make(HashMap.empty<string, Entry>());
    return {
      call: (key: string, nowMs: number): Effect.Effect<string, ToolFailed> =>
        Effect.gen(function* () {
          const cached = HashMap.get(yield* Ref.get(cache), key);
          if (Option.isSome(cached) && cached.value.expiresAt > nowMs) {
            if (cached.value.type === "success") return cached.value.value;
            return yield* Effect.fail(cached.value.error);
          }

          const exit = yield* Effect.exit(work(key));
          if (exit._tag === "Success") {
            yield* Ref.update(cache, (m) =>
              HashMap.set(m, key, {
                type: "success",
                value: exit.value,
                expiresAt: nowMs + successTtlMs,
              }),
            );
            return exit.value;
          }

          const error = new ToolFailed({ reason: "failed" });
          yield* Ref.update(cache, (m) =>
            HashMap.set(m, key, {
              type: "failure",
              error,
              expiresAt: nowMs + failureTtlMs,
            }),
          );
          return yield* Effect.fail(error);
        }),
    };
  });
