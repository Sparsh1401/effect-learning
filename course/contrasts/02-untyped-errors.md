---
concept: typed error channel
problem: "charge a card that can be declined (expected) or hit a real bug (defect), with one retry"
defaultTsSolution: "use async/await with try/catch and retry from the catch block"
plainTsPitfall: "catch (e) is `any`; an expected decline and a thrown TypeError are indistinguishable, so you retry/swallow both, and Promise<Receipt> never admits it can fail"
effectWin: "failures are values in E (CardDeclined | NetworkError); catchTag forces you to handle each by name; an unmodeled bug stays a defect that pages you instead of being retried"
tradeoffs: "Effect requires designing an error vocabulary up front; plain try/catch is faster for throwaway code"
whenNotToUseEffect: "use plain try/catch for tiny scripts where every failure is handled immediately and no caller needs a typed contract"
visualize: lessons/untyped-errors
chapter: 01-foundations.md
exercise: 01-foundations/04-catch-and-recover
status: reviewed
---

# Contrast 02 — Untyped errors (the signature that lies)

> `Promise<Receipt>` says "I give you a Receipt." It does **not** say "…or I throw a
> `CardDeclined`, or a `NetworkError`, or a `TypeError` from a bug." All three arrive at the
> same `catch (e: any)`, and you can't tell them apart.

---

## 1 · REAL PROBLEM

You are charging a card. Three different things can happen:

- The charge succeeds and returns a receipt.
- The card is declined. That is an expected business outcome.
- Your gateway adapter has a bug. That is not business logic; it should fail loudly.

The requirement: retry only failures that are safe to retry. Do not retry or hide programmer bugs.

## 2 · DEFAULT TYPESCRIPT SOLUTION — _try/catch around async code_

A charge with a "defensive" retry. Runnable:

```ts
// problem.ts
class CardDeclined extends Error {
  constructor(public reason: string) {
    super(`declined: ${reason}`);
  }
}

async function chargeCard(amount: number): Promise<{ id: string }> {
  if (amount < 0) {
    // a genuine BUG — negative charges should be impossible here
    const gateway: any = undefined;
    return { id: gateway.transactionId }; // 💥 TypeError: Cannot read properties of undefined
  }
  throw new CardDeclined("insufficient_funds"); // an EXPECTED business outcome
}

async function charge(amount: number): Promise<{ id: string }> {
  try {
    return await chargeCard(amount);
  } catch (e) {
    console.warn("charge failed, retrying:", (e as Error).message); // e: any
    return await chargeCard(amount); // retry — but retry WHAT, exactly?
  }
}

charge(-5).catch((e) => console.error("gave up:", e.message));
```

## 3 · PREDICT BEFORE RUNNING

The input is `-5`, which should be impossible by the time we reach the gateway.

> Will the retry block treat this as a normal recoverable failure, or will it recognize it as a bug?

## 4 · RUN AND INSPECT OUTPUT

Output:

```
charge failed, retrying: Cannot read properties of undefined (reading 'transactionId')
gave up: Cannot read properties of undefined (reading 'transactionId')
```

Line by line:

- The first call enters the impossible negative-amount branch.
- A `TypeError` is thrown because `gateway` is `undefined`.
- The `catch` block cannot tell this bug apart from `CardDeclined` or a network error.
- The retry repeats the same bug and logs it like an operational failure.

---

## 5 · WHAT BREAKS

- **What breaks:** `catch (e)` has type `any` (or `unknown`). The handler treats a **declined card**
  (expected, retry maybe makes sense) and a **`TypeError` from a bug** (your code is broken, retrying
  is insane) **identically**. It retried the bug, hit the same bug, and reported a null-pointer as if
  it were a payment problem.
