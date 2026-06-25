# L1·04 · The build workflow (record, don't crash)

**Type:** implementation · **Time:** 40 min

Tie it together. `runBuild` moves a deployment `QUEUED -> BUILDING`, runs a (provided) builder,
and persists the terminal state. Crucially: a build **failure is data**, not a crashed
workflow — on failure you persist `FAILED` with the logs; you never let `BuildFailed` escape.

- `runBuild(deployment, builder)` -> `Effect<Deployment>` (note: `E = never` — it always
  resolves to a terminal deployment).
- Use the `transition` from L1.02 (re-exported here) and `Effect.either` to branch on the build.

## Staged hints

1. **Directional:** transition to BUILDING, run builder under `Effect.either`, branch to READY/FAILED.
2. **API:** `Effect.either(builder.run(d))`, `Either.isRight`, `transition(...).pipe(Effect.orDie)`
   (a transition from BUILDING is always legal here, so an illegal one would be a bug -> defect).
3. **Partial:** `const result = yield* Effect.either(builder.run(building)); const final = Either.isRight(result) ? ...READY... : ...FAILED...`.
4. Why `orDie` on transition? Because at this point an InvalidTransition is impossible unless
   the machine is broken — that's a defect, not an expected failure.

## Completion criteria

- [ ] Success -> READY with artifact + logs; failure -> FAILED with logs; `runBuild` never fails.
- [ ] Tests green for both builder outcomes.
