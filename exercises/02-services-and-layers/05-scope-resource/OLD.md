# OLD.md — Resource cleanup before `Scope`

Read this before `exercise.ts`. This exercise teaches why resource lifetime should be owned by the
runtime, not by scattered `try/finally` blocks.

## 1. The problem

You acquire a resource and must release it on every exit path:

- success
- failure
- interruption/cancellation

The exercise proves this with a log: `"open"` must always be followed by `"close"`.

## 2. Default TypeScript solution

Plain TypeScript uses `try/finally`:

```ts
let open = 0;

const acquire = (name: string) => {
  open++;
  console.log(`acquired ${name} (open: ${open})`);
  return {
    name,
    release: () => {
      open--;
      console.log(`released ${name} (open: ${open})`);
    },
  };
};

async function useIt(): Promise<never> {
  throw new Error("work failed");
}

async function withOneResource() {
  const conn = acquire("conn");
  try {
    return await useIt();
  } finally {
    conn.release();
  }
}
```

## 3. What breaks

`try/finally` handles ordinary success and thrown failure. That is good.

But it does not give you one composable lifetime model for:

- interruption from an Effect timeout or fiber interrupt,
- many resources with reverse-order release,
- app-lifetime resources like pools and workers.

You can hand-roll `AbortController`, nested `try/finally`, and cleanup stacks, but then resource
safety depends on discipline.

## 4. Thunk solution by hand

Before Effect, imagine a small scope that stores finalizers:

```ts
class OldScope {
  private finalizers: Array<() => void> = [];

  addFinalizer(finalizer: () => void) {
    this.finalizers.push(finalizer);
  }

  close() {
    for (const finalizer of [...this.finalizers].reverse()) {
      finalizer();
    }
  }
}

function acquireRelease<A>(scope: OldScope, acquire: () => A, release: (a: A) => void): A {
  const resource = acquire();
  scope.addFinalizer(() => release(resource));
  return resource;
}
```

Now cleanup is registered with a scope instead of remembered at every use site.

## 5. How this maps to Effect

Effect gives this pattern a runtime implementation:

```ts
export const tracked = (
  log: Log,
): Effect.Effect<"handle", never, Scope.Scope> =>
  Effect.acquireRelease(
    Ref.update(log, (xs) => [...xs, "open"]).pipe(Effect.as("handle" as const)),
    () => Ref.update(log, (xs) => [...xs, "close"]),
  );
```

Mapping:

| Hand-written scope | Real Effect |
| --- | --- |
| `OldScope.addFinalizer` | finalizer registered in `Scope` |
| `acquireRelease(scope, acquire, release)` | `Effect.acquireRelease(acquire, release)` |
| `scope.close()` | `Effect.scoped(...)` closes scope automatically |
| manual cancellation handling | interruption runs finalizers |

## 6. Runnable mini-example

The tests drive `tracked(log)` through success, failure, and interruption. In all three cases the log
must end as:

```text
["open", "close"]
```

## 7. Trade-off

For one local resource in a short function, `try/finally` is clear and enough.

Use `Scope` when cleanup must compose across interruption, many resources, or application lifetime.

## 8. Now do the exercise

Open `exercise.ts`. Implement `tracked(log)` with `Effect.acquireRelease`.