- **When:** any time more than one *kind* of thing can go wrong — i.e. always, in real code.
- **What it costs in prod:** the genuine bug got **swallowed and logged as a warning** instead of
  paging someone. Worse, between the two attempts you may have re-run side effects (a second auth
  hold on the customer's card). And the type `Promise<{ id: string }>` gave a reviewer **zero**
  warning that any of this could happen.

> The lie is structural: a `Promise<A>` has exactly one failure slot, `unknown`. The type system
> knows the success shape precisely and the failure shape **not at all**.

---

## 6 · WHY EFFECT OVER THE DEFAULT TYPESCRIPT SOLUTION

Default TypeScript can type `Promise<{ id: string }>` precisely on success, but it cannot express
"this async function may fail with `CardDeclined | NetworkError` and no other expected failures."
The rejection side of a Promise is effectively `unknown`.

Effect makes a different trade: expected failures become values in the `E` channel. That means the
function signature can tell the truth:

```ts
Effect.Effect<Receipt, CardDeclined | NetworkError>
```

Now the caller can retry only `NetworkError`, handle `CardDeclined` as business logic, and let a
real bug remain a defect instead of accidentally swallowing it in a broad `catch`.

## 7 · ONE SMALL EFFECT CONCEPT — the `E` channel

Read `Effect<A, E, R>` as:

> If you provide `R` and run this program, it can succeed with `A` or fail with one of the named
> expected failures in `E`.

For this lesson, ignore `R`. The key idea is `E`: failure is part of the type, not an invisible
Promise rejection.

## 8 · SMALLEST EFFECT EXAMPLE

Model each expected failure as a tagged value in the `E` channel. Now the signature tells the
truth, and `catchTag` lets you treat each one differently. Runnable:

```ts
// fix.ts
import { Data, Effect } from "effect";

class CardDeclined extends Data.TaggedError("CardDeclined")<{ reason: string }> {}
class NetworkError extends Data.TaggedError("NetworkError")<{}> {}

// The type lists EXACTLY what can go wrong:
const chargeCard = (
  amount: number,
): Effect.Effect<{ id: string }, CardDeclined | NetworkError> =>
  Effect.gen(function* () {
    if (amount < 0) {
      // a real bug → a DEFECT, deliberately NOT in E. It will crash loudly, not retry.
      return yield* Effect.die(new Error("negative amount reached gateway"));
    }
    // pretend the network flaked this time:
    return yield* Effect.fail(new NetworkError());
  });

const charge = (amount: number) =>
  chargeCard(amount).pipe(
    // retry ONLY the recoverable failure, by name:
    Effect.retry({ while: (e) => e._tag === "NetworkError", times: 3 }),
    // handle the business outcome explicitly:
    Effect.catchTag("CardDeclined", (e) =>
      Effect.succeed({ status: 402, reason: e.reason } as const),
    ),
    // NetworkError that outlived retries is still in E here — the compiler knows.
    Effect.catchTag("NetworkError", () =>
      Effect.succeed({ status: 503, reason: "payment_unavailable" } as const),
    ),
  );

Effect.runPromise(charge(100)).then(console.log);
// → { status: 503, reason: 'payment_unavailable' }  (after 3 honest retries)
```

### The two things the type now enforces

1. **Exhaustiveness.** If you delete the `catchTag("NetworkError", …)` line, `charge` doesn't
   "maybe throw at runtime" — its type still says `E = NetworkError`, and the moment you try to
   `runSync`/`runPromise` it somewhere that demands `E = never`, **the compiler stops you**. Add a
   new failure to `chargeCard` and every incomplete handler lights up red.
2. **Bug vs. business.** `Effect.die(...)` is a **defect** — it is *not* in `E`, so `retry({ while:
   NetworkError })` never touches it and `catchTag` can't accidentally swallow it. It propagates as
   a fiber crash with full cause, exactly like a `throw` should — it pages you.

**WHY BETTER (the guarantee):** failures are typed values in `E`, so the compiler forces you to
handle each *named* failure, while a thrown bug stays a defect that crashes loudly instead of being
silently retried.

▶ **Watch it run:** `lessons/untyped-errors` _(Workstream B)_

## 9 · MODIFY IT

Change the final line to:

```ts
Effect.runPromise(charge(-5)).then(console.log);
```

Predict what happens. `catchTag("NetworkError")` and `catchTag("CardDeclined")` do not run, because
the negative amount is modeled as a defect with `Effect.die`, not as an expected failure in `E`.

## 10 · COMMON MISTAKES

- Putting every possible thrown `Error` into `E`. Bugs are defects; expected domain failures go in `E`.
- Using `catchAll` everywhere. It is the Effect version of a broad `catch`; prefer `catchTag` when
  the error has a meaningful tag.
- Retrying all failures. Retry only failures that are safe and useful to retry.
- Returning `new Error(...)` from `catch` instead of a tagged domain error.

## 11 · TRADE-OFFS

Effect asks you to design an error vocabulary. That takes more thought than throwing whatever the
library gives you.

We choose Effect here because payment code needs the distinction. Retrying a network timeout can be
correct. Retrying a validation bug or card decline can create duplicate side effects and hide the
real problem.

## 12 · WHEN NOT TO USE EFFECT HERE

Plain `try/catch` is fine for a tiny script where the error is handled immediately and no caller
needs a typed contract:

```ts
try {
  JSON.parse(input);
} catch {
  console.error("invalid JSON");
}
```

Once the failure crosses function boundaries, drives retries, affects HTTP responses, or needs tests,
typed errors start paying for themselves.

## 13 · TINY EXERCISE

Open [`01-foundations/03-tagged-errors`](../../exercises/01-foundations/03-tagged-errors) and model
two expected failures as tagged errors. Then open [`04-catch-and-recover`](../../exercises/01-foundations/04-catch-and-recover)
and handle one tag while letting the other remain visible in the type.

---

## Connect it

- **Taught in:** [`01-foundations.md`](../01-foundations.md) §3–§4 (error channel, tagged errors)
  and [`00-mental-model.md`](../00-mental-model.md) §3 (failure vs defect).
- **Drilled in:** [`01-foundations/03-tagged-errors`](../../exercises/01-foundations/03-tagged-errors),
  [`04-catch-and-recover`](../../exercises/01-foundations/04-catch-and-recover).
