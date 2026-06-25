# OLD.md — ManagedRuntime lifecycle before using Effect

Read this before `exercise.ts`. This exercise is about a **long-lived runtime**: acquire scoped
services when the runtime starts, run effects against them, and run finalizers on `dispose()`.

## 1. The problem

A process-level app needs a resource that logs `"open"` on acquire, `"touch"` on use, and `"close"`
on shutdown. Disposing the `ManagedRuntime` must run scoped finalizers.

The questions a maintainer must answer are:

- When does acquisition run?
- Does disposal always release scoped services?
- Can tests assert the log sequence `open → touch → close`?

Default TypeScript often initializes globals and hopes `process.on("exit")` cleans up.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
const log: string[] = [];

const resource = {
  touch: () => {
    log.push("touch");
  },
};

// BUG: never logs "open" or "close"
console.log(resource.touch());
console.log(log);
```

Expected output:

```text
undefined
[ 'touch' ]
```

No acquire/release lifecycle — shutdown leaks or skips cleanup.

## 3. What breaks

The starter uses `Layer.scoped` but only succeeds immediately:

```ts
const ResourceLive = (log: Log): Layer.Layer<Resource> =>
  Layer.scoped(
    Resource,
    Effect.succeed(
      Resource.of({ touch: Ref.update(log, (lines) => [...lines, "touch"]) }),
    ),
  ); // TODO: acquire/release with open/close logging.
```

- **Missing acquire:** `"open"` never appends.
- **Missing finalizer:** `runtime.dispose()` does not append `"close"`.

Scoped lifecycle is the whole point of `ManagedRuntime` + `Layer.scoped`.

## 4. Thunk solution by hand

Before Effect, model acquire/use/release explicitly:

```ts
type Resource = { readonly touch: () => void };
type Release = () => void;

const acquireResourceOld = (log: string[]): { resource: Resource; release: Release } => {
  log.push("open");
  return {
    resource: {
      touch: () => {
        log.push("touch");
      },
    },
    release: () => {
      log.push("close");
    },
  };
};

const log: string[] = [];
const { resource, release } = acquireResourceOld(log);
resource.touch();
release();
console.log(log);
```

Expected output:

```text
[ 'open', 'touch', 'close' ]
```

Acquire and release are paired — disposal is not optional.

## 5. How this maps to Effect

Effect encodes acquire/release in scoped layers and `ManagedRuntime`:

| Hand-written lifecycle | Real Effect |
| --- | --- |
| `log.push("open")` on start | `Effect.acquireRelease(acquire, release)` inside `Layer.scoped` |
| `touch` effect | `Resource.of({ touch: Ref.update(log, ...) })` |
| `log.push("close")` on shutdown | release effect in `acquireRelease` |
| process-level holder | `ManagedRuntime.make(ResourceLive(log))` |
| run programs | `runtime.runPromise(program)` |
| shutdown | `runtime.dispose()` runs finalizers |

Your exercise:

```ts
export const makeAppRuntime = (log: Log) =>
  ManagedRuntime.make(ResourceLive(log));
```

Fix `ResourceLive` so scoped acquisition logs `"open"`, the finalizer logs `"close"`, and disposal
runs that finalizer once.

## 6. Trade-off

`try/finally` in `main()` works for one resource. `ManagedRuntime` centralizes layer composition
for servers and desktop main processes that run many effects over one lifetime.

## 7. When plain TypeScript is enough

A short CLI that opens a file, reads it, and exits can use `try/finally` once. Managed runtimes
matter when the process stays alive and many modules share the same scoped services.

## 8. Nearest contrast

Resource cleanup on all exit paths —
[04-resource-cleanup](../../../course/contrasts/04-resource-cleanup.md). Chapter:
[08 · Bonus — Effect RPC + ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md)
§4 (`ManagedRuntime` — a long-lived runtime you control).

## 9. Now do the exercise

Open `exercise.ts`. Implement `ResourceLive` with real acquire/release logging (`"open"` /
`"close"`). Touching the service via the runtime should log `"touch"`; `dispose()` should append
`"close"`.
