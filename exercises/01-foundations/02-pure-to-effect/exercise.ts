import { Data, Effect } from "effect";
import { cause } from "effect/Effect";

export class JsonParseError extends Data.TaggedError("JsonParseError")<{
  readonly cause: unknown;
}> {}
export class LookupFailed extends Data.TaggedError("LookupFailed")<{
  readonly cause: unknown;
}> {}
export class UserNotFound extends Data.TaggedError("UserNotFound")<{
  readonly id: string;
}> {}

// Simulated flaky backend. Do NOT change. id "ghost" -> resolves null; id "explode" -> rejects.
export const lookup = (
  id: string,
): Promise<{ id: string; name: string } | null> => {
  if (id === "explode") return Promise.reject(new Error("network down"));
  if (id === "ghost") return Promise.resolve(null);
  return Promise.resolve({ id, name: `user-${id}` });
};

// TODO 1: wrap JSON.parse. Fail with JsonParseError on throw.
export const parseJson = (
  input: string,
): Effect.Effect<string, JsonParseError> =>
  Effect.try({
    try: () => JSON.parse(input),
    catch: (cause) => new JsonParseError({ cause }),
  });

// TODO 2: wrap lookup. Reject -> LookupFailed. null -> UserNotFound. Otherwise the name.
export const fetchUserName = (
  id: string,
): Effect.Effect<string, LookupFailed | UserNotFound> =>
  Effect.gen(function* () {
    const user = yield* Effect.tryPromise({
      try: () => lookup(id),
      catch: (cause) => new LookupFailed({ cause }),
    });
    if (user === null) {
      return yield* Effect.fail(new UserNotFound({ id }));
    }
    return user.name;
  });
