# 13 · Building an Effect-Native MCP Server

> **Prerequisites:** modules 02 (services & layers), 08 (RPC + `ManagedRuntime`), 11 (`@effect/ai` tools).
> **Objective:** expose tools, resources, and prompts to an external LLM client (Cursor, Claude Code,
> Zed) as a Model Context Protocol (MCP) server — built entirely as Effect `Layer`s.
> **Video:** _Building an Effect-native MCP Server_ (`fWzR0GY7vGE`) — Maxwell Brown & Tim Smart.
> **Real source:** [`github.com/tim-smart/effect-mcp`](https://github.com/tim-smart/effect-mcp)
> (the `effect-mcp` server that gives editors access to Effect docs).

> **Version note.** `effect-mcp` targets the **Effect v4 beta**, where MCP/AI tooling lives under
> `effect/unstable/ai` (`McpServer`, `Tool`, `Toolkit`). This course is pinned to **Effect v3.21**, where
> the equivalent is the `@effect/ai` package. Imports/names differ slightly; the design is identical.

---

## 1. MCP is the _inverse_ of module 11

Module 11 taught you to call an LLM **from** your app and hand it tools (`AiToolkit`/`Tool`). An MCP
server is the mirror image: **your app is the tool provider**, and an _external_ LLM client connects to
you over a protocol and calls your tools / reads your resources.

```
Module 11 (client side):   your Effect app  ──calls──▶  LLM        (you give the model tools)
Module 13 (server side):   LLM client (Cursor) ──calls──▶ your Effect app   (you ARE the tools)
```

The beautiful part: it's the **same `Tool` / `Toolkit` abstraction** in both directions. A `Tool.make`
with a Schema-typed `parameters` and `success` is a tool whether your app calls a model with it, or a
model calls your server with it. You already know the hard part.

MCP defines **three primitives** a server can expose:

| Primitive     | What it is                                                        | Effect API                                                |
| ------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| **Tools**     | Callable functions the model can invoke (with typed args/results) | `McpServer.toolkit(Toolkit.make(Tool.make(...)))`         |
| **Resources** | Readable content addressed by a URI (docs, files, configs)        | `McpServer.resource({ uri, name, description, content })` |
| **Prompts**   | Reusable, parameterized prompt templates                          | `McpServer.prompt({ ... })`                               |

---

## 2. A server is just a `Layer` (and `Layer.launch` runs it)

This is the whole entrypoint of `effect-mcp` — the same `ManagedRuntime`/entrypoint discipline from
module 08, expressed as layers:

```ts
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Layer, Logger } from "effect";
import { McpServer } from "effect/unstable/ai"; // v3: "@effect/ai"
import { ReferenceDocsTools } from "./ReferenceDocs.js";
import { Readmes } from "./Readmes.js";

McpServer.layerStdio({
  name: "effect-mcp",
  version: "0.1.0",
}).pipe(
  Layer.provide([ReferenceDocsTools, Readmes, NodeServices.layer]),
  Layer.provide(Layer.succeed(Logger.LogToStderr)(true)), // ⚠️ see §6
  Layer.launch, // build the layer graph and run forever
  NodeRuntime.runMain, // wire SIGINT/SIGTERM → interrupt → scope finalizers
);
```

Read it as a sentence: _"a stdio MCP server named effect-mcp, **provided** a tools layer, a resources
layer, and Node services; launched and run as a main program."_ `Layer.launch` is the operability win —
when the process is interrupted, the layer's `Scope` finalizers run in reverse (your HTTP clients,
caches, background fibers all release). That's module 07's graceful shutdown, for free.

---

## 3. Resources: lazy `Effect`s behind a URI

A resource's `content` is an **Effect**, not a string — so it's fetched lazily when the client reads it,
and it inherits retries/timeouts/tracing. `effect-mcp` exposes Effect READMEs this way:

```ts
import { Array, Effect, Layer, Schedule } from "effect";
import { McpServer } from "effect/unstable/ai";
import { HttpClient } from "effect/unstable/http";
import { NodeHttpClient } from "@effect/platform-node";

export const Readmes = Layer.mergeAll(
  ...Array.map(readmes, (readme) =>
    McpServer.resource({
      uri: `effect://readme/${readme.package}`,
      name: readme.name,
      description: readme.description,
      content: HttpClient.get(readme.url).pipe(
        Effect.flatMap((r) => r.text),
        Effect.retry({ schedule: Schedule.spaced(500), times: 3 }), // flaky network? retry
      ),
    }),
  ),
).pipe(Layer.provide(NodeHttpClient.layerUndici));
```

**Learning:** each resource is its own tiny `Layer`, merged with `Layer.mergeAll`. The `content` effect
is only run when a client actually reads `effect://readme/@effect/platform`. A 404 or timeout is a typed
failure the protocol surfaces — not a crash.

