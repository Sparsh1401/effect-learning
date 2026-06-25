# OLD.md — intersect stops at the shorter schedule

Read this before `exercise.ts`. Combining schedules is not arbitrary — `intersect` and `union` mean
different things for when repetition stops.

See [06.5 · Schedules](../../../course/06.5-schedules.md) §6.

## 1. The problem

You have two recurrence caps: `recurs(2)` and `recurs(5)`. How many times should a repeated effect run?

- **`intersect`**: continue only while **both** continue → stops at the **shorter** (3 runs total).
- **`union`**: continue while **either** continues → stops at the **longer** (6 runs total).

The starter has `both` and `either` swapped.

## 2. Default TypeScript solution

```ts
function repeatManual(maxA: number, maxB: number, mode: "both" | "either"): number {
  let count = 0;
  for (let attempt = 0; ; attempt++) {
    count++;
    const stopA = attempt >= maxA;
    const stopB = attempt >= maxB;
    const stop =
      mode === "both" ? stopA || stopB : stopA && stopB;
    if (stop) break;
  }
  return count;
}

console.log("both:", repeatManual(2, 5, "both"));   // 3
console.log("either:", repeatManual(2, 5, "either")); // 6
```

Easy to invert the boolean once and ship the wrong cap to production.

## 3. What breaks

Confusing "both must agree to continue" with "either can continue" changes run count by 2×.

Two production facts are hidden:

- **Semantic names matter** — `intersect` vs `union` is set-theory logic, not English intuition.
- **Manual composition** duplicates attempt indexing bugs.

## 4. Thunk solution by hand

From exercise 01, imagine composing two `recurs` schedules with explicit combine rules:

```ts
// intersect: stop if EITHER schedule stops
// union: stop only if BOTH schedules stop
```

Read `countRuns` in `exercise.ts` as the driver: it calls `Effect.repeat` with your combined schedule.

## 5. How this maps to Effect

| Intent | Real Effect |
| --- | --- |
| stop at shorter cap | `Schedule.intersect(Schedule.recurs(2), Schedule.recurs(5))` → 3 runs |
| stop at longer cap | `Schedule.union(Schedule.recurs(2), Schedule.recurs(5))` → 6 runs |
| measure runs | `Effect.repeat(effect, schedule)` — 1 initial + recurrences |

Your exercise fixes:

```ts
export const both = Schedule.intersect(Schedule.recurs(2), Schedule.recurs(5));
export const either = Schedule.union(Schedule.recurs(2), Schedule.recurs(5));
```

`countRuns(both)` must return 3; `countRuns(either)` must return 6.

## 6. Trade-off

If you only ever use one `recurs(n)`, you never need intersect/union.

Use combinators when policy is "exponential backoff **and** max 5 attempts **and** max 30 seconds"
— multiple stop conditions composed.

## 7. When plain TypeScript is enough

Single cap `for (let i = 0; i < 5; i++)`. Multiple independent stop rules need schedule algebra.

## 8. Nearest contrast

No dedicated contrast file yet. Closest: [01 · Promise eagerness](../../../course/contrasts/01-promise-eagerness.md)
— composing **policy values** instead of nesting loops.

## 9. Now do the exercise

Open `exercise.ts`. Swap/fix `both` and `either` to use `Schedule.intersect` and `Schedule.union`
correctly. Run tests until `countRuns` matches 3 and 6.
