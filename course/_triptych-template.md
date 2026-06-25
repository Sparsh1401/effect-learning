---
# ─── Interactive lesson front-matter (the machine-readable contract) ──────────
# Every contrast / lesson section copies this block and fills it in.
# Humans read the prose below; agents and the lesson-player read THIS.
concept: flatMap # the ONE Effect idea this lesson teaches
problem: "two dependent async calls sharing one error handler" # the real-world situation, in plain words
defaultTsSolution: "async/await with try/catch around both calls" # the normal TypeScript baseline, not a strawman
plainTsPitfall: "untyped catch swallows unrelated errors; eager Promise can't be retried" # the exact bug/leak/lie
effectWin: "typed E channel short-circuits and stays in the type; lazy, so retry/timeout work" # the specific guarantee bought
tradeoffs: "more types and new runtime concepts; overkill for tiny scripts" # what Effect costs here
whenNotToUseEffect: "one-off synchronous code with no meaningful failure, dependency, or concurrency boundary" # where default TS is enough
visualize: lessons/flatMap # slug the lesson-player uses to find the Slide[] (Workstream B)
chapter: 01-foundations.md # where this concept is taught
exercise: 01-foundations/02-pure-to-effect # where the learner practices it (optional)
status: draft # draft | reviewed | published
---

# Interactive Lesson Template — the one reusable unit of this course

> **Copy this file** to author any new contrast (`course/contrasts/NN-*.md`) or any
> chapter section that introduces a concept. Replace the front-matter, then fill the
> parts below. **Do not invent a new format** — the front-matter is the contract
> that lets agents query the course and the lesson-player (Workstream B) generate slides.

Every concept in this course is taught in **small interactive movements**, in this exact order:

```
1. REAL PROBLEM              — a task a backend TypeScript developer actually has
2. DEFAULT TYPESCRIPT        — the normal async/await / Promise / try-catch / manual-DI solution
3. PREDICT BEFORE RUNNING    — a tiny question before revealing behavior
4. RUN AND INSPECT           — exact command + exact output
5. WHAT BREAKS               — the bug / leak / lie, with trigger and production cost
6. WHY EFFECT OVER TS        — the specific guarantee this problem needs
7. ONE SMALL EFFECT CONCEPT  — plain-language explanation, no API dump
8. THUNK BRIDGE              — solve it by hand with a tiny thunk/Result model
9. SMALLEST EFFECT EXAMPLE   — show the real Effect version and map it to the thunk
10. MODIFY IT                — learner changes one line and predicts again
11. COMMON MISTAKES          — beginner traps and wrong mental models
12. TRADE-OFFS               — what Effect costs here
13. WHEN NOT TO USE IT       — when default TypeScript is enough
14. TINY EXERCISE            — 5-15 minutes, linked to exercises/
```

The rule that makes the whole course work:

> **A learner should never wonder "why am I learning this instead of normal TypeScript?"**
> Every Effect feature arrives as the answer to a concrete default-TypeScript pain they
> just watched fail, and every lesson must name the trade-off of choosing Effect.

---

## 1 · REAL PROBLEM — _the job, before any library_

Explain the user or production task in one paragraph. Avoid Effect vocabulary here.

Example: "We need to charge a card. A card can be declined, the network can fail, and a bug in
our gateway adapter should page us instead of being treated like a normal payment problem."

---

## 2 · DEFAULT TYPESCRIPT SOLUTION — _plain TypeScript that looks fine_

Show the code a competent TS developer would actually write. It must **compile and run**, and
look reasonable. The trap is that it's subtly broken — that's the point.

```ts
// plain-ts: the naive version. Complete and runnable — paste into a file and `npx tsx` it.
async function chargeOrder(order: Order): Promise<Receipt> {
  try {
    return await chargeCard(order);
  } catch (e) {
    logger.warn(e); // looks defensive…
    return retry(order); // …and "handles" the error
  }
}
```