---

## 4. Tools: a `Toolkit`, registered with `McpServer.toolkit`

Tools are declared exactly like module 11 — `Toolkit.make(Tool.make(...))` with Schema `parameters` and
`success` — plus MCP **annotations** (`Tool.Readonly`, `Tool.Destructive`) that tell the client whether a
tool is safe to auto-run:

```ts
import { Schema } from "effect";
import { Tool, Toolkit, McpServer } from "effect/unstable/ai";

const toolkit = Toolkit.make(
  Tool.make("effect_docs_search", {
    description:
      "Searches the Effect documentation. Use get_effect_doc to read a result.",
    parameters: Schema.Struct({ query: Schema.String }),
    success: Schema.Struct({ results: Schema.Array(SearchResult) }),
  })
    .annotate(Tool.Readonly, true) // hint: this tool does not mutate
    .annotate(Tool.Destructive, false),

  Tool.make("get_effect_doc", {
    description:
      "Get the documentation for a documentId. Paginated via `page`.",
    parameters: Schema.Struct({
      documentId,
      page: Schema.optional(Schema.Number),
    }),
    success: Schema.Struct({
      content: Schema.String,
      page: Schema.Number,
      totalPages: Schema.Number,
    }),
  }).annotate(Tool.Readonly, true),
);
```

Handlers come from `toolkit.toLayer(...)`, then the toolkit is attached to the server with
`McpServer.toolkit`:

```ts
const ToolkitLayer = toolkit.toLayer(
  Effect.gen(function* () {
    const search = /* build a Minisearch index over the docs */
    return toolkit.of({
      effect_docs_search: Effect.fnUntraced(function* ({ query }) {
        const results = yield* Effect.orDie(search(query))
        return { results: results.map((r) => ({ documentId: r.id, title: r.title, description: r.description })) }
      }),
      get_effect_doc: Effect.fnUntraced(function* ({ documentId, page = 1 }) { /* paginate */ }),
    })
  }),
).pipe(Layer.provide([NodeHttpClient.layerUndici, NodePath.layerPosix, Markdown.layer]))

export const ReferenceDocsTools = McpServer.toolkit(toolkit).pipe(Layer.provide(ToolkitLayer))
```

`ReferenceDocsTools` is now a `Layer` you `Layer.provide` to `McpServer.layerStdio` in §2. The handler is
a normal effect: typed errors, `R` dependencies (HttpClient, Path, Markdown), tracing — all the usual
machinery. The model calling your tool is just another caller.

---

## 5. Production touches you get for free

`effect-mcp` is small but production-shaped, and every technique is a course concept:

- **Caching with TTL keyed on outcome** — doc contents are cached with `Cache.makeWith`, where the TTL
  _depends on the Exit_: success caches for 12h, failure for 1min (so a transient error doesn't poison the
  cache). This is the module-01 caching addendum, applied.
  ```ts
  const cache =
    yield *
    Cache.makeWith({
      lookup: (id: number) =>
        docs[id].content.pipe(Effect.map((c) => c.split("\n"))),
      capacity: 512,
      timeToLive: (exit) =>
        Exit.isSuccess(exit) ? Duration.hours(12) : Duration.minutes(1),
    });
  ```
- **Bounded-concurrency background loading** — the whole doc corpus is fetched with
  `Effect.forEach(urls, load, { concurrency: 10, discard: true })` inside `Effect.forkScoped`, so the
  server is responsive immediately and the index fills in the background (module 06).
- **Resilient HTTP** — `HttpClient.filterStatusOk` + `HttpClient.retry({ times, schedule })` turns a flaky
  upstream into a typed, retried call.
- **Per-document failure isolation** — a single bad doc is `Effect.tapCause(logWarning)` + `Effect.ignore`,
  so one broken file never sinks the whole index.

---

## 6. The stdio gotcha (the #1 way to break an MCP server)

