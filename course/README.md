# Effect TypeScript: From Zero to a Vercel-Grade Deployment Platform

A ground-up, beginner-friendly course that takes you from the Effect mental model
to a **production-grade deployment platform** (a mini-Vercel) built entirely in Effect.

You don't learn Effect by reading API lists. You learn it by watching normal TypeScript
solutions work at first, then break under real failure, concurrency, dependency injection,
resource cleanup, and observability pressure. Effect is introduced only when it solves a
specific pain that default TypeScript cannot make safe by itself.

---

## How this course is structured (the pedagogy)

The learning design is borrowed from the most respected courses in _any_ field — fast.ai (play the whole
game first), Harvard CS50 (scaffolded problem sets + a "hacker" track), Josh Comeau (build the mental model
explicitly), Kent C. Dodds' Epic React (do more than you watch; extra-credit on every rep), The Odin
Project (projects interleaved with lessons), Rustlings (compiler-driven "fix the error" reps), plus
instructional-design theory (Bloom's taxonomy, mastery learning, spaced repetition, deliberate practice).
The full blueprint is [`COURSE-DESIGN.md`](./COURSE-DESIGN.md). The shape:

| Phase                           | Modules              | What you do                                                                                    |
| ------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| **0 · Play the whole game**     | `00.5` _(planned)_   | Clone-run a working mini-Vlieger in one sitting — motivation + a map, no mastery required yet. |
| **1 · The parts you just used** | `00`–`02`            | Mental model, foundations, services & layers — the pieces behind the whole game.               |
| **2 · Build it for real, 5×**   | `03`–`07`            | The spiral: build Vlieger five times, each more production-real.                               |
| **3 · Frontiers**               | `08`–`13`            | RPC/runtime, cluster, IaC, AI + Lalph, capstone harness, MCP server.                           |
| **4 · Mastery**                 | capstone _(planned)_ | A from-scratch build scored against the rubric in `COURSE-DESIGN.md` §6.                       |

**Marker legend** (used across modules): 🎯 objective · 🧠 mental model · 🛠️ do (baseline) · 💯 stretch
("hacker" edition) · 🔬 debug a broken effect · 💡 tip · ⚠️ trap · 🔁 recall (spaced repetition) · 🏁 mastery
gate. Two tracks per exercise (baseline + 💯), the compiler is your first reviewer, and you don't advance
past a 🏁 gate until its self-test and exercises are green.

## The lesson contract

Every new lesson follows the expanded [Interactive Lesson Template](./_triptych-template.md):

| Step | What the learner sees | Why it exists |
| --- | --- | --- |
| 1 | Real problem | Effect starts from a real production need, not an API name. |
| 2 | Default TypeScript solution | The baseline is respected: `async`/`Promise`/`try-catch`/manual DI first. |
| 3 | Predict before running | The learner commits to a mental model before seeing the answer. |
| 4 | Run and inspect output | Behavior is proven with runnable code and explained line by line. |
| 5 | What breaks | The exact bug, leak, lie, trigger, and production cost are named. |
| 6 | Why Effect over TS | The lesson states the specific guarantee default TypeScript lacks. |
| 7 | One small Effect concept | One abstraction at a time, in plain language. |
| 8 | Runnable Effect version | Smallest working fix, with output and under-the-hood explanation. |
| 9 | Modify it | One tiny change to predict, complete, or debug. |
| 10 | Common mistakes | The traps beginners actually hit. |
| 11 | Trade-offs | Effect's cost is named honestly. |
| 12 | When not to use it | Plain TypeScript wins when the guarantee is unnecessary. |
| 13 | Tiny exercise | A 5-15 minute practical rep before moving on. |

The key question every lesson must answer is:

> **Why choose Effect instead of the default TypeScript solution for this exact problem?**

If a lesson cannot answer that, the lesson should stay in plain TypeScript.

---

## Where you already are (your starting line)

From your `src/` files you already started building the mental model:

- **Effect is a lazy description, not a running computation.** Your `type Effect<A> = () => A`
  thunk exercise _is_ the real mental model. `Effect.Effect<A, E, R>` is that same thunk,
  plus a typed error channel `E` and a typed requirements channel `R`.
- **`Effect.gen` + `yield*`** as the imperative-looking way to sequence effects.
- **Tagged errors** via `Data.TaggedError`.
- **Running** at the edge with `Effect.runPromise`.

So we do not skip the baby steps. We name what you built, show the default TypeScript
equivalent, explain where it breaks, then turn the idea into production-grade Effect code.

---

## The thing we are building

**"Vlieger"** — a deployment platform. Users create projects, trigger deployments,
we run a build, stream logs, store an artifact, and flip the deployment to `READY` or `FAILED`.
Sounds small. It is not — once you add concurrency, retries, idempotency, multi-tenancy,
crash-safe workers, backpressure, and end-to-end tracing, it becomes a real distributed system.

We build it **five times**, each time more real:

| Level | Title                      | What changes                                                                             | Effect muscle trained                               |
| ----- | -------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **1** | Minimal Working Version    | In-memory everything, fake build, `node:http`                                            | The Effect type, errors, `Ref`, basic services      |
| **2** | Clean Modular Architecture | Ports/adapters, `Context.Tag`, `Layer` DI, fake layers in tests                          | Services, Layers, testability                       |
| **3** | Durable Local Production   | SQLite/Postgres, durable queue & logs, background worker, idempotency                    | `Scope`, resources, `@effect/sql`, daemons          |
| **4** | Scalable Production        | Bounded concurrency, quotas, retries, DLQ, timeouts, cancellation, live logs             | `Fiber`, `Queue`, `Stream`, `Schedule`, `Semaphore` |
| **5** | Vercel-Grade Reliability   | OpenTelemetry, metrics, health checks, graceful shutdown, multi-tenant auth, signed URLs | `@effect/opentelemetry`, `Metric`, operability      |

---

## Course modules (concepts)

Read in order. Each foundations module is a prerequisite for the level that uses it.

| #    | File                                                                   | Purpose                                                                                          |
| ---- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 00   | [`00-mental-model.md`](./00-mental-model.md)                           | Promote your thunk model to real Effect. Why `E` and `R` exist.                                  |
| 01   | [`01-foundations.md`](./01-foundations.md)                             | The Effect type deeply: gen vs pipe, the error channel, tagged errors, combinators, `Ref`.       |
| 02   | [`02-services-and-layers.md`](./02-services-and-layers.md)             | DI done right: `Context.Tag`, `Effect.Service`, `Layer`, `Scope`.                                |
| 03   | [`03-level1-minimal-platform.md`](./03-level1-minimal-platform.md)     | **Build Level 1.** Domain modeling, typed errors, the deployment state machine.                  |
| 04   | [`04-level2-modular.md`](./04-level2-modular.md)                       | Refactor to ports/adapters + Layer DI. Unit test with fake layers.                               |
| 05   | [`05-level3-durable.md`](./05-level3-durable.md)                       | Durable persistence, durable queue, crash-safe background worker, idempotency.                   |
| 06   | [`06-level4-scalable.md`](./06-level4-scalable.md)                     | Concurrency, quotas, retries, dead-letter queue, cancellation, live log streaming.               |
| 06.5 | [`06.5-schedules.md`](./06.5-schedules.md)                             | Build `Schedule` from scratch, then `retry`/`repeat`, jitter, combinators. Earns ch. 06's usage. |
| 07   | [`07-level5-vercel-grade.md`](./07-level5-vercel-grade.md)             | Tracing, metrics, health, graceful shutdown, multi-tenant auth, signed artifacts.                |
| 08   | [`08-bonus-rpc-managed-runtime.md`](./08-bonus-rpc-managed-runtime.md) | Latest patterns: Effect RPC + `ManagedRuntime` (Lucas Barake's architecture).                    |
| 09   | [`09-distributed-cluster.md`](./09-distributed-cluster.md)             | Actors, `@effect/cluster` entities, GenServer state machines.                                    |
| 10   | [`10-alchemy-iac.md`](./10-alchemy-iac.md)                             | Deploy your Effect app with Alchemy (TS-native IaC); AWS Lambda.                                 |
| 11   | [`11-effect-ai-and-lalph.md`](./11-effect-ai-and-lalph.md)             | `@effect/ai`, safe autonomous AI workflows, Lalph orchestrator patterns.                         |
| 12   | [`12-capstone-agent-harness.md`](./12-capstone-agent-harness.md)       | **Capstone (learnings):** how to build a Flue-style agent harness with Effect.                   |
| 12.5 | [`12.5-evals.md`](./12.5-evals.md)                                     | Build an eval harness from a 10-line thunk → typed scorers, bounded concurrency, retry-per-case. |
| 13   | [`13-mcp-server.md`](./13-mcp-server.md)
| 14   | [`14-better-auth-capstone.md`](./14-better-auth-capstone.md) | **Capstone:** Effect + Better Auth file-by-file (kitlangton example). |                               | Build an Effect-native MCP server: expose tools/resources/prompts to LLM clients (`effect-mcp`). |

---

## Exercises (the real work)

Every concept has **small, runnable exercises**, each in its **own folder** under
[`exercises/`](../exercises). The folder layout is uniform so you always know where you are:

```
exercises/
  01-foundations/
    01-name-the-channels/
      OLD.md          # problem -> default TS -> thunk bridge -> Effect mapping
      README.md       # the prompt + staged hints + completion criteria
      exercise.ts     # starter with TODOs — you edit this
      solution.ts     # reference solution — don't peek until you've tried
      exercise.test.ts# vitest spec that must go green (where applicable)
    02-pure-vs-effect/
      ...
  02-services-and-layers/
    ...
  03-level1/
    ...
```

See [`exercises/README.md`](../exercises/README.md) for the full exercise index and the
recommended order. Run any exercise with:

```bash
npx tsx exercises/01-foundations/01-name-the-channels/exercise.ts
npx vitest run exercises/01-foundations         # run a module's tests
```

---

## The hint protocol

I will **not** hand you full solutions up front. When you're stuck, ask and I escalate:

1. **Directional hint** — which concept / which part of the system.
2. **API-level hint** — the exact Effect functions to reach for.
3. **Partial implementation** — the skeleton with the hard part blanked out.
4. **Full solution** — only when you explicitly ask "show me the solution".

Each exercise's `solution.ts` exists so you can self-check, but the `README.md` hints are
staged. When you submit code, I review it like a senior Effect engineer: correctness of the
error channel, resource safety, concurrency hazards, idempotency, and whether you'd get
paged at 3am because of it.

---

## How to run things

```bash
npm install                                    # effect@3.21, typescript, tsx already present
npm run typecheck                              # tsc --noEmit across the project
npx tsx exercises/<module>/<n-name>/exercise.ts
npx vitest run                                 # all tests (after: npm i -D vitest)
```

> The compiler is your first reviewer. In Effect, "it typechecks" carries far more weight
> than in normal TypeScript: an unhandled error or an unmet dependency is a **type error**,
> not a runtime surprise. Treat a red `npm run typecheck` as a failing test.

---

## Ground rules (production, not playground)

From the [Effect docs](https://effect.website/docs/) and real backend practice. You will be
held to these in every review:

- `Effect.runPromise` / `runFork` lives **only** at entrypoints. Never inside a service.
- Every **expected** failure is a **tagged error** in the `E` channel. A thrown `Error` is a defect.
- Services are **`Context.Tag` contracts**; implementations are **`Layer`s**. Domain code never
  imports Postgres, Redis, S3, or `node:http`.
- Every resource is acquired in a **`Scope`** so it's released on success, failure, _and_ interruption.
- **Never retry** what isn't safe to retry: validation errors, authz failures, non-idempotent writes.

Start at [`00-mental-model.md`](./00-mental-model.md), then do `exercises/01-foundations/`.

---

## A note on Effect versions (v3.21 vs v4 beta)

This course is pinned to **Effect v3.21** — the stable line you'll use in production today. While the
course was written, the ecosystem began moving to the **Effect v4 beta** (a rewritten runtime, smaller
bundles, Schema improvements, durable workflows, and the AI/MCP tooling folded into core). Two of the
real-world sources this course studies are already on v4:

- `github.com/tim-smart/lalph` (module 11) and `github.com/tim-smart/effect-mcp` (module 13) import AI
  tooling from `effect/unstable/ai` (v4) instead of the `@effect/ai` package (v3), and reactive state
  from `effect/unstable/reactivity` (`Atom`).

The **concepts are identical** — services, layers, scopes, the typed error channel, `Tool`/`Toolkit`,
`Schema`. Only import paths and a few names differ. Each affected module carries a short "Version note" so
you can read the upstream code without confusion. Learn the ideas here on v3; they transfer to v4 verbatim.

## Cross-cutting references

- [`COURSE-DESIGN.md`](./COURSE-DESIGN.md) — the pedagogical blueprint (how this course is structured and why).
- [`PATTERNS.md`](./PATTERNS.md) — quick index from problem → default TS pitfall → Effect guarantee.
- [`REAL-WORLD-EFFECT.md`](./REAL-WORLD-EFFECT.md) — annotated patterns from the local `opencode` codebase.
- [`CASE-STUDIES.md`](./CASE-STUDIES.md) — Effect in production (Datapizza), Alchemy deploy, Lalph, Better Auth.
- [`14-better-auth-capstone.md`](./14-better-auth-capstone.md) — guided Better Auth walkthrough.
- [`VIDEO-INDEX.md`](./VIDEO-INDEX.md) — every referenced video/repo and exactly where it's covered.
