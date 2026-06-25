# OLD.md — Resource finalize

Read this before `exercise.ts`. Infrastructure reconciliation must destroy resources removed from the declaration — the IaC analogue of Effect `Scope` release.

## 1. The problem

You track active cloud resources in a `Ref`. On each reconcile pass, you receive the next declared set. Resources that were active but are no longer declared must be recorded as destroyed.

The questions a maintainer must answer:

- Which resources are currently live?
- Which were removed since the last pass?
- Is reconciliation idempotent?

Default TypeScript often mutates a shared object without a clear diff story.

## 2. Default TypeScript solution

```ts
interface InfraState {
  active: Set<string>;
  destroyed: string[];
}

const state: InfraState = { active: new Set(["old", "keep"]), destroyed: [] };

function reconcile(declared: string[]) {
  for (const id of declared) state.active.add(id);
  // forgot to detect removals
}

reconcile(["keep", "new"]);
console.log([...state.active], state.destroyed);
```

Expected output:

```text
['old', 'keep', 'new'] []
```

`old` should have been destroyed but was never removed from `active`.

## 3. What breaks

The signature `(declared: string[]) => void` hides that `active` should equal the last declared set, removed resources are never finalized, and repeated calls may miss destroys.

## 4. Thunk solution by hand

```ts
const reconcileOld = (state: InfraState, declared: readonly string[]) => {
  const next = new Set(declared);
  const removed = [...state.active].filter((id) => !next.has(id));
  return {
    active: next,
    destroyed: [...state.destroyed, ...removed],
  };
};
```

Read it as: `removed = active - next`, then replace `active` with `next`.

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| mutate in place | `Ref.update(state, fn)` |
| set diff | compare `current.active` with `new Set(declared)` |
| record destroyed | append `removed` to `destroyed` |
| IaC finalize | `Scope` release when resource leaves the graph |

See [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) for how `app.finalize()` destroys resources no longer in code.

## 6. Trade-off

Inline set logic is readable for three resources. Use `Ref`-backed reconciliation when state is shared across fibers and you need atomic read-modify-write.

## 7. When plain TypeScript is enough

A one-off deploy script that tears down everything at the end can use imperative loops with no `Ref`.

## 8. Course chapters

- [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) — scopes, state, and finalization.
- [02 — Services and layers](../../../course/02-services-and-layers.md) — `Ref` patterns.

## 9. Now do the exercise

Open `exercise.ts`. In `reconcile`, compute removed resources (`active - declared`), append them to `destroyed`, and set `active` to the new declared set.