A **stdio** transport speaks JSON-RPC over **stdout**. If anything else writes to stdout — a stray
`console.log`, a library banner, or Effect's default logger — you corrupt the protocol stream and the
client disconnects. That's why §2 does:

```ts
Layer.provide(Layer.succeed(Logger.LogToStderr)(true));
```

**All logs must go to stderr.** This is the single most common mistake, and Effect makes the fix a
one-line layer instead of a debugging nightmare. (An HTTP transport doesn't share this hazard, because
the protocol rides the HTTP body, not stdout.)

---

## 7. Transports are swappable `Layer`s (ports/adapters again)

The server _logic_ (your tools/resources) is independent of how clients connect. `McpServer.layerStdio`
gives you the stdio transport for local editors; the AI package also offers an HTTP transport for remote
servers. Same toolkit, different transport layer — module 02's lesson, one more time. Choose stdio for a
`npx`-installable editor plugin; choose HTTP when the server is a shared, networked service.

How clients install a stdio server (from `effect-mcp`'s README):

```jsonc
// Cursor mcp.json
"effect-docs": { "command": "npx", "args": ["-y", "effect-mcp@latest"] }
```

```bash
# Claude Code
claude mcp add-json effect-docs '{ "command": "npx", "args": ["-y","effect-mcp@latest"] }' -s user
```

Debug locally with the MCP inspector: `pnpx @modelcontextprotocol/inspector tsx src/main.ts`.

---

## 8. How this maps to the rest of the course

| MCP server concern                                      | You already learned it in                         |
| ------------------------------------------------------- | ------------------------------------------------- |
| Server = a `Layer`, run with `Layer.launch` + `runMain` | 08 (entrypoint / `ManagedRuntime`), 02 (Layer)    |
| Tools with Schema args/results                          | 11 (`Tool`/`Toolkit`)                             |
| Resources as lazy effects with retry/timeout            | 01 (combinators), 06 (`Schedule`)                 |
| Caching with outcome-based TTL                          | 01 (caching addendum)                             |
| Background loading, bounded concurrency                 | 06 (`Fiber`, `forkScoped`, `forEach` concurrency) |
| Graceful shutdown on interrupt                          | 07 (operability), 02 (`Scope`)                    |
| Swappable stdio/HTTP transport                          | 02 (ports/adapters)                               |
| Logs to stderr, never the protocol channel              | 07 (structured logging)                           |

---

## 9. Exercises (specs — `exercises/13-mcp-server/`)

1. **Hello tool.** Build a stdio MCP server exposing one `Tool.make("add", { parameters: {a,b}, success })`.
   Verify it with `@modelcontextprotocol/inspector`; assert the result Schema is enforced (a bad return is a defect).
2. **Resource.** Expose a `file://`-style resource whose `content` reads a local file as an Effect; prove a
   missing file surfaces as a typed protocol error, not a crash.
3. **stderr discipline.** Add a `console.log` to a working stdio server and watch the client break; fix it
   with `Logger.LogToStderr`. Write down _why_ it broke.
4. **Cached tool.** Wrap an expensive tool result in `Cache.makeWith` with success/failure TTLs; assert a
   second call within the window does not re-run the work, and a failure expires fast.
5. **Transport swap.** Move the same toolkit from `layerStdio` to the HTTP transport without changing a
   single tool handler — proving transport is a Layer concern.

---

## 10. Common mistakes

- **Writing to stdout under stdio transport.** Corrupts JSON-RPC. Route all logs to stderr.
- **Eager, unbounded resource loading at startup.** Load in the background with `forkScoped` + bounded
  `concurrency` so the server answers immediately.
- **Throwing in a tool handler.** A thrown `Error` is a defect; model expected failures as typed errors so
  the protocol can report them.
- **Caching failures forever.** Key your TTL on the `Exit` so transient errors expire quickly.
- **Coupling tools to a transport.** Keep tools/resources transport-agnostic; pick the transport at the edge.

---

## 11. Completion criteria

- [ ] You can explain MCP as the inverse of module 11, and name its three primitives.
- [ ] You can stand up a stdio MCP server as `McpServer.layerStdio(...).pipe(Layer.provide([...]), Layer.launch, runMain)`.
- [ ] Your tools are `Toolkit.make(Tool.make(...))` with Schema args/results and Readonly/Destructive hints.
- [ ] Resources are lazy effects with retry; logs go to stderr; shutdown releases every resource via Scope.
- [ ] You can swap stdio ↔ HTTP transport without touching tool handlers.