> **Authoring rules for THE PROBLEM**
>
> - It must be **real code**, not a strawman. No one should read it and say "I'd never write that."
> - It must be **runnable as-is** (include imports / stubs) so the lesson-player can execute it.
> - Keep it to the smallest snippet that still contains the flaw.

---

## 3 · PREDICT BEFORE RUNNING

Ask one question that forces the learner to commit to a mental model.

Examples:

- "Will this print the old sensor value or the new sensor value? Why?"
- "Will the retry handle only the network failure, or will it retry the bug too?"
- "Which dependency does this function need, and can you see it in the type?"

---

## 4 · RUN AND INSPECT OUTPUT

Show the exact command and the expected output. Then explain the output line by line.

```bash
npx tsx problem.ts
```

```text
charge failed, retrying: Cannot read properties of undefined
gave up: Cannot read properties of undefined
```

The output proves the bug: the retry path cannot distinguish a recoverable payment failure from
a programmer error.

---

## 5 · WHAT BREAKS — _the concrete failure, named_

This is the heart of the triptych and where most "Effect tutorials" go soft. Be **specific and
concrete**. Name the bug. Show the input that triggers it. Show the wrong output. Quantify the
cost (a leaked connection, a stale read, a swallowed `TypeError`, a retried bug).

- `catch (e)` is typed `any` — a real `TypeError` from a bug and an expected `CardDeclined`
  are **indistinguishable**, so the `retry` above re-runs a broken charge instead of failing loudly.
- The signature `Promise<Receipt>` **lies**: nothing in the type says it can fail, or how.

A good "WHAT'S WRONG" answers three questions:

| Question                          | Why it matters                                          |
| --------------------------------- | ------------------------------------------------------- |
| **What exactly breaks?**          | name the bug/leak/lie — not a vibe                      |
| **When? (what input/timing?)**    | the reader can reproduce it                              |
| **What does it cost in prod?**    | stale data, leaked handle, paged on a non-bug, lost work |

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

This section is mandatory. Do not say "Effect is cleaner" or "Effect is functional." Say exactly
what default TypeScript cannot guarantee for this problem.

Good examples:

- "Default TypeScript can type the success value of a Promise, but not the recoverable failures.
  Effect puts expected failures in `E`, so an unhandled `NetworkError` remains visible in the type."
- "Default TypeScript can pass dependencies manually, but the compiler cannot prove that every
  dependency was provided before running. Effect's `R` channel makes missing dependencies a type error."
- "Default TypeScript can use `try/finally`, but cancellation and nested resources are easy to get
  wrong. `Scope` runs finalizers on success, failure, and interruption."

---

## 7 · ONE SMALL EFFECT CONCEPT

Explain only the concept needed to solve this problem. If the concept needs three other concepts,
the lesson is too large.

Example:

> `Effect.tryPromise` takes a function, not a Promise. That matters because the function is the
> recipe. Nothing runs until the Effect runtime runs it, and failures can be mapped into a typed
> value immediately at the boundary.

---

## 8 · THUNK BRIDGE — _build the idea before naming the library API_

Before showing real Effect code, show the tiny version a learner could write themselves. This is
where the abstraction becomes necessary instead of magical.

For example, before `Effect<A, E, R>`, show the hand-written shape:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

type ThunkEffect<A, E = never, R = never> = (env: R) => Result<A, E>;
```

Then explain the equivalence:

| Hand-written idea | Real Effect |
| --- | --- |
| `() => A` | `Effect.Effect<A>` |
| `() => Result<A, E>` | `Effect.Effect<A, E>` |
| `(env: R) => Result<A, E>` | `Effect.Effect<A, E, R>` |
| calling the thunk | `Effect.runPromise` / `Effect.runSync` at the edge |
| manual `flatMap` | `Effect.flatMap` or `yield*` inside `Effect.gen` |

The thunk bridge should answer: **"Could I have built a small version of this myself, and how does
Effect generalize it?"**

---

## 9 · SMALLEST EFFECT EXAMPLE — _the same task, made honest_

Show the Effect version of the **same** task (not a fancier one). Then state the **one specific
guarantee** the type now makes that the plain version couldn't. End with a link to the runnable
lesson.

```ts
import { Effect } from "effect";

