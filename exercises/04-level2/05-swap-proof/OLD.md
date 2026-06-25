# OLD.md — Prove the swap before using Effect

Read this before `exercise.ts`. Ports are only worth the ceremony if the **same** use-case runs
against different adapters. This exercise implements `fetchOrFail` once and proves success and failure
follow whichever `Store` layer you provide.

## 1. The problem

`fetchOrFail(id)` reads a `Store` port and returns the stored value, or fails with `RepoError`.

You must implement:

- `WorkingStore` — returns `` `value:${id}` ``.
- `BrokenStore` — always fails `RepoError`.

Then run `fetchOrFail` twice with different layers. The use-case code must not change; only the
provided layer changes behavior.

The questions a caller must know are:

- Does my logic actually depend on the port, or is it still coupled to one implementation?
- When the store fails, does `RepoError` propagate unchanged?

Default TypeScript often uses global mocks instead of local swaps.

## 2. Default TypeScript solution

A fair version many teams write first — module singleton plus test-time replacement:

```ts
class RepoError extends Error {
  readonly _tag = "RepoError";
  constructor(readonly cause: string) {
    super(cause);
  }
}

let storeImpl = {
  get(id: string): string {
    return `value:${id}`;
  },
};

function fetchOrFail(id: string): string {
  try {
    return storeImpl.get(id);
  } catch (e) {
    throw new RepoError({ cause: String(e) });
  }
}

// test 1: default works
console.log(fetchOrFail("x"));

// test 2: swap global
storeImpl = {
  get: () => {
    throw new RepoError({ cause: "db down" });
  },
};

try {
  fetchOrFail("x");
} catch (e) {
  console.log("failed:", (e as RepoError).cause);
}
```

Expected output:

```text
value:x
failed: db down
```

## 3. What breaks

The signature is:

```ts
(id: string) => string
```

It hides production facts:

- **Global mutation:** Replacing `storeImpl` affects every test in the process. Order-dependent flakes
  follow.
- **Coupling survives:** `fetchOrFail` still closes over `storeImpl` at module scope. Production and
  test share one binding unless you reassign it.
- **Error channel hidden:** `RepoError` is thrown, not listed in the return type. Callers cannot see
  failure in the signature.

So the demo "proves" swapping works, but the mechanism is fragile global state — not a port boundary.

## 4. Thunk solution by hand

Before Effect, pass the store in the environment and call the same function twice with different envs:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

interface Store {
  readonly get: (id: string) => Result<string, RepoError>;
}

type OldEffect<A, E, R> = (env: R) => Result<A, E>;

const fetchOrFailOld =
  (id: string): OldEffect<string, RepoError, Store> =>
  (store) =>
    store.get(id);

const working: Store = {
  get: (id) => ({ _tag: "Ok", value: `value:${id}` }),
};

const broken: Store = {
  get: () => ({ _tag: "Err", error: new RepoError({ cause: "db down" }) }),
};

console.log(fetchOrFailOld("x")(working));
console.log(fetchOrFailOld("x")(broken));
```

Read it as:

> Same function, two local envs. No globals mutated. Errors are data in `E`, not thrown surprises.

## 5. How this maps to Effect

Effect puts `Store` in `R` and swaps layers with `provide`:

| Hand-written env | Real Effect |
| --- | --- |
| `(env: Store) => Result<string, RepoError>` | `Effect.Effect<string, RepoError, Store>` |
| `working` / `broken` objects | `WorkingStore` / `BrokenStore` layers |
| `store.get(id)` | `Effect.gen`: `const s = yield* Store; yield* s.get(id)` |
| call with fake env | `fetchOrFail(id).pipe(Effect.provide(WorkingStore))` |
| `RepoError` in Result | `Effect.fail(new RepoError(...))` — same tag propagates |

Your exercise drills these directly:

```ts
export const fetchOrFail = (
  id: string,
): Effect.Effect<string, RepoError, Store> =>
  Effect.gen(function* () {
    const store = yield* Store;
    return yield* store.get(id);
  });
```

The test runs identical `fetchOrFail("x")` with `WorkingStore` (success) and `BrokenStore` (failure).
The use-case never mentions which adapter is live — that is entirely `provide`'s job.

## 6. Trade-off

If `fetchOrFail(store, id)` already takes the store as a parameter, calling it twice with different
objects proves the same thing without layers.

Use layers when:

- The store is needed deep in an Effect program.
- You want one `provide` at the edge instead of threading parameters through every function.
- Tests must isolate implementations per run without global patches.

## 7. When plain TypeScript is enough

Unit tests that pass `{ get: ... }` directly into a pure function already demonstrate swap-ability.
Layers add value when the dependency is injected through `R`, not through the first argument.

## 8. Nearest contrast

[03-hidden-dependencies](../../../course/contrasts/03-hidden-dependencies.md) — a module-level
`storeImpl` is a hidden singleton. `Store` in `R` plus explicit `provide` is local, typed swapping.

Also see [04-swap-test-layer](../../02-services-and-layers/04-swap-test-layer/OLD.md) for the same
pattern applied to a mailer port and test recording.

## 9. Now do the exercise

Open `exercise.ts` and:

- Make `fetchOrFail` read `Store` and delegate to `get`.
- Implement `WorkingStore` (returns `` `value:${id}` ``) and `BrokenStore` (always `RepoError`).
- Confirm the same `fetchOrFail` succeeds with one layer and fails with the other. Tests green.
