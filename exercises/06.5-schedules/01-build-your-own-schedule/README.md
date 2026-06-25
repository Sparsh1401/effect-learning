# S·01 · Build your own Schedule

**Type:** implementation (pure TS) · **Time:** 25 min

Before the real `Schedule`, build the primitive. A schedule is a pure step-function returning a
`Decision`: keep going (with a delay + output) or stop. Implement `recurs`, `spaced`, `compose`.

- `recurs(n)`: `Continue` (output = attempt) while `attempt < n`, else `Stop`.
- `spaced(ms)`: always `Continue` with `delay = ms`, output = attempt.
- `compose(l, r)`: step `l`; if it stops, stop; else feed its output into `r`.

## Hints

1. `Decision<Out>` is a tagged union: `{ _tag:"Continue"; delay; output } | { _tag:"Stop" }`.
2. `recurs` only checks the `attempt` arg against `n`.
3. `compose` is `left.step` then `right.step` short-circuiting on `Stop`.

## Completion criteria

- [ ] `recurs`, `spaced`, `compose` behave per spec. Tests green.
