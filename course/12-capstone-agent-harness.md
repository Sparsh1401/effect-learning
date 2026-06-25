# 12 · Capstone (Learning Guide) — How to Build a Flue-style Agent Harness with Effect

> **This module is instructions + pseudocode, not a finished implementation.** The goal is to
> _learn how you would build it_ so you can build it yourself. Code blocks below are illustrative
> pseudocode — they teach the shape, not a copy-paste app.
>
> **Prerequisites:** modules 00–08. **Objective:** be able to design and build an agent harness
> like [Flue](https://github.com/withastro/flue) from Effect primitives. **Time:** study 3–4h,
> then build it yourself across the exercises.

## 1. What a "harness framework" actually is

Flue (by the Astro team) calls itself _"the agent harness framework — not another SDK."_ Its
own framing: early agents were raw LLM calls; real agents (Claude Code, Codex) are given a _task_
(not fixed steps) and trusted to finish it using the **context, tools, and sandbox** you provide.
Flue's features: **Agents, Workflows, Sandboxes, Durable Execution, Subagents, Tools, Skills, MCP,
Observability, Channels.**

**The key learning:** a harness is just a runtime that gives a model context + tools + a safe place
to act + durability + observability. Effect is _already_ such a runtime. So building a harness is
mostly **assembling Effect primitives you've learned** — not inventing a framework.

### The mapping table (this is the lesson — internalize it)

| Flue capability       | What it really is                                | Effect primitive (module)                                        |
| --------------------- | ------------------------------------------------ | ---------------------------------------------------------------- |
| **Agent** loop        | task → think → act → repeat until done           | `Effect.gen` loop + `Ref` state (01)                             |
| **Tools**             | named, validated side-effects the model can call | tagged effects behind a `ToolRegistry` tag (02)                  |
| **Model** (the LLM)   | a decision function                              | a `Model` **port** (`Context.Tag`); real prod, fake test (02)    |
| **Skills**            | packaged reusable expertise/prompts              | data + a `Layer` that registers tools/instructions (02)          |
| **Sandboxes**         | secure, disposable environment                   | `Scope` + `acquireRelease` (02)                                  |
| **Durable Execution** | survive crashes mid-task                         | durable queue + worker + idempotency (05), or `@effect/workflow` |
| **Subagents**         | delegate to specialists                          | `Effect.fork` / bounded `Effect.all` (06)                        |
| **Workflows**         | code-guided structured automation                | `Effect.gen` pipelines; `@effect/workflow` for durable           |
| **Observability**     | traces/metrics/logs                              | `Effect.withSpan` / `Effect.fn` + `@effect/opentelemetry` (07)   |
| **Channels**          | verified Slack/GitHub events                     | `Stream` / `PubSub` ingestion (06)                               |
| **MCP**               | external tools over a protocol                   | `@effect/ai` MCP or an `@effect/rpc` client as a tool (08)       |

You are not learning a framework. You are learning that you can **assemble** one.

## 2. Design the contracts first (think in ports)

Before any loop, decide the boundaries. Pseudocode:

```text
# The model is a PORT — never depend on OpenAI/Anthropic directly.
Model        = port { decide(messages) -> Effect<Decision, ModelError> }
Decision     = Final{text} | ToolCall{name, input}

# Tools are named effects, discoverable via a registry PORT.
Tool         = { name, description, inputSchema, handler(input) -> Effect<string, ToolError> }
ToolRegistry = port { get(name) -> Effect<Tool, ToolNotFound>; list -> Effect<Tool[]> }

# Conversation state is a value you thread through the loop.
Message      = User{content} | Assistant{content} | ToolResult{name, content}
```

**Learning:** putting `Model` and `ToolRegistry` in the `R` channel means an agent _cannot run_
without a wired model and tools — and tests can swap a fake model with no network. That single
decision is what makes agent logic unit-testable.

## 3. The core loop (pseudocode — build this yourself)

```text
runAgent(task, maxSteps = 10):                       # Effect<Result, E, Model | ToolRegistry>
  model    <- Model
  registry <- ToolRegistry
  messages <- Ref([ User(task) ])

  for step in 1..maxSteps:
    decision <- model.decide(get(messages))          # withSpan("agent.model.decide")
    case decision:
      Final(text):
        append(messages, Assistant(text))
        return { text, steps: step }
      ToolCall(name, input):
        tool   <- registry.get(name)                 # fails ToolNotFound if hallucinated
        # validate input with the tool's Schema BEFORE running it (model WILL send junk)
        args   <- decodeOrFail(tool.inputSchema, input)
        output <- tool.handler(args)                  # withSpan("agent.tool." + name)
        append(messages, ToolResult(name, output))
  fail StepLimitReached(maxSteps)                     # safety: never loop/burn budget forever
```

**Learnings to take from this loop:**

- The whole agent's failure surface is a typed union: `ModelError | ToolNotFound | ToolError |
StepLimitReached`. Reading the signature tells you every way it can end.
- `StepLimitReached` is the typed version of "don't let an agent run forever." Make the limit a
  first-class failure, not a silent `break`.
- Validate tool input against a `Schema` _before_ calling the handler. A hallucinated argument
  should become a typed `ToolError`, never a defect that crashes the fiber.
- Wrap phases in `Effect.withSpan` as you write them — observability is then free (§7).

## 4. Tools and Skills (pseudocode)

```text
# A tool is just a named effect with a schema.
echoTool = Tool {
  name: "echo", description: "echoes input.text",
  inputSchema: Schema.Struct({ text: Schema.String }),
  handler: (args) => Effect.succeed(args.text)
}

# A registry is a Layer. A SKILL is a Layer that contributes tools + instructions,
# so skills compose with Layer.merge and are swappable in tests.
makeToolRegistry(tools) = Layer.succeed(ToolRegistry, { get: ..., list: ... })
githubSkill = Layer that provides [openIssue, comment, ...] + a system prompt fragment
```

**Learning:** "skill" and "toolset" are not new concepts — they're `Layer`s. Composition and
testability come for free from the layer system you already learned in module 02.

## 5. Sandboxes are `Scope` (the safety you can't forget)

```text
withSandbox(work) =
  acquireRelease(
    acquire: open container/temp-dir/VM,            # returns a handle
    release: tear it down                            # runs on success, failure, AND interruption
  ) then run `work` inside that scope
```

**Learning:** a sandbox MUST be cleaned up even if the agent crashes, times out, or is cancelled
mid-tool-call. That is exactly the `Scope` guarantee (module 02). If you build sandboxing on
`Scope`, "always clean up" is the default, not something you can forget.

## 6. Durability, subagents, channels (how to extend — learnings, not code)

- **Durable sessions:** persist the message history after each step, keyed idempotently by
  `(sessionId, step)`. On restart, reload and resume. For first-class durability, study
  `@effect/workflow` (durable, replayable workflows) — same mental model, persisted. This reuses
  Level 3 (module 05): the durable queue, the crash-safe worker, idempotency.
- **Subagents:** delegation = `Effect.fork` or bounded `Effect.all(subtasks, { concurrency: n })`.
  A subagent is `runAgent` with a _different_ registry/instructions layer. Structured concurrency
  means interrupting the parent interrupts the children — no orphaned agents (module 06).
- **Channels:** turn Slack/GitHub webhooks into a `Stream`; each verified event starts a run.
  `Stream.fromPubSub` is your event bus; backpressure protects you from event floods (module 06).
- **MCP / external tools:** an MCP tool is a `Tool` whose handler calls an `@effect/rpc`/MCP client
  (module 08). The registry doesn't care where a tool points.

## 7. Observability and the real model (the production upgrade)

- Because the loop wraps phases in `Effect.withSpan`, adding `@effect/opentelemetry` (module 07)
  turns each run into a trace: `agent.run → agent.model.decide → agent.tool.echo`.
- Replace the fake `Model` with `@effect/ai` (module 11), which already speaks tool-calling,
  structured output (via `Schema`), and streaming. **Your loop doesn't change** — you only provide
  a different `Model` layer. That is the payoff of designing `Model` as a port.

## 8. Build order (do these as exercises — `exercises/12-agent-harness/`)

Build it yourself, smallest working piece first:

1. **Contracts.** Define `Model`, `Decision`, `Tool`, `ToolRegistry`, `Message` (types only).
2. **Fake model + loop.** Implement `runAgent` and a deterministic fake `Model` (tool-call once,
   then finalize). Unit-test: it finishes in 2 steps, no network.
3. **Tool input validation.** Add a `Schema` to a tool; malformed input → typed `ToolError`.
4. **Safety.** Prove `StepLimitReached` fires when the model never finalizes.
5. **Sandbox.** Wrap a run in `withSandbox`; prove the finalizer runs on interruption (log
   `open`/`close`, like `02/05-scope-resource`).
6. **Subagent.** A `delegate` tool that runs a nested `runAgent` with a restricted registry; assert
   independent step budgets.
7. **Durable session (stretch).** Persist history per step to the L2 repo; kill mid-run, resume,
   assert no repeated tool calls (idempotency).

## 9. Completion criteria (what "I learned to build Flue" means)

- [ ] You can explain every Flue feature as an Effect primitive from the §1 table — unaided.
- [ ] You can design the `Model`/`ToolRegistry` ports and justify why they go in `R`.
- [ ] You can write the loop's typed failure union and say what each member means.
- [ ] You can explain how durability, subagents, channels, and tracing attach without rewriting
      the loop.
- [ ] You understand why "build on `Scope`" makes sandbox cleanup impossible to forget.