const chargeOrder = (order: Order): Effect.Effect<Receipt, CardDeclined | NetworkError> =>
  chargeCard(order).pipe(
    Effect.catchTag("NetworkError", () => chargeCard(order)), // retry ONLY the recoverable case
  );
//   ^ a real bug stays a defect — it pages you, it is never silently retried
```

**WHY BETTER (the guarantee, one sentence):** failures are values in the `E` channel, so the
compiler forces you to handle each *named* failure, and an unmodeled bug stays a defect instead
of being swallowed and retried.

▶ **Watch it run:** [`lessons/flatMap`](../tools/lesson-player) _(Workstream B — slide id from `visualize:` above)_

---

## 10 · MODIFY IT

Give one small edit and ask for a prediction before revealing the answer.

Examples:

- "Change the amount from `100` to `-5`. Does `catchTag("NetworkError")` run? Why not?"
- "Delete the fake database layer. What type error should appear?"
- "Change the concurrency from `1` to `3`. Which log order can change?"

---

## 11 · COMMON MISTAKES

- Running the Effect too early with `Effect.runPromise` inside business logic.
- Putting programmer bugs in `E` instead of letting them be defects.
- Using Effect because it is fashionable, not because this boundary has failure, dependencies,
  resources, concurrency, or observability that need stronger guarantees.

---

## 12 · TRADE-OFFS

State the cost honestly. Effect usually adds:

- A new mental model: values that describe work, not work that already ran.
- More explicit types: `A`, `E`, and `R` can look noisy at first.
- A runtime boundary: the program must be run at the edge.
- Ecosystem friction: some libraries still expose Promise/throw APIs and need wrapping.

Then explain why this specific lesson still chooses Effect despite that cost.

---

## 13 · WHEN NOT TO USE THIS

Name the boring cases where plain TypeScript is better.

Example:

> If this is a one-off script with one synchronous calculation and no meaningful failure modes,
> dependencies, resource cleanup, cancellation, or concurrency, plain TypeScript is simpler and
> should win.

---

## 14 · TINY EXERCISE

End with a task that takes 5-15 minutes. It can link to a full exercise folder, but the prompt here
must be small enough to attempt immediately.

Example:

> Wrap `JSON.parse` with `Effect.try`, map the thrown error to `JsonParseError`, then handle only
> that tag with `Effect.catchTag`.

---

## Checklist before marking a triptych `status: published`

- [ ] Front-matter filled in (every key) and `visualize:` slug is unique.
- [ ] DEFAULT TYPESCRIPT SOLUTION compiles and runs and is code someone would really write.
- [ ] PREDICT BEFORE RUNNING asks one focused question.
- [ ] RUN AND INSPECT OUTPUT shows exact command, output, and line-by-line explanation.
- [ ] WHAT BREAKS names the bug, the trigger, and the production cost — concretely.
- [ ] WHY EFFECT OVER TS names the specific missing guarantee in default TypeScript.
- [ ] THUNK BRIDGE shows the hand-written version and maps it to real Effect APIs.
- [ ] SMALLEST EFFECT EXAMPLE solves the **same** task and states **one** guarantee in one sentence.
- [ ] TRADE-OFFS and WHEN NOT TO USE THIS are honest, not marketing.
- [ ] TINY EXERCISE is small enough to attempt immediately.
- [ ] Linked from its `chapter:` and (if any) its `exercise:`.
- [ ] Added as a row in [`contrasts/README.md`](./contrasts/README.md) (the index).
