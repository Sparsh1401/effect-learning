# OLD.md — Bindings to layers

Read this before `exercise.ts`. Cloud bindings are the infrastructure analogue of `Layer.provide`.

## 1. The problem

Your app needs database, queue, and bucket URLs. Application logic should depend on service tags, not raw config. One binding is wired to `"missing"` instead of the real bucket URL.

## 2. Default TypeScript solution

```ts
interface Bindings { dbUrl: string; queueUrl: string; bucketUrl: string; }

function describeBindings(b: Bindings): string {
  return `${b.dbUrl}|${b.queueUrl}|${b.bucketUrl}`;
}
```

Every function threads `Bindings` manually — or reads a module singleton.

## 3. What breaks

`(b: Bindings) => string` hides deep coupling, no swap point for tests, and silent mis-wiring of one field.

## 4. Thunk solution by hand

```ts
type OldEffect<A, R> = (env: R) => A;

interface Env {
  readonly db: { url: string };
  readonly queue: { url: string };
  readonly bucket: { url: string };
}

const describeOld: OldEffect<string, Env> = (env) =>
  `${env.db.url}|${env.queue.url}|${env.bucket.url}`;
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `Env` record | `DbBinding \| QueueBinding \| BucketBinding` in `R` |
| pass `env` | `yield* DbBinding` |
| build in main | `Layer.mergeAll(Layer.succeed(...))` |

See [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) for Alchemy `bindings: { DB: db }`.

## 6. Trade-off

Passing `Bindings` as a parameter is fine for one function. Use tags + layers when many effects need the same bindings.

## 7. When plain TypeScript is enough

A single-file script with three URLs used once can destructure config inline.

## 8. Course chapters

- [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) — typed dependency wiring.
- [02 — Services and layers](../../../course/02-services-and-layers.md) — `Context.Tag` and `Layer.mergeAll`.

## 9. Now do the exercise

Open `exercise.ts`. Fix `makeAppLayer` so `BucketBinding` receives `bindings.bucketUrl`. Verify `describeBindings` reads all three tags.
