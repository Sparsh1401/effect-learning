# OLD.md — Idempotent create before using Effect

Read this before `exercise.ts`. Retried API calls must not duplicate side effects. This exercise
implements `create(key)` so the same idempotency key always returns the **same** deployment.

## 1. The problem

`POST /deployments` with header `Idempotency-Key: k1` may arrive twice — client retry, network
timeout, or duplicate delivery.

Rules:

- Same key → same `Deployment` (same id), never a second row.
- Different keys → new deployments with new ids.
- Under concurrency, two simultaneous `create("dup")` must still mint exactly one id.

The questions a caller must know are:

- Is lookup + insert atomic, or can a retry slip between them?
- What state must be held together so seq and by-key map stay consistent?

Default TypeScript often splits check and insert into two steps.

## 2. Default TypeScript solution

A fair, common starting point — separate get and set on a shared map:

```ts
interface Deployment {
  readonly id: string;
  readonly key: string;
}

let seq = 0;
const byKey = new Map<string, Deployment>();

function create(key: string): Deployment {
  const existing = byKey.get(key);
  if (existing !== undefined) return existing;

  seq += 1;
  const dep: Deployment = { id: `dep_${seq}`, key };
  byKey.set(key, dep);
  return dep;
}

console.log(create("k1"));
console.log(create("k1")); // should match — but see concurrency
console.log(create("k2"));
```

Expected output (single-threaded):

```text
{ id: 'dep_1', key: 'k1' }
{ id: 'dep_1', key: 'k1' }
{ id: 'dep_2', key: 'k2' }
```

## 3. What breaks

The signature is:

```ts
(key: string) => Deployment
```

It hides production facts:

- **TOCTOU race:** Two concurrent callers both read `undefined`, both bump `seq`, both insert —
  two ids for one key.
- **Split state:** If `seq` and `byKey` live in separate variables updated separately, partial updates
  corrupt the map.
- **Retry window:** Between `get` and `set`, another request can insert — the retry creates a
  duplicate.

So the happy path looks idempotent, but concurrency and retries expose duplicate creates — exactly
what idempotency keys exist to prevent.

## 4. Thunk solution by hand

Before Effect, hold `{ seq, byKey }` in one mutable cell and update atomically:

```ts
interface State {
  seq: number;
  byKey: Map<string, Deployment>;
}

let state: State = { seq: 0, byKey: new Map() };

function createAtomic(key: string): Deployment {
  // pretend this is one critical section (mutex / DB transaction)
  const hit = state.byKey.get(key);
  if (hit !== undefined) return hit;

  const seq = state.seq + 1;
  const dep: Deployment = { id: `dep_${seq}`, key };
  state = { seq, byKey: new Map(state.byKey).set(key, dep) };
  return dep;
}
```

Read it as:

> Lookup and insert happen in one step on one state object. No get-then-set gap.

Real databases use a unique index on `key`; in memory you need an atomic modify.

## 5. How this maps to Effect

Effect holds state in `Ref` and makes lookup + insert one `Ref.modify`:

| Hand-written atomic cell | Real Effect |
| --- | --- |
| `let state = { seq, byKey }` | `Ref.make<State>({ seq: 0, byKey: HashMap.empty() })` |
| `map.get(key)` | `HashMap.get(s.byKey, key)` → `Option` |
| `if (existing) return existing` | branch with `Option.isSome` inside modify |
| one critical section | `Ref.modify(state, s => [result, newState] as const)` |
| `makeStore` factory | `Effect.gen` allocating the ref, returning `{ create }` |

Your exercise drills these directly:

```ts
const create = (key: string): Effect.Effect<Deployment> =>
  Ref.modify(state, (s) => {
    const existing = HashMap.get(s.byKey, key);
    if (Option.isSome(existing)) {
      return [existing.value, s] as const; // same id, state unchanged
    }
    const seq = s.seq + 1;
    const dep: Deployment = { id: `dep_${seq}`, key };
    return [dep, { seq, byKey: HashMap.set(s.byKey, key, dep) }] as const;
  });
```

`Ref.modify` is atomic — concurrent `create("dup")` calls serialize; exactly one wins the insert,
the other reads the stored row.

## 6. Trade-off

If idempotency is enforced by a database unique constraint on `key`, the app can attempt insert and
catch duplicate-key errors — no in-memory map needed.

Use atomic `Ref.modify` when:

- You are modeling the store in memory for tests or a local adapter.
- Check and insert must be one step without an external transaction coordinator.
- You need to reason about concurrent retries in unit tests.

## 7. When plain TypeScript is enough

A single-threaded CLI that never retries does not need atomic modify — plain `Map.get` + `set` works.
The pattern matters when retries or concurrent callers are real.

## 8. Nearest contrast

[05-structured-concurrency](../../../course/contrasts/05-structured-concurrency.md) — the get-then-set
gap is the same class of bug as read-then-write races: interleaving breaks assumptions that look fine
sequentially.

No direct contrast covers idempotency keys; the honest error-channel analogue is
[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) — duplicate creates are silent
"bugs," not typed failures.

## 9. Now do the exercise

Open `exercise.ts` and fix `create` inside `makeStore`:

- On existing key, return the same `Deployment` without bumping `seq`.
- On new key, bump `seq`, mint `dep_${seq}`, store in `byKey`.
- Do lookup + insert inside one `Ref.modify`. Tests green; stretch test: concurrent same-key → one id.
