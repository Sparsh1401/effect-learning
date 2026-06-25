# PLAN — Learn Effect by Contrast + Visualization

> **Goal.** Make `effect-learning` teach Effect the way Kit Langton does: show the **old plain-TypeScript
> way first, explain exactly what's wrong with it**, then show the Effect fix and _why_ it's better —
> and let learners **watch programs execute** in an interactive player.
>
> **This file is the execution TODO.** Work top-to-bottom. Each `[ ]` is a hand-to-an-agent task.
>
> **Reference repos** (study, reuse — do not reinvent):
>
> - `kitlangton/effect-solutions` — problem-first, before/after, machine-readable. → pedagogy template.
> - `kitlangton/visual-effect` — animated two-pane lesson player (effect.kitlangton.com). → the player to fork.
> - `kitlangton/opentui` — terminal UI framework (Bun + Zig, React/Solid). → terminal edition renderer.
> - `kitlangton/effect-better-auth-example` — real-world Effect + Better Auth. → capstone.

---

## STATUS — where we are (2026-06-21)

| Task | Status | Notes |
| --- | --- | --- |
| **A0** triptych template | ✅ | `course/_triptych-template.md` |
| **A0** machine-readable index | ✅ | `course/contrasts/README.md` |
| **A1** contrasts 01–02 | ✅ | Full 13-movement format, run-verified |
| **A1** contrasts 03–05 | ✅ | Full 13-movement format, run-verified |
| **A1** chapters 00–02 wired | ✅ | Contrast callouts in each concept |
| **A2** OLD.md 01-foundations | ✅ 7/7 | All folders |
| **A2** OLD.md 02-services | ✅ 5/5 | All folders migrated to `OLD.md` |
| **A2** OLD.md levels 1–13 | ✅ 62/62 | All 74 exercise folders |
| **A3** PATTERNS.md | ✅ | `course/PATTERNS.md` |
| **V0** study visual-effect | ✅ | `tools/visual-effect/`, `tools/lesson-player/NOTES.md` |
| **V1** promise eagerness | ✅ | `effect-promise-eagerness.tsx` |
| **V-Services** hidden deps | ✅ | `effect-hidden-dependencies.tsx` |
| **V4** scaffold generator | ✅ | `tools/lesson-player/scaffold-from-contrast.ts` |
| **V5** terminal edition | ✅ | `tools/lesson-player/terminal/` |
| **C0** clone better-auth | ✅ | `tools/better-auth-example/` |
| **C0** CASE-STUDIES map | ✅ | CASE-STUDIES §4 |
| **C1** capstone chapter | ✅ | `14-better-auth-capstone.md` |

**Agent setup:** GateGuard off via `.claude/settings.local.json`. Run demos with
`./node_modules/.bin/tsx` (not `npx tsx`).

**Priority:** Batch 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11.

---

## 0 · The one reusable unit — the interactive contrast lesson

Every chapter section and every exercise is rewritten to this shape:

```
1. REAL PROBLEM              — what job are we solving?
2. DEFAULT TYPESCRIPT        — async/await + Promise + try/catch + manual DI, written fairly
3. PREDICT BEFORE RUNNING    — learner guesses output/behavior before reveal
4. RUN AND INSPECT           — exact command + output + line-by-line explanation
5. WHAT BREAKS               — the exact bug/leak/lie, shown concretely
6. WHY EFFECT OVER TS        — the specific guarantee default TypeScript cannot provide here
7. ONE SMALL EFFECT CONCEPT  — plain-language explanation, no API dump
8. THUNK BRIDGE              — solve it by hand with a tiny thunk/Result/dependency model
9. SMALLEST EFFECT EXAMPLE   — runnable code + output walkthrough mapped to the thunk
10. MODIFY IT                — one tiny prediction/change/completion prompt
11. COMMON MISTAKES          — beginner traps and when the abstraction is misused
12. TRADE-OFFS               — the cost of choosing Effect for this problem
13. WHEN NOT TO USE IT       — where plain TypeScript should win
14. TINY EXERCISE            — 5-15 minute practical rep
```

Authored as front-matter so it's queryable by humans and agents:

