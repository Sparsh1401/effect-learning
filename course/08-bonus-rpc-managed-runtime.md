# 08 · Bonus — Effect RPC + `ManagedRuntime` (the latest patterns)

> **Prerequisites:** Levels 2–4 (services, layers, streams).
> **Objective:** type-safe end-to-end RPC with a shared contract, and long-lived runtimes via
> `ManagedRuntime` — the architecture from Lucas Barake's
> [Electron + Effect.ts](https://www.youtube.com/watch?v=civWwuZ0wmo)
> ([repo](https://github.com/lucas-barake/effect-electron-example)).
> **Estimated time:** 6–8 hours.

Our platform talks HTTP. But for an admin client, a desktop app, or service-to-service calls,
**Effect RPC** gives you a single typed contract shared by client and server — no hand-written
fetch wrappers, no drift, typed errors across the wire.

Deps: `npm i @effect/rpc @effect/platform`.

## 1. One contract = the single source of truth

```ts
// shared/deployment-rpcs.ts  (imported by BOTH server and client)
import { Rpc, RpcGroup } from "@effect/rpc";
import { Schema } from "effect";

export class DeploymentRpcs extends RpcGroup.make(
  Rpc.make("CreateDeployment", {
    payload: { projectId: Schema.String },
    success: DeploymentSchema,
    error: Schema.Union(ProjectNotFound, QuotaExceeded), // typed errors cross the wire
  }),
  Rpc.make("TailLogs", {
    payload: { deploymentId: Schema.String },
    success: LogLineSchema,
    stream: true, // streaming RPC for live logs
  }),
) {}
```

This is exactly the `TodosRpcs` idea from the electron example: payloads, successes, and **typed
errors** validated on both sides against one schema. Add a method and the client fails to compile
until it handles it.

## 2. Server: handlers as a Layer

```ts
export const DeploymentHandlersLive = DeploymentRpcs.toLayer(
  Effect.gen(function* () {
    const create = yield* CreateDeployment; // your Level 2 use-case
    return {
      CreateDeployment: ({ projectId }) => create(ProjectId(projectId)),
      TailLogs: ({ deploymentId }) => logStream(DeploymentId(deploymentId)), // returns a Stream
    };
  }),
);
```

Handlers are just your application services behind the RPC contract — Level 2's ports pay off
again. Compose with a transport (HTTP, websocket, or Electron `MessagePort`) the same way the
example uses `layerIpcServer` / `layerIpcClient`.

## 3. Client depends only on the contract

```ts
const program = Effect.gen(function* () {
  const client = yield* RpcClient.make(DeploymentRpcs);
  const dep = yield* client.CreateDeployment({ projectId: "prj_1" }); // typed result + errors
  yield* client
    .TailLogs({ deploymentId: dep.id })
    .pipe(Stream.runForEach(printLine));
});
```

> _"The renderer never sees the transport: it depends only on the `TodosApi` tag."_ — the example's
> key idea. Your client code is transport-agnostic and trivially testable: provide a mock handler
> layer instead of a real client.

## 4. `ManagedRuntime` — a long-lived runtime you control

Servers, workers, and desktop main-processes need a runtime that holds layers for the whole
process lifetime and disposes cleanly. That's `ManagedRuntime` (we used it in Level 1 `main.ts`):

```ts
const runtime = ManagedRuntime.make(AppLive); // build once
const service = await runtime.runPromise(DeploymentService); // pull services out
runtime.runFork(longRunningWorker); // run roots on it
// on shutdown:
await runtime.dispose(); // runs all Scope finalizers
```

In the electron example, a `ManagedRuntime` in the main process holds the `RpcServer`; each
renderer reload creates a fresh `MessageChannelMain` bound via `RpcPortHandoff.bind`, interrupting
stale streams. The lesson generalizes: **one managed runtime per process, dispose on shutdown,
re-bind transports per connection.**

## 5. Reactive clients with `@effect-atom/atom` (optional)

For a UI, `@effect-atom/atom` (Kit Langton's library) bridges Effect to reactive state: an atom's
value is produced by an Effect against the runtime; tests override the atom runtime's layer with
mocks, production wires the real RPC client. Same swap-the-layer testability, now on the frontend.

## Exercises (specs — `exercises/08-rpc/`)

1. **Define & serve.** Build a 2-method `DeploymentRpcs`; implement handlers over your in-memory
   use-cases; call them in-process via a direct (no-network) client layer. Assert typed success
   and a typed error both round-trip.
2. **Streaming RPC.** Implement `TailLogs` as a streaming RPC backed by a `PubSub`; assert the
   client receives all lines and completes.
3. **Mock the client.** Write client code depending only on the RPC client tag; test it by
   providing a fake handler layer (no transport).
4. **ManagedRuntime lifecycle.** Build a `ManagedRuntime`, run a fiber that acquires a resource,
   `dispose()`, and assert the finalizer ran.

## Completion criteria

- [ ] One shared contract; adding a method breaks the client until handled (you've seen it).
- [ ] A streaming RPC delivers live logs and tears down on disconnect.
- [ ] Client code is transport-agnostic and tested with a mock layer.
- [ ] You can explain why one `ManagedRuntime` per process + per-connection transport binding.

---

## Addendum · Full-stack: TanStack Start + Effect + Effect Atom

> Distilled from: _TanStack Start with Effect-TS & Effect Atom_ (`xKQcedkMLPs`).

The RPC contract above doesn't stop at the network boundary — it can drive a typed **frontend**.

- **TanStack Start** (full-stack React) hosts both your server functions and UI. Your `@effect/rpc`
  handlers (or plain Effect services) run on the server; the client calls them through the shared
  contract — the same "renderer depends only on the contract" idea from the electron example,
  now on the web.
- **`@effect-atom/atom`** (Kit Langton's library) bridges Effect to reactive UI state. An atom's
  value is produced by an **Effect** run against a runtime:

```text
deploymentsAtom = Atom.make(Effect.gen(function* () {
  const client = yield* RpcClient            # or a service tag
  return yield* client.ListDeployments({})
}))
# the component reads the atom; loading/error/success are derived from the Effect's lifecycle
```

**Learnings:**

- The **same testability trick** works on the frontend: tests override the atom runtime's layer
  with mock services; production wires the real RPC client. UI logic becomes unit-testable without
  a backend — the module-02 lesson, end to end.
- Loading/error states are not hand-managed booleans; they fall out of the Effect's `E`/success.
  Your tagged errors flow all the way to the component, typed.
- One mental model from DB → service → RPC → atom → component: effects, layers, typed errors.
  That coherence across the stack is the reason to go all-in on Effect for a full-stack app.
