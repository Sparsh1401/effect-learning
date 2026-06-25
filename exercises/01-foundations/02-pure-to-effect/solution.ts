import { Data, Effect } from "effect";

export class JsonParseError extends Data.TaggedError("JsonParseError")<{
  readonly cause: unknown;
}> {}
export class LookupFailed extends Data.TaggedError("LookupFailed")<{
  readonly cause: unknown;
}> {}
export class UserNotFound extends Data.TaggedError("UserNotFound")<{
  readonly id: string;
}> {}

export const lookup = (
  id: string,
): Promise<{ id: string; name: string } | null> => {
  if (id === "explode") return Promise.reject(new Error("network down"));
  if (id === "ghost") return Promise.resolve(null);
  return Promise.resolve({ id, name: `user-${id}` });
};

export const parseJson = (
  input: string,
): Effect.Effect<unknown, JsonParseError> =>
  Effect.try({
    try: () => JSON.parse(input),
    catch: (cause) => new JsonParseError({ cause }),
  });

export const fetchUserName = (
  id: string,
): Effect.Effect<string, LookupFailed | UserNotFound> =>
  Effect.gen(function* () {
    const user = yield* Effect.tryPromise({
      try: () => lookup(id),
      catch: (cause) => new LookupFailed({ cause }),
    });
    if (user === null) return yield* Effect.fail(new UserNotFound({ id }));
    return user.name;
  });
