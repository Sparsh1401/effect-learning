# 10 · Deploying with Alchemy — TypeScript-native Infrastructure-as-Code

> **Prerequisites:** Level 1 (something to deploy); Levels 3–5 for the real platform.
> **Objective:** learn what Alchemy is, how it differs from Terraform/Pulumi, and how to deploy
> your Effect platform (e.g. an AWS Lambda or Cloudflare Worker) with it. Learnings + pseudocode.
> **Video:** _Building AWS Lambda with Alchemy_ (`MLX_tDu3MsM`). Docs: <https://alchemy.run>.

## 1. What Alchemy is (and an honest note)

[Alchemy](https://alchemy.run) is **infrastructure-as-code written in pure TypeScript** — you
declare cloud resources as ordinary TS values/functions instead of HCL or YAML, with full type
safety and editor autocomplete. It targets **Cloudflare, AWS, and more**, and leans on AI to
generate adapters for new APIs quickly.

> **Honest framing:** Alchemy is _not_ built on Effect — its resources are plain async functions,
> and it's deliberately dependency-light. It's complementary: you **use Alchemy to deploy your
> Effect application**. So this module is about operating the platform you built, not another
> Effect API. (If a video labeled it "Effect-based," that's imprecise — the synergy is "Effect for
> the app, Alchemy for the infra," both in one TypeScript codebase.)

## 2. The mental model: resources, scopes, state, finalization

Alchemy's core concepts (pseudocode):

```text
app = alchemy("vlieger")                      # a named application = a SCOPE that owns resources

# A resource is created by calling a resource function. It is idempotent: running again
# updates in place; removing it from code and re-running DESTROYS it (finalization).
db     = await Database("vlieger-db", { ... })
worker = await Worker("api", {
  entrypoint: "./dist/main.js",               # your Effect HTTP server / Lambda handler
  bindings: { DB: db },                       # typed dependency wiring between resources
})

await app.finalize()                          # destroys resources no longer declared (cleanup)
```

Map this onto what you already understand:

- **Scope = lifetime.** Alchemy's app scope owning resources is conceptually the same idea as
  Effect's `Scope` owning finalizers (module 02): declare → use → finalize/destroy. Different
  runtime, same "acquire/release" discipline.
- **State** is persisted (locally or in a backend) so Alchemy knows what exists and can diff/
  destroy — like a durable store of "current infrastructure."
- **Bindings** are typed dependency wiring between resources — the IaC analogue of `Layer.provide`.

## 3. Deploying an Effect app as AWS Lambda (the video's shape)

The `MLX_tDu3MsM` walkthrough deploys a Lambda. The pattern, in pseudocode:

```text
# 1. Build your Effect program into a Lambda handler.
#    The handler runs ONE invocation; build a runtime once (module 08) and reuse it.
const runtime = ManagedRuntime.make(AppLive)
export const handler = async (event) =>
  runtime.runPromise(handleRequest(event))    # Effect at the edge, exactly our rule

# 2. Declare the infra in alchemy.run.ts
const app = alchemy("vlieger")
const fn  = await Function("api", {           # an AWS Lambda resource
  handler: "dist/lambda.handler",
  runtime: "nodejs20.x",
  environment: { STAGE: app.stage },
})
const url = await FunctionUrl("api-url", { function: fn })
await app.finalize()
```

**Learnings:**

- The Effect side is unchanged from everything you learned: build the program, wire layers once,
  `runPromise` at the edge — here the "edge" is the Lambda handler. `ManagedRuntime` reused across
  warm invocations avoids rebuilding layers per request.
- The infra side is _just TypeScript_: loops, conditionals, functions, types. One language for app
  - infra means refactors and types flow across the boundary.
- Idempotency and finalize/destroy mirror the reliability discipline of the platform itself.

## 4. Cloudflare Workers (the other common target)

Same model: `Worker(...)` with `bindings` to D1/KV/R2/Durable Objects. An Effect app compiled to a
Worker uses the same `ManagedRuntime`-per-isolate pattern. Durable Objects, notably, are
_addressable stateful processes_ — the same actor/entity idea from module 09, at the edge.

## 5. Exercises (learnings — specs)

1. **Wrap as a handler.** Write the pseudocode for turning Vlieger's Level-1 `DeploymentService`
   into a Lambda handler that builds a `ManagedRuntime` once and reuses it across invocations.
2. **Declare the infra.** Sketch the `alchemy.run.ts` declaring the function + a URL + an env var;
   identify which line, if removed, would _destroy_ the function on `finalize`.
3. **Bindings = layers.** Map three Alchemy bindings (DB, queue, bucket) to the three Effect ports
   they'd satisfy; explain why "binding" and "`Layer.provide`" are the same idea in two runtimes.

## 6. Completion criteria

- [ ] You can explain Alchemy as TS-native IaC and how it relates to (not replaces) your Effect app.
- [ ] You can describe the scope → declare → finalize/destroy lifecycle and its `Scope` analogy.
- [ ] You can outline deploying an Effect program as a Lambda/Worker with a reused `ManagedRuntime`.

See the deployment **case study** in [`CASE-STUDIES.md`](./CASE-STUDIES.md).