```md
---
concept: flatMap
problem: "two dependent async calls sharing one error handler"
defaultTsSolution: "async/await with one try/catch around both calls"
plainTsPitfall: "untyped catch swallows unrelated errors; eager Promise can't be retried"
effectWin: "typed E channel short-circuits and stays in the type; lazy, so retry/timeout work"
tradeoffs: "more explicit types and a runtime boundary"
whenNotToUseEffect: "one-off local code with no meaningful failures, dependencies, or concurrency"
visualize: lessons/flatMap
---
```

- [x] **A0** — Create `course/_triptych-template.md` capturing the interactive lesson contract + the front-matter above.
- [x] **A0** — Add a machine-readable index convention → `course/contrasts/README.md` (front-matter keys + status column).

---

## 1 · The contrast example bank (the heart of the course)

These are the worked "old TS vs Effect" pairs. Build a folder `course/contrasts/` with one file each,
and reference them from chapters/exercises. **Starter set below — implement all five, then grow it.**

### Contrast 1 — Promise eagerness (the screenshot lesson)

**THE PROBLEM (plain TS):**

```ts
const sensorData: Promise<any> = fetch("/api/sensors").then((r) => r.json());
console.log(await sensorData); // → { mSv: 0.3 }
await new Promise((r) => setTimeout(r, 86_400_000)); // wait a day
console.log(await sensorData); // → { mSv: 0.3 }  ❌ STALE
```

**WHAT'S WRONG:** a `Promise` runs **the instant it's created** and caches its single result. A day later
you re-`await` the _same settled value_ — "yesterday's reading." You cannot re-fetch, retry, or time it
out, because you were never handed the _work_, only its frozen outcome.
**THE EFFECT FIX:**

```ts
const sensorData = Effect.promise(() =>
  fetch("/api/sensors").then((r) => r.json()),
);
// inert recipe — each runPromise(sensorData) re-fetches fresh
```

**WHY BETTER:** an Effect is a **lazy thunk-recipe**. Running it twice does the work twice (fresh data),
and because the work is reusable you get `retry`/`timeout`/`race` for free.

### Contrast 2 — Untyped errors

**THE PROBLEM:**

```ts
try {
  return await chargeCard(order);
} catch (e) {
  /* e: any — was it a NetworkError? a CardDeclined? a bug? */ logger.warn(e);
}
```

**WHAT'S WRONG:** `catch (e)` is `any`. The signature `Promise<Receipt>` **lies** — nothing says it can
fail or how. You can't tell an expected decline from a real bug, so you retry/swallow both.
**THE EFFECT FIX:** `Effect<Receipt, CardDeclined | NetworkError>` + `catchTag("CardDeclined", …)`.
**WHY BETTER:** failures are values in the type; the compiler forces you to handle each, and a thrown bug
stays a defect (pages you) instead of being silently retried.

### Contrast 3 — Hidden dependencies

**THE PROBLEM:**

```ts
import { db } from "./db"; // singleton import
export const getUser = (id: string) => db.query("…"); // untestable, hard-wired
```

**WHAT'S WRONG:** the dependency is invisible and global. You can't substitute a fake in tests without
monkey-patching the module; the type never admits it needs a DB.
**THE EFFECT FIX:** `Effect<User, DbError, Database>` (the `R` channel) + provide `DatabaseLive` /
`DatabaseTest` via `Layer`.
**WHY BETTER:** dependencies are in the type; forgetting one is a **compile error**; tests just provide a
different `Layer` — no mocking framework.

### Contrast 4 — No resource cleanup

**THE PROBLEM:**

```ts
const file = await open(path);
const data = await parse(file); // throws here -> file.close() below never runs (leak)
await file.close();
```

**WHAT'S WRONG:** a throw between acquire and release leaks the handle; `try/finally` helps but is easy to
forget and doesn't compose across many resources or **interruption**.
**THE EFFECT FIX:** `Effect.acquireRelease(open(path), (f) => f.close())` inside a `Scope`.
**WHY BETTER:** release runs on success, failure, **and** interruption — guaranteed, composably.

### Contrast 5 — `Promise.all` has no safety

**THE PROBLEM:**

```ts
const [a, b, c] = await Promise.all([taskA(), taskB(), taskC()]);
// one rejects -> the others keep running in the background, unobserved (leak)
```

