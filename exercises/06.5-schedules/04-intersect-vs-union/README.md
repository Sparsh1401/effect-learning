# S·04 · intersect vs union

**Type:** implementation · **Time:** 20 min

Two ways to combine schedules. `intersect` continues only while **both** continue (stops at the
shorter). `union` continues while **either** continues (stops at the longer). Prove it by run count.

- `both` = `Schedule.intersect(Schedule.recurs(2), Schedule.recurs(5))`.
- `either` = `Schedule.union(Schedule.recurs(2), Schedule.recurs(5))`.

`countRuns(schedule)` (given) repeats a counter on success and returns how many times it ran.
`both` -> 3 runs (2 recurrences + 1). `either` -> 6 runs (5 + 1).

## Hints

1. `Schedule.intersect(a, b)` / `Schedule.union(a, b)`.
2. Recurrence count is deterministic regardless of delay.
3. `Effect.repeat(effect, schedule)` runs `effect` once, then `recurrences` more times.

## Completion criteria

- [ ] `both` runs 3×, `either` runs 6×. Tests green.
