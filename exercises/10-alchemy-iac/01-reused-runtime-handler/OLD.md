# OLD.md — Reused runtime handler

Read this before `exercise.ts`. A warm serverless handler should build its Effect runtime once, not on every invocation.

## 1. The problem

You expose an `handle(event)` function for a Lambda-style worker. Each call runs Effect programs that need a scoped `InvocationService` layer.

If you call `ManagedRuntime.make(AppLive(log))` inside `handle`, every warm invocation pays the full layer-build cost again — and scoped finalizers may never run until process shutdown.

The questions a caller must know:

- When is the runtime created?
- Who owns disposal when the process shuts down?
- Can warm invocations reuse the same scoped services?

Default TypeScript usually hides all three behind `async function handle(...)`.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
type Log = { lines: string[] };

const buildService = (log: Log) => {
  log.lines.push("build");
  return {
    handle: async (event: string) => {
      log.lines.push(event);
      return `ok:${event}`;
    },
    close: () => log.lines.push("close"),
  };
};

function makeHandler(log: Log) {
  return {
    handle: async (event: string) => {
      const service = buildService(log); // rebuilds every call
      return service.handle(event);
    },
    dispose: async () => {},
  };
}

const log: Log = { lines: [] };
const handler = makeHandler(log);
await handler.handle("a");
await handler.handle("b");
console.log(log.lines);
```

Expected output:

```text
['build', 'a', 'build', 'b']
```

## 3. What breaks

The signature is:

```ts
(event: string) => Promise<string>
```

That only shows the success value. It hides:

- **Hidden cost:** layer construction runs on every invocation.
- **Hidden lifecycle:** `close` never runs because nothing disposes the runtime.
- **Hidden requirement:** callers cannot tell the handler needs a pre-built runtime.

Warm containers exist precisely to amortize startup — rebuilding defeats that.

## 4. Thunk solution by hand

Before Effect, make lifecycle explicit:

```ts
type OldEffect<A, R> = (env: R) => Promise<A>;

interface HandlerEnv {
  readonly service: { handle: (e: string) => Promise<string> };
}

const makeHandlerOld =
  (build: () => Promise<HandlerEnv>, dispose: (env: HandlerEnv) => Promise<void>) =>
  {
    let env: HandlerEnv | null = null;
    return {
      handle: async (event: string) => {
        env ??= await build();
        return env.service.handle(event);
      },
      dispose: async () => {
        if (env) await dispose(env);
        env = null;
      },
    };
  };
```

Read it as: build the environment once, reuse it, dispose at the edge.

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| lazy `build()` | `ManagedRuntime.make(AppLive(log))` once |
| `env.service.handle` | `runtime.runPromise(program)` |
| `dispose(env)` | `runtime.dispose()` |
| scoped acquire/release | `Layer.scoped` + `Effect.acquireRelease` |

Your exercise moves `ManagedRuntime.make` outside the returned handler and wires `dispose` to release scoped resources.

See [08 — ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md) for why the runtime belongs at process scope.

## 6. Trade-off

For a one-shot CLI script, building services inline is fine.

Use a reused `ManagedRuntime` when the handler runs many times in one process, layers are scoped, and tests need to call `dispose()` to prove finalizers ran.

## 7. When plain TypeScript is enough

If the handler runs once and exits, or services are stateless singletons with no finalizers, a module-level object is enough.

## 8. Course chapters

- [10 — Alchemy IaC](../../../course/10-alchemy-iac.md) — resource scopes and finalization map to cloud infra lifecycles.
- [08 — ManagedRuntime](../../../course/08-bonus-rpc-managed-runtime.md) — long-lived runtimes at the process edge.

## 9. Now do the exercise

Open `exercise.ts`. Create the `ManagedRuntime` outside the returned handler so two invocations build the layer once, and implement `dispose()` so the scoped finalizer runs.