**WHAT'S WRONG:** `Promise.all` rejects on the first failure but **doesn't cancel the siblings** — they
run to completion, wasting work and possibly mutating state. No concurrency cap either.
**THE EFFECT FIX:** `Effect.all([…], { concurrency: n })` — structured concurrency interrupts siblings on
failure and bounds parallelism.
**WHY BETTER:** failure cancels the rest; nothing leaks; you control the fan-out.

- [x] **A1** — Implement `course/contrasts/01..05.md` (01 and 02 at full 13-movement format).
- [x] **A1-retrofit** — Upgrade `course/contrasts/03-hidden-dependencies.md`, `04-resource-cleanup.md`,
      `05-structured-concurrency.md` to the 13-movement format in `_triptych-template.md`. Copy structure
      from `01-promise-eagerness.md`. Run all Effect examples with `./node_modules/.bin/tsx`.
- [x] **A1** — Rewrite chapters `00`–`02` so each concept opens with its contrast before the API.
- [x] **A2** — For every `exercises/**` folder add `OLD.md` as the **single** teaching file: problem,
      default TypeScript solution, what breaks, thunk/Result bridge, mapping to real Effect APIs,
      runnable example, trade-offs, when-not-to-use. Do **not** split across `plain-ts.ts` + `WHY-EFFECT.md`.
      Keep existing `exercise.ts`/`solution.ts`/`README.md` untouched.
- [x] **A2-migrate** — Replace `plain-ts.ts` + `WHY-EFFECT.md` in `exercises/02-services-and-layers/01..05`
      with one `OLD.md` each (merge content, delete the two legacy files). Use
      `exercises/01-foundations/01-name-the-channels/OLD.md` as the canonical example.
- [x] **A3** — Build `course/PATTERNS.md`.

---

## 2 · The Lesson Player (visualization) — fork visual-effect

Replicates the screenshot UX: **two panes** (prose left, code right), **inline term chips**, **inline
`→ result` evaluation**, **hover → "Jump"** linking a term to code, **stepper `n / total`**, play/reset.

> **V0 finding (read before building):** visual-effect has **no `Slide[]` JSON schema**. A lesson is a
> React component (`src/examples/effect-*.tsx`) that wraps **real Effects** in a `VisualEffect` runtime.
> Inline `→ result` values are **executed**, not authored. Jump already exists as `effectHighlightMap`.
> Full analysis: [`tools/lesson-player/NOTES.md`](./tools/lesson-player/NOTES.md).

### The REAL contract (component model — supersedes the Slide[] idea below)

```ts
// Registry entry — src/lib/example-types.ts + examples-manifest.ts
interface ExampleMeta {
  id: string;       // route slug, e.g. "effect-promise-eagerness"
  name: string;
  description: string;
  section: "constructors" | "concurrency" | "error handling" | "schedule" | "ref" | "scope";
}

// What an author writes — one React component per lesson
interface EffectExampleProps {
  name: string;
  description: React.ReactNode;
  code: string;                                    // code pane (plain string)
  effects: Array<VisualEffect<unknown, unknown>>;  // REAL effects, run live
  effectHighlightMap: Record<string, { text: string }>; // "Jump": effect-id ↔ code substring
  exampleId: string;
}
```

The `visualize:` front-matter slug in contrasts maps to `ExampleMeta.id`.

- [x] **V0** — Fork `visual-effect` → `tools/visual-effect/`; `bun install`; typecheck + dev server verified.
      Documented in `tools/lesson-player/NOTES.md`. **Verdict: results are EXECUTED.**
- [x] **V1** — Author **Promise eagerness** lesson: add `tools/visual-effect/src/examples/effect-promise-eagerness.tsx`
      modeled on `effect-promise.tsx`. Two `VisualEffect`s: eager Promise (stale re-await) vs lazy
      `Effect.promise` (fresh re-run). Register in `src/lib/examples-manifest.ts`. Fork from Contrast 01 code.
