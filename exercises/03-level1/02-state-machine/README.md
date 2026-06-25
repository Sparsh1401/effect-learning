# L1·02 · The deployment state machine

**Type:** implementation · **Time:** 30 min

Encode the legal transitions and make illegal ones a _typed failure_, not a silent mutation.

Legal edges: `QUEUED->BUILDING`, `BUILDING->READY`, `BUILDING->FAILED`. Everything else illegal.

- `InvalidTransition` tagged error carrying `from` and `to`.
- `transition(deployment, to)` -> `Effect<Deployment, InvalidTransition>`; returns a NEW object
  on a legal edge (immutable), fails otherwise.

## Staged hints

1. **Directional:** a lookup table `Record<Status, Status[]>` of allowed targets.
2. **API:** `Effect.succeed({ ...d, status: to })` vs `Effect.fail(new InvalidTransition(...))`.
3. **Partial:** `allowed[d.status].includes(to) ? succeed : fail`.
4. Never mutate `deployment` — spread into a new object.

## Completion criteria

- [ ] Every legal edge succeeds and returns a new object (input unchanged).
- [ ] Every illegal edge fails `InvalidTransition`. Tests green.
