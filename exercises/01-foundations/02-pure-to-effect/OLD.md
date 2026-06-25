# OLD.md — Wrap the messy world before using Effect

Read this before `exercise.ts`. This exercise teaches the boundary where normal JavaScript throws,
rejects, or returns `null`, and your program turns those cases into named failures.

## 1. The problem

You need to parse JSON input, read a user id, look up the user, and return the user's name.

Three things can go wrong:

- The JSON is invalid.
- The lookup rejects because the backend is down.
- The backend returns `null` because the user does not exist.

The caller should be able to handle those three cases differently.

## 2. Default TypeScript solution

This is the normal `async`/`await` version:

```ts
const lookup = (id: string): Promise<{ id: string; name: string } | null> => {
  if (id === "explode") return Promise.reject(new Error("network down"));
  if (id === "ghost") return Promise.resolve(null);
  return Promise.resolve({ id, name: `user-${id}` });
};

async function fetchUserName(input: string): Promise<string> {
  const id = JSON.parse(input).id;
  const user = await lookup(id);

  if (user === null) {
    throw new Error("user not found");
  }

  return user.name;
}

async function main() {
  console.log(await fetchUserName('{"id":"u1"}'));

  for (const bad of ['{"id":', '{"id":"ghost"}', '{"id":"explode"}']) {
    await fetchUserName(bad).catch((e) =>
      console.log("failed:", (e as Error).message),
    );
  }
}

main();
```

Expected output:

```text
user-u1
failed: Unexpected end of JSON input
failed: user not found
failed: network down
```

## 3. What breaks

The signature is:

```ts
(input: string) => Promise<string>
```

It says only: "I eventually produce a string."

It does not say:

- JSON parsing can fail.
- Lookup can fail.
- User can be missing.

All failures arrive in `catch (e)` as `unknown`/`any`. If you want to respond differently, you end
up checking strings like `e.message === "user not found"`, which the compiler cannot verify.

## 4. Thunk solution by hand

Before Effect, build the missing idea yourself: a lazy async computation that returns a typed
`Result` instead of throwing.

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type AsyncOldEffect<A, E> = () => Promise<Result<A, E>>;
```

Now create named errors:

```ts
class JsonParseError {
  readonly _tag = "JsonParseError";
  constructor(readonly cause: unknown) {}
}

class LookupFailed {
  readonly _tag = "LookupFailed";
  constructor(readonly cause: unknown) {}
}

class UserNotFound {
  readonly _tag = "UserNotFound";
  constructor(readonly id: string) {}
}
```

You can wrap throwing code by hand:

```ts
const parseJsonOld = (
  input: string,
): AsyncOldEffect<{ id: string }, JsonParseError> =>
  async () => {
    try {
      return { _tag: "Ok", value: JSON.parse(input) };
    } catch (cause) {
      return { _tag: "Err", error: new JsonParseError(cause) };
    }
  };
```

And Promise-rejecting code by hand:

```ts
const lookupOld = (
  id: string,
): AsyncOldEffect<{ id: string; name: string } | null, LookupFailed> =>
  async () => {
    try {
      return { _tag: "Ok", value: await lookup(id) };
    } catch (cause) {
      return { _tag: "Err", error: new LookupFailed(cause) };
    }
  };
```

Then sequence the steps manually:

```ts
const fetchUserNameOld = (
  input: string,
): AsyncOldEffect<string, JsonParseError | LookupFailed | UserNotFound> =>
  async () => {
    const parsed = await parseJsonOld(input)();
    if (parsed._tag === "Err") return parsed;

    const user = await lookupOld(parsed.value.id)();
    if (user._tag === "Err") return user;

    if (user.value === null) {
      return { _tag: "Err", error: new UserNotFound(parsed.value.id) };
    }

    return { _tag: "Ok", value: user.value.name };
  };
```

This is the same core idea as Effect:

```ts
AsyncOldEffect<string, JsonParseError | LookupFailed | UserNotFound>
//             A       E
```

The problem is that writing `Result` plumbing by hand gets noisy fast.

## 5. How this maps to Effect

Effect gives names to the hand-written pieces:

| Hand-written thunk | Real Effect |
| --- | --- |
| `AsyncOldEffect<A, E>` | `Effect.Effect<A, E>` |
| `try/catch` around sync code | `Effect.try({ try, catch })` |
| `try/catch` around Promise code | `Effect.tryPromise({ try, catch })` |
| returning `{ _tag: "Err", error }` | `Effect.fail(error)` |
| manual step-by-step `if (Err) return Err` | `yield*` inside `Effect.gen` |

The Effect version is shorter because `yield*` performs the "if this failed, stop and return the
error" plumbing for you:

```ts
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
```

Under the hood, `Effect.gen` is doing the same thing your manual `Result` code did:

- Run the first effect.
- If it fails, stop and return the failure.
- If it succeeds, unwrap the success value and continue.
- Infer the union of failures into `E`.

## 6. Runnable mini-example

Use this mental model while solving the exercise:

```ts
const parseJson = (input: string): Effect.Effect<unknown, JsonParseError> =>
  Effect.try({
    try: () => JSON.parse(input),
    catch: (cause) => new JsonParseError({ cause }),
  });
```

Predict:

```ts
Effect.runPromise(parseJson('{"ok":true}'));
Effect.runPromise(parseJson('{"ok":'));
```

The first succeeds. The second rejects at the runtime edge with a typed `JsonParseError` because the
expected failure is now in `E`, not an untyped thrown `SyntaxError` leaking across your boundary.

## 7. Trade-off

For a one-line script, plain `try/catch` is enough.

Use Effect at boundaries where failures cross function boundaries, need tests, need retry policy, or
must be handled differently by tag.

## 8. Now do the exercise

Open `exercise.ts` and implement:

- `parseJson(input)` with `Effect.try`.
- `fetchUserName(id)` with `Effect.tryPromise`, `Effect.fail`, and either `Effect.gen` or `flatMap`.