- [x] **V2** — Jump: **already built** as `effectHighlightMap`. Just author the map per lesson.
- [x] **V3** — Real execution: **already the default** engine behavior. Nothing to retrofit.
- [x] **V4** — Scaffold generator: script reads contrast front-matter (`visualize`, code blocks) and emits
      a starter `effect-*.tsx` + manifest entry. **Do not emit `Slide[]` JSON.**
- [x] **V-Services** — Net-new lesson for Contrast 03 (R channel / Layer): no upstream example exists.
      Add `effect-hidden-dependencies.tsx` with a "provided vs missing dependency" visual.
- [x] **V5** _(optional)_ — Terminal edition with `@opentui/react`: same manifest content, terminal renderer.

### Deprecated — original Slide[] hypothesis (kept for reference only)

<details>
<summary>Original Slide[] schema (NOT used by visual-effect)</summary>

```ts
type Lesson = { id: string; title: string; slides: Slide[] };
type Slide = {
  prose: ProseNode[];
  code: { src: string; regions: { id: string; from: number; to: number }[] };
  evaluations?: { line: number; result: string }[];
  jumps?: Record<string, string>;
};
```

</details>

---

## 3 · Real-world capstone — Effect + Better Auth

- [x] **C0-clone** — Clone → `tools/better-auth-example/` (depth-1).
- [x] **C0-map** — Read `tools/better-auth-example/src/server/{auth,db,Api,ApiLive,main}.ts` and
      `middleware/{Auth,AuthMiddleware,BetterAuthApp}.ts`. Append a new section **"3. Effect + Better Auth
      (kitlangton)"** to `course/CASE-STUDIES.md` mapping each file → course concept (Layer, Context.Tag,
      HttpApi, middleware, typed errors, Scope). Include a one-line "plain TS equivalent" per file.
- [x] **C1** — Add `course/14-better-auth-capstone.md`: guided walkthrough contrasting Express + passport
      (callback middleware, untyped sessions) with the Effect version file-by-file. Link to Contrast 03
      (hidden deps) and module 02 (services/layers). Use the 13-movement triptych at application scale.

---

## Small-model execution batches

> **How to use:** Give a small/cheap model **one batch at a time**. Each batch is self-contained.
> Paste the batch prompt verbatim. The model should read the named files, do the work, verify runnable
> code, and stop — do not start the next batch unless asked.

### Batch 1 — A1-retrofit contrasts 03–05

```
Task: Upgrade 3 contrast files to the 13-movement format.

Read first:
- course/_triptych-template.md (the contract)
- course/contrasts/01-promise-eagerness.md (the canonical example)

Rewrite these files to match 01's structure (sections 1–13, full front-matter):
- course/contrasts/03-hidden-dependencies.md
- course/contrasts/04-resource-cleanup.md
- course/contrasts/05-structured-concurrency.md

Rules:
- Keep existing runnable code; verify Effect examples with ./node_modules/.bin/tsx from repo root
- Add defaultTsSolution, tradeoffs, whenNotToUseEffect to front-matter if missing
- Do NOT edit chapters or exercises in this batch
- Set status: reviewed when done
```

### Batch 2 — A2-migrate 02-services-and-layers ✅ complete

```
Task: Replace legacy plain-ts.ts + WHY-EFFECT.md with single OLD.md in 5 folders. COMPLETE.

Read first:
- exercises/01-foundations/01-name-the-channels/OLD.md (canonical OLD.md format)
- Each folder's plain-ts.ts, WHY-EFFECT.md, exercise.ts, README.md

Completed for each folder in exercises/02-services-and-layers/01..05:
1. Write OLD.md merging the pain demo + explanation into one file (match 01-name-the-channels structure)
2. Include a runnable default-TS snippet (inline or as a referenced .ts block)
3. Add thunk bridge + mapping to the Effect APIs taught in exercise.ts
4. Delete plain-ts.ts and WHY-EFFECT.md
5. Do NOT modify exercise.ts, solution.ts, exercise.test.ts, README.md

Verify: any standalone TS demos still run with ./node_modules/.bin/tsx
```

### Batch 3 — A2 level-1 + level-2 exercises (9 folders)

