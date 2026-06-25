# 07 · Debug: the unsafe retry

**Type:** debug · **Time:** 25 min

This code compiles and "works" — but it violates a production rule:
**never retry what isn't safe to retry.** `chargeCard` can fail two ways:

Read [`OLD.md`](./OLD.md) first. It shows why retrying an already-created Promise is a no-op, then
maps the thunk retry idea to `Effect.retry` with a typed predicate.

This is the production version of the Promise eagerness contrast: laziness makes retry possible,
but the retry policy still has to decide which failures are safe to replay.

- `PaymentGatewayTimeout` — _transient_. Retrying is correct.
- `CardDeclined` — a _business_ outcome. Retrying is wrong: it wastes calls and (for a real,
  non-idempotent charge) risks double-charging the customer.

The starter `safeCharge` retries **every** failure. Fix it so it retries `PaymentGatewayTimeout`
only, up to a few times, and lets `CardDeclined` fail immediately.

The test counts how many times the underlying charge ran. A declined card must run **once**.

Before editing, predict the bad behavior: `declined` currently calls the gateway more than once
because the starter has a retry count but no typed retry predicate.

## Staged hints

1. **Directional:** the retry needs a _predicate_ deciding which errors are worth retrying.
2. **API:** `Effect.retry(eff, { times, while })` — `while: (e) => ...` keeps retrying only
   while it returns true. (Or `Schedule` + `Schedule.whileInput`.)
3. **Partial:** `Effect.retry(charge(scenario), { times: 4, while: (e) => e._tag === "PaymentGatewayTimeout" })`.
4. Confirm you did NOT use a bare `Schedule.recurs(n)` with no predicate — that's the bug.

## Completion criteria

- [ ] `CardDeclined` causes exactly one underlying call.
- [ ] A flaky-then-ok scenario succeeds via retries.
- [ ] The fix uses a retry predicate/tag check, not a broad retry-all schedule.
- [ ] Tests green.
