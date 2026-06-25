# Patterns — Problem to Effect Guarantee

Use this as the fast map through the course. Each row starts with a problem a TypeScript backend
developer already understands, names the default TypeScript approach, then states the specific
guarantee Effect adds.

This is not an API index. It is a decision guide: **choose Effect only when the guarantee matters.**

| Problem | Default TypeScript solution | What breaks or stays invisible | Effect concept | Effect guarantee | Learn | Practice |
| --- | --- | --- | --- | --- | --- | --- |
| Re-read changing async data later | Hold a `Promise` and `await` it again | The Promise already ran once and cached a stale result | Laziness, `Effect.promise` | The value is a reusable recipe; every run performs fresh work | [Contrast 01](./contrasts/01-promise-eagerness.md), [00](./00-mental-model.md) | [`02-pure-to-effect`](../exercises/01-foundations/02-pure-to-effect) |
| Separate expected failures from bugs | `try/catch` around `async` code | `catch (e)` cannot prove whether this is business failure, network failure, or programmer defect | Typed error channel `E`, tagged errors | Expected failures are visible in the type; unmodeled bugs stay defects | [Contrast 02](./contrasts/02-untyped-errors.md), [01](./01-foundations.md) | [`03-tagged-errors`](../exercises/01-foundations/03-tagged-errors), [`04-catch-and-recover`](../exercises/01-foundations/04-catch-and-recover) |
| Make dependencies testable | Singleton imports, constructor DI, or parameter threading | Callers cannot see every dependency in the return type; tests often monkey-patch | Requirements channel `R`, `Context.Tag`, `Layer` | Missing dependencies are compile-time problems; tests provide fake layers | [Contrast 03](./contrasts/03-hidden-dependencies.md), [02](./02-services-and-layers.md) | [`01-first-service`](../exercises/02-services-and-layers/01-first-service), [`04-swap-test-layer`](../exercises/02-services-and-layers/04-swap-test-layer) |
| Clean up resources reliably | `try/finally` around open/close | Easy to forget, hard to compose, weak around interruption | `Scope`, `Effect.acquireRelease` | Release runs on success, failure, and interruption | [Contrast 04](./contrasts/04-resource-cleanup.md), [02](./02-services-and-layers.md) | [`05-scope-resource`](../exercises/02-services-and-layers/05-scope-resource) |
| Run many tasks safely | `Promise.all` | First rejection does not cancel sibling work; no built-in concurrency cap | Structured concurrency, `Effect.all` | Failed groups interrupt siblings and can bound fan-out | [Contrast 05](./contrasts/05-structured-concurrency.md), [01](./01-foundations.md), [06](./06-level4-scalable.md) | [`01-semaphore-cap`](../exercises/06-level4/01-semaphore-cap), [`03-foreach-concurrency`](../exercises/12.5-evals/03-foreach-concurrency) |
| Retry without retrying the wrong thing | `for` loop with `try/catch` | Validation errors and non-idempotent writes can be retried accidentally | `Schedule`, typed errors, retry predicates | Retry policy can target only safe, named failures | [06.5](./06.5-schedules.md) | [`02-safe-retry`](../exercises/06-level4/02-safe-retry), [`02-exponential-with-jitter`](../exercises/06.5-schedules/02-exponential-with-jitter) |
| Keep mutable state honest | Closed-over `let` or object mutation | Race conditions appear once work becomes concurrent | `Ref` | Updates are effectful and atomic | [01](./01-foundations.md) | [`06-ref-counter`](../exercises/01-foundations/06-ref-counter) |
| Stream logs/live output | EventEmitter callbacks or arrays of logs | Backpressure, cancellation, and error handling are split across APIs | `Stream` | Pulling, failure, interruption, and resource lifetime are one model | [06](./06-level4-scalable.md) | [`06-live-tail`](../exercises/06-level4/06-live-tail) |

## How To Use This Index

1. Start with the problem column, not the Effect concept column.
2. Read the contrast before the chapter section.
3. Run the default TypeScript snippet and predict the output before reading the explanation.
4. Only move to the Effect version after you can name the bug or missing guarantee.
5. Do the tiny exercise immediately; do not collect abstractions without reps.