```
Task: Write OLD.md for every exercise in exercises/03-level1/ and exercises/04-level2/.

Read first:
- exercises/01-foundations/01-name-the-channels/OLD.md
- course/PATTERNS.md (match the problem-first voice)
- Each folder's exercise.ts + README.md (derive the plain-TS pain from what the exercise teaches)

Folders (9 total):
03-level1/01-model-domain, 02-state-machine, 03-create-deployment, 04-run-fake-build
04-level2/01-extract-port, 02-usecase-service, 03-inmemory-queue, 04-error-mapper, 05-swap-proof

Rules:
- One OLD.md per folder; no plain-ts.ts or WHY-EFFECT.md
- Name the default TypeScript approach fairly (not a strawman)
- Include trade-offs and when plain TS is enough
- Link to the nearest contrast in course/contrasts/ if applicable
```

### Batch 4 — A2 level-3/4 exercises (10 folders)

```
Task: Write OLD.md for exercises/05-level3/* (4) and exercises/06-level4/* (6).

Same rules as Batch 3. These exercises teach durability, idempotency, semaphores, retries, streams.
Derive the plain-TS pain from each exercise.ts — read the TODO comments and test assertions.
```

### Batch 5 — A2 schedules + level-5 (11 folders)

```
Task: Write OLD.md for exercises/06.5-schedules/* (6) and exercises/07-level5/* (5).

Focus plain-TS pain on: manual retry loops, setInterval drift, missing jitter, unbounded fan-out.
Link to course/06.5-schedules.md and course/07-level5-vercel-grade.md.
```

### Batch 6 — A2 advanced exercises (31 folders)

```
Task: Write OLD.md for:
- exercises/08-rpc-managed-runtime/* (4)
- exercises/09-distributed-actors/* (3)
- exercises/10-alchemy-iac/* (3)
- exercises/11-effect-ai-lalph/* (4)
- exercises/12-agent-harness/* (6)
- exercises/12.5-evals/* (6)
- exercises/13-mcp-server/* (5)

Same OLD.md rules. For capstone-level exercises, reference course chapters 08–13.
```

### Batch 7 — V1 Promise eagerness lesson

```
Task: Add the Promise eagerness visualization to visual-effect.

Read first:
- tools/lesson-player/NOTES.md (architecture)
- tools/visual-effect/src/examples/effect-promise.tsx (fork this)
- course/contrasts/01-promise-eagerness.md (content source)

Do:
1. Create tools/visual-effect/src/examples/effect-promise-eagerness.tsx
2. Two VisualEffects: (a) eager Promise re-await shows stale value, (b) Effect.promise re-run is fresh
3. effectHighlightMap linking code substrings to effect nodes
4. Register in src/lib/examples-manifest.ts (section: "constructors")
5. bun run typecheck in tools/visual-effect/

Do NOT invent a Slide[] JSON format. Follow the component model in NOTES.md.
```

### Batch 8 — V-Services hidden-dependencies lesson

```
Task: Add the missing R-channel / Layer visualization (Contrast 03).

Read first:
- course/contrasts/03-hidden-dependencies.md
- tools/visual-effect/src/examples/effect-acquire-release.tsx (Scope visual pattern)
- tools/visual-effect/src/VisualEffect.ts

Do:
1. Create effect-hidden-dependencies.tsx showing: run without Layer fails vs provide Layer succeeds
2. Visual distinction between "dependency missing" and "dependency provided"
3. Register in examples-manifest.ts
4. bun run typecheck

This is net-new — no upstream example to fork. Keep it minimal.
```

### Batch 9 — V4 scaffold generator

```
Task: Build a script that scaffolds visual-effect examples from contrast front-matter.

Read first:
- course/contrasts/README.md (front-matter keys)
- tools/visual-effect/src/examples/effect-promise.tsx (output shape)
- tools/visual-effect/src/lib/examples-manifest.ts

Do:
1. Create tools/lesson-player/scaffold-from-contrast.ts (run with bun)
2. Input: path to a course/contrasts/NN-*.md file
3. Output: starter effect-*.tsx + manifest entry snippet (print to stdout or write file with --write)
4. Parse YAML front-matter for: concept, visualize (→ id), problem, plainTsPitfall, effectWin
5. Extract code blocks from the markdown for the `code` string prop

Do NOT emit Slide[] JSON.
```

### Batch 10 — C0 Better Auth mapping

