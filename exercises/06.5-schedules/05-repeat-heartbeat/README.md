# S·05 · Repeat a heartbeat

**Type:** implementation · **Time:** 15 min

`Effect.repeat` drives on **success** (vs `retry` on failure). Build `runHeartbeat` that increments a
counter and repeats it on a fixed schedule of 4 recurrences — running 5 times total.

- `runHeartbeat()` returns the final counter value (must be 5).

## Hints

1. `Effect.repeat(effect, Schedule.recurs(4))`.
2. `recurs(4)` = 4 repeats AFTER the first run = 5 total.
3. Read/return the count from a `Ref`.

## Completion criteria

- [ ] `runHeartbeat()` returns 5. Tests green.
