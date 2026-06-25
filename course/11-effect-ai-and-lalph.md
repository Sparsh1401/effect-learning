# 11 · Effect × AI — `@effect/ai`, Autonomous Workflows & the Lalph Orchestrator

> **Prerequisites:** modules 02, 06, 12 (the harness learnings).
> **Objective:** learn how Effect models LLM calls provider-agnostically, how to build safe
> autonomous AI workflows, and the orchestration patterns behind tools like Lalph. Learnings +
> pseudocode.
> **Videos:** _Next Era of TypeScript: Effect × AI_ (`d4xza1hEs2k`),
> _Lalph AI Orchestrator: Secure & Autonomous AI Workflows_ (`waFD0ld7QkY` + its playlist).

## 1. `@effect/ai` — the LLM as an Effect

`@effect/ai` makes a model call a normal effect: typed errors, retries, timeouts, tracing,
streaming, and **provider independence**. You write against `AiLanguageModel` (the contract);
`@effect/ai-openai`, `@effect/ai-anthropic`, etc. provide it as Layers. Pseudocode:

```text
program = Effect.gen(function* () {
  const reply = yield* AiLanguageModel.generateText({ prompt })   # Effect<Response, AiError>
  return reply.text
})
# pick a provider by providing a Layer — swap OpenAI <-> Anthropic without touching `program`
program.pipe(Effect.provide(OpenAiLanguageModel.layer({ model: "gpt-..." })))
```

**Learning:** this is the same port/adapter lesson (module 02) applied to LLMs. Because the model
is behind a contract, you get the things Promise-based SDKs lack for free: **retry transient
provider errors, time out a slow generation, trace token usage, and unit-test with a fake model
layer** (exactly the `Model` port from module 12).

### Tool calling & structured output via `Schema`

`@effect/ai` integrates `Schema` for both structured outputs and tool definitions:

```text
toolkit = AiToolkit.make(
  Tool("getDeployment", { input: Schema.Struct({ id: Schema.String }), success: DeploymentSchema })
)
# the model can call these tools; @effect/ai validates args against the Schema and routes to your
# handler effect — your handler is just an Effect (typed errors, deps in R, all the usual).
```

This is the production implementation of your module-12 harness: `@effect/ai` _is_ a `Model`
adapter plus a tool-calling protocol, built the Effect way.

## 2. Safe autonomous workflows (the hard part)

Autonomy is easy to demo and dangerous in production. The discipline (this is the real lesson):

- **Bounded loops.** Cap steps/tokens/cost — a typed `StepLimitReached` (module 12), never an
  unbounded `while`.
- **Sandboxing.** Every tool that touches the world runs in a `Scope`-managed sandbox so cleanup is
  guaranteed on crash/timeout/interrupt (module 02 / 12).
- **Least privilege + approvals.** Dangerous tools (deploy, delete, spend) require an explicit
  approval gate — model the approval as a step that _fails_ `ApprovalRequired` until granted, so
  the type system forces you to handle it.
- **Durability.** Long autonomous runs must survive restarts: persist each step idempotently
  (module 05) or use `@effect/workflow` for replayable execution.
- **Observability.** Every model call and tool call is a span (module 07); you can replay exactly
  what the agent did and why. Non-negotiable for autonomous systems.

## 3. Lalph — an orchestrator case study (the real source)