```
Task: Map effect-better-auth-example to course concepts.

Read:
- tools/better-auth-example/src/server/*.ts
- tools/better-auth-example/src/server/middleware/*.ts
- tools/better-auth-example/CLAUDE.md
- course/CASE-STUDIES.md (append, do not replace existing sections)

Write section "3. Effect + Better Auth (kitlangton)" with a table:
| File | What it does | Course concept | Plain-TS equivalent |
Include: Layer composition, Context.Tag, HttpApi, middleware as Effect, typed auth errors, Scope/finalizers.
```

### Batch 11 — C1 capstone chapter

```
Task: Write course/14-better-auth-capstone.md

Read first:
- course/_triptych-template.md
- course/CASE-STUDIES.md (section 3 after Batch 10)
- tools/better-auth-example/ (the real code)
- course/02-services-and-layers.md, course/contrasts/03-hidden-dependencies.md

Structure: file-by-file walkthrough. For each server file, show:
1. What job it solves
2. Default TypeScript / Express approach
3. What breaks or gets messy at scale
4. How the Effect version fixes it (with code citation from tools/better-auth-example/)
5. Trade-offs

Add to course/README.md index. Do not modify the clone repo.
```

---

## Execution order & how to drive agents

1. **Workstream A** — `A1-retrofit → A2-migrate → A2-remaining (Batches 3–6)`.
2. **Workstream B** — `V1 → V-Services → V4`; V2/V3 already done; V5 optional.
3. **Workstream C** — `C0-map → C1` after A contrasts are stable.

**Per-agent prompt recipe:** paste **one batch prompt** from above + instruct:
_"Read the named files first. Match existing voice in 01-promise-eagerness.md and
01-name-the-channels/OLD.md. Do not invent new formats. Verify runnable code. Stop when the batch is done."_

---

## Definition of done

- [x] Every chapter concept and every exercise has a plain-TS contrast with a **detailed** "what's wrong."
- [x] Every lesson explains why Effect is chosen over the default TypeScript solution for this exact problem.
- [x] Every lesson names trade-offs and when plain TypeScript is enough.
- [x] Every lesson has prediction/modify prompts and a tiny exercise.
- [x] `course/PATTERNS.md` indexes every pattern with its "why Effect."
- [x] The forked player plays at least the foundations lessons, with inline execution and Jump links.
- [x] One real-world capstone (auth) shows the contrast at application scale.

> **North star:** a learner should never wonder "why am I learning this?" — every Effect feature arrives
> as the answer to a concrete plain-TypeScript pain they just watched fail.

---

## Appendix — A2 OLD.md checklist (74 folders)

> Mark `[x]` when `OLD.md` exists and legacy `plain-ts.ts`/`WHY-EFFECT.md` are removed.

- [x] `exercises/01-foundations/01-name-the-channels`
- [x] `exercises/01-foundations/02-pure-to-effect`
- [x] `exercises/01-foundations/03-tagged-errors`
- [x] `exercises/01-foundations/04-catch-and-recover`
- [x] `exercises/01-foundations/05-gen-vs-pipe`
- [x] `exercises/01-foundations/06-ref-counter`
- [x] `exercises/01-foundations/07-debug-broken-retry`
- [x] `exercises/02-services-and-layers/01-first-service` _(legacy plain-ts — migrate)_
- [x] `exercises/02-services-and-layers/02-effect-service` _(legacy plain-ts — migrate)_
- [x] `exercises/02-services-and-layers/03-layer-composition` _(legacy plain-ts — migrate)_
- [x] `exercises/02-services-and-layers/04-swap-test-layer` _(legacy plain-ts — migrate)_
- [x] `exercises/02-services-and-layers/05-scope-resource` _(legacy plain-ts — migrate)_
- [x] `exercises/03-level1/01-model-domain`
- [x] `exercises/03-level1/02-state-machine`
- [x] `exercises/03-level1/03-create-deployment`
- [x] `exercises/03-level1/04-run-fake-build`
- [x] `exercises/04-level2/01-extract-port`
- [x] `exercises/04-level2/02-usecase-service`
- [x] `exercises/04-level2/03-inmemory-queue`
- [x] `exercises/04-level2/04-error-mapper`
- [x] `exercises/04-level2/05-swap-proof`
- [x] `exercises/05-level3/01-idempotent-create`
- [x] `exercises/05-level3/02-exactly-once-claim`
- [x] `exercises/05-level3/03-crash-recovery`
- [x] `exercises/05-level3/04-atomic-transition`
- [x] `exercises/06-level4/01-semaphore-cap`
- [x] `exercises/06-level4/02-safe-retry`
- [x] `exercises/06-level4/03-timeout-cleanup`
- [x] `exercises/06-level4/04-cancel-deployment`
- [x] `exercises/06-level4/05-dead-letter-queue`
- [x] `exercises/06-level4/06-live-tail`
- [x] `exercises/06.5-schedules/01-build-your-own-schedule`
- [x] `exercises/06.5-schedules/02-exponential-with-jitter`
- [x] `exercises/06.5-schedules/03-whileinput-gate`
- [x] `exercises/06.5-schedules/04-intersect-vs-union`
- [x] `exercises/06.5-schedules/05-repeat-heartbeat`
- [x] `exercises/06.5-schedules/06-compose-it-all-stretch`
- [x] `exercises/07-level5/01-metrics-core`
- [x] `exercises/07-level5/02-readiness`
- [x] `exercises/07-level5/03-tenant-isolation`
- [x] `exercises/07-level5/04-safe-error-surface`
- [x] `exercises/07-level5/05-signed-url`
- [x] `exercises/07-level5/06-trace-deployment`
- [x] `exercises/08-rpc-managed-runtime/01-define-and-serve`
- [x] `exercises/08-rpc-managed-runtime/02-streaming-rpc`
- [x] `exercises/08-rpc-managed-runtime/03-mock-client`
- [x] `exercises/08-rpc-managed-runtime/04-managed-runtime-lifecycle`
- [x] `exercises/09-distributed-actors/01-mini-actor`
- [x] `exercises/09-distributed-actors/02-deployment-genserver`
- [x] `exercises/09-distributed-actors/03-graceful-stop`
- [x] `exercises/10-alchemy-iac/01-reused-runtime-handler`
- [x] `exercises/10-alchemy-iac/02-resource-finalize`
- [x] `exercises/10-alchemy-iac/03-bindings-to-layers`
- [x] `exercises/11-effect-ai-lalph/01-approval-gate`
- [x] `exercises/11-effect-ai-lalph/02-budgeted-run`
- [x] `exercises/11-effect-ai-lalph/03-deferred-handoff`
- [x] `exercises/11-effect-ai-lalph/04-reactive-issue-port`
- [x] `exercises/12-agent-harness/01-agent-loop`
- [x] `exercises/12-agent-harness/02-tool-validation`
- [x] `exercises/12-agent-harness/03-step-limit`
- [x] `exercises/12-agent-harness/04-sandbox-finalizer`
- [x] `exercises/12-agent-harness/05-subagent`
- [x] `exercises/12-agent-harness/06-durable-session-stretch`
- [x] `exercises/12.5-evals/01-plain-harness`
- [x] `exercises/12.5-evals/02-scorer-service`
- [x] `exercises/12.5-evals/03-foreach-concurrency`
- [x] `exercises/12.5-evals/04-aggregate-ref`
- [x] `exercises/12.5-evals/05-retry-per-case`
- [x] `exercises/12.5-evals/06-model-judge-stretch`
- [x] `exercises/13-mcp-server/01-hello-tool`
- [x] `exercises/13-mcp-server/02-resource-effect`
- [x] `exercises/13-mcp-server/03-stderr-discipline`
- [x] `exercises/13-mcp-server/04-cached-tool`
- [x] `exercises/13-mcp-server/05-transport-swap`
---

## Cross-links

- Combinator reference (run-traced): [`course/COMBINATORS.md`](./course/COMBINATORS.md)
- Pedagogy theory: [`course/COURSE-DESIGN.md`](./course/COURSE-DESIGN.md)
- Real-world patterns: [`course/REAL-WORLD-EFFECT.md`](./course/REAL-WORLD-EFFECT.md)
- Course index: [`course/README.md`](./course/README.md)