Lalph is a real, open-source **LLM agent orchestrator** by Tim Smart & Maxwell Brown (`imax153`):
[`github.com/tim-smart/lalph`](https://github.com/tim-smart/lalph), built with `@effect/cli`. The
`waFD0ld7QkY` link is **part 3 of a build-along playlist** (_"Lalph AI Agent Orchestrator"_). Its
one-line pitch: _"an LLM agent orchestrator driven by your chosen source of issues."_ You point it at
GitHub Issues or Linear; it pulls work, spins up CLI coding agents in git worktrees, and opens PRs.

> **Version note.** Lalph (and `effect-mcp` in module 13) are written against the **Effect v4 beta**,
> where the AI tooling lives under `effect/unstable/ai` (`Tool`, `Toolkit`, `McpServer`) and reactive
> state under `effect/unstable/reactivity` (`Atom`). This course is pinned to **Effect v3.21**, where
> the same tooling is the separate `@effect/ai` package. The _concepts_ are identical; only the import
> paths and a few names differ. Where it matters below, both are noted.

### 3.1 The architecture, mapped to what you already built

Lalph is the module-12 harness disciplines (§2) made concrete. Every box is a course concept:

| Lalph module (`src/…`)   | What it does                                                      | Course concept it _is_                                         |
| ------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------- |
| `IssueSource.ts`         | Port: list/find/create/update/cancel issues; reactive change feed | Ports/adapters (02), `Context.Service`, `SubscriptionRef` (06) |
| `Github.ts`, `Linear.ts` | Adapters implementing `IssueSource`                               | Swappable `Layer`s (02)                                        |
| `TaskTools.ts`           | The toolkit the agent is allowed to call                          | `@effect/ai` `Toolkit`/`Tool` (this module)                    |
| `Workers.ts`             | Per-iteration worker state + live log streaming                   | `Fiber`, `FiberMap`, `Atom`, `forkScoped` (06)                 |
| `Worktree.ts`            | A git worktree per concurrent iteration                           | `Scope`-managed resource (02/05)                               |
| `GitFlow.ts`             | Branch → commit → PR → auto-merge, honoring `blockedBy`           | Workflow + dependency ordering                                 |
| `Projects.ts`            | Per-repo: enabled, concurrency, target branch, review             | Config as data                                                 |
| `Presets.ts`             | Which CLI agent + model + args; label-based routing               | Strategy selection                                             |
| `Prd.ts`, `PromptGen.ts` | Plan mode: high-level plan → spec → PRD tasks                     | Bounded planning step (§2)                                     |
| `Tracing.ts`             | OpenTelemetry wiring                                              | Observability (07)                                             |

### 3.2 The issue source is a _reactive_ port (the lesson that's easy to miss)

The interesting part isn't that `IssueSource` is a port — you learned that in module 02. It's that it's
a **live** port. The base `IssueSource.make` wraps any concrete adapter and adds, in ~40 lines:

- a per-project `SubscriptionRef<IssuesChange>` cached with `ScopedCache` (one ref per project, released
  with the scope);
- a background poller — `SubscriptionRef.changes(ref).pipe(Stream.switchMap(...), Effect.forkScoped)` —
  that re-fetches from the upstream source every 30s, wraps the fetch in `Effect.sandbox` +
  `Effect.retry(Schedule.forever)` so a flaky GitHub/Linear call never kills the feed;
- a `Data.taggedEnum` (`IssuesChange.Internal` vs `.External`) so the UI can tell _our_ optimistic edits
  apart from changes that came back from the server;
- a `FiberHandle`-debounced refresh so a burst of local edits collapses into one upstream re-read.

Errors use `Schema.TaggedErrorClass("IssueSourceError", { cause: Schema.Defect() })` — a tagged error in
the `E` channel that still carries the original defect for diagnostics. This is the module-01 error-channel
discipline and the module-06 `Stream`/`Schedule`/`SubscriptionRef` concurrency toolkit, combined.

### 3.3 Tools are a `Toolkit`, and `chooseTask` is a `Deferred` (the elegant bit)

The agent never touches the issue tracker directly. It's handed a **toolkit** — `Toolkit.make(Tool.make(…))` —
where each tool declares Schema-validated `parameters`/`success` and its `dependencies` (e.g.
`[CurrentProjectId]`). Handlers are plain effects (`Effect.fn("TaskTools.listTasks")(…, Effect.orDie)`), so
they get tracing spans and structured logs for free. Two toolkits are merged with `Toolkit.merge`:
`TaskTools` (CRUD over tasks) + `TaskChooseTools` (`listEligibleTasks`, `chooseTask`).

The neat trick: how does the orchestrator learn _which_ task the agent decided to work on? The `chooseTask`
tool resolves a `Deferred`:

```text
// the tool handler (paraphrased from src/TaskTools.ts)
chooseTask: Effect.fn("TaskTools.chooseTask")(function* (options) {
  const deferred = yield* ChosenTaskDeferred          // a Context.Reference<Deferred<...>>
  yield* Deferred.succeed(deferred, options)          // unblocks the orchestrator
})
```

The orchestrator forks the agent, then `yield* Deferred.await(chosen)`. When the model calls `chooseTask`,
the deferred completes and the loop proceeds with the chosen `taskId`. That's **cross-fiber handoff via a
typed `Deferred`** — no shared mutable flag, no polling. (`listEligibleTasks` even `Random.shuffle`s the
todo list so the agent doesn't always grab the same issue.)

### 3.4 Concurrency & live output: `Atom` + `FiberMap`

`lalph` runs **all enabled projects in parallel**, each with its own concurrency cap. Each running
iteration is a "worker" whose state lives in an `Atom.Writable<WorkerState>` (v4's reactive primitive;
think `SubscriptionRef` with a UI-friendly registry). `Workers.ts` keeps a `FiberMap<number>` of
per-worker logging fibers, subscribes to each worker's state stream, and on `Effect.onExit` transitions
the worker to `Exited`, unmounts its atoms, and removes it from the active map — so a finished or crashed
worker leaves no leaked fiber or subscription. Output is capped (`constWorkerMaxOutputChunks = 1000`) to
bound memory. This is module 06 (`Fiber`/`FiberMap`/`forkScoped`) with a reactive read-model on top.

**Learning:** "orchestrator" sounds like a new category, but Lalph _is_ the course: a swappable port for
work (02), a reactive feed and bounded-concurrency workers (06), a Schema-typed toolkit handed to a model
(this module), scoped worktrees (05), and tracing (07). Build the module-12 harness, add a real issue-source
port, a toolkit, worktrees, and per-worker `Atom` state — and you've built a Lalph.

## 4. Compare: Effect × AI vs raw SDKs (`d4xza1hEs2k`)

A raw `await openai.chat(...)` gives you a string and a prayer. Effect × AI gives you: typed
errors you must handle, retries/timeouts on flaky providers, cost/latency in your traces, tool
calls validated by `Schema`, streaming as a `Stream`, cancellation that actually stops the
request, and provider swap via a Layer. For anything beyond a toy, that difference is the whole
ballgame — which is the video's thesis: Effect is the substrate for serious TypeScript AI systems.

## 5. Exercises (learnings — specs)

1. **Model port from `@effect/ai`.** Sketch how the module-12 `Model.decide` is implemented by
   `@effect/ai` tool-calling; identify what stays the same in your loop (everything).
2. **Approval gate.** Design a `deploy` tool that fails `ApprovalRequired` until an approval token
   is present; show how the type forces callers to handle it.
3. **Budgeted run.** Add token/step budgets to the loop; assert a runaway plan fails
   `BudgetExceeded` instead of spending forever.
4. **Deferred handoff.** Reproduce Lalph's `chooseTask`: give the model a `chooseTask` tool whose
   handler does `Deferred.succeed(chosen, taskId)`; have the orchestrator `Deferred.await(chosen)` after
   forking the agent. Prove the loop only proceeds once the tool is called, with no polling.
5. **Reactive port.** Wrap a fake `issues()` adapter in a `SubscriptionRef` + a `Stream.switchMap`
   poller (`Effect.sandbox` + `Effect.retry(Schedule.forever)`, `Effect.forkScoped`). Assert that an
   upstream change is observed by a subscriber and that a failing fetch does not kill the feed.
6. **(Reading)** Open `github.com/tim-smart/lalph` and map each `src/*.ts` to a course module using the
   §3.1 table; note every place v4's `effect/unstable/ai` corresponds to v3's `@effect/ai`.

## 6. Completion criteria

- [ ] You can explain `@effect/ai` as a provider-agnostic `Model` port with tool-calling via `Schema`.
- [ ] You can list the five safety disciplines for autonomous workflows and their Effect primitive.
- [ ] You can describe a Lalph-style orchestrator entirely in terms of course modules.
