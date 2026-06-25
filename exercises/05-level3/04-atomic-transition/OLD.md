# OLD.md — Atomic transition before using Effect

Read this before `exercise.ts`. `finishBuild` must apply status, logs, and artifact together. If an
external commit step fails, the record must roll back to its previous shape — no half-built row.

## 1. The problem

`finishBuild(logs, artifactPath, commit)` should:

1. Run a fallible external `commit` (simulating a DB transaction or object-store write).
2. On success: set `status: "READY"`, attach logs and artifact in one write.
3. On failure: leave the deployment **unchanged** (deep-equal to before).

The starter mutates field-by-field, runs `commit` in the middle, and leaves a corrupted record when
commit fails.

The questions a caller must know are:

- Is the transition all-or-nothing?
- What does the row look like if commit throws?

Default TypeScript often updates properties incrementally.

## 2. Default TypeScript solution

A fair, common starting point — multiple assignments then async commit:

```ts
type Status = "QUEUED" | "BUILDING" | "READY" | "FAILED";

interface Deployment {
  status: Status;
  logs: ReadonlyArray<string>;
  artifactPath: string | null;
}

class CommitFailed extends Error {
  readonly _tag = "CommitFailed";
}

async function finishBuild(
  dep: Deployment,
  logs: ReadonlyArray<string>,
  artifactPath: string,
  commit: () => Promise<void>,
): Promise<Deployment> {
  dep.status = "BUILDING";
  dep.logs = logs;
  await commit(); // may throw CommitFailed
  dep.status = "READY";
  dep.artifactPath = artifactPath;
  return dep;
}

const dep: Deployment = { status: "QUEUED", logs: [], artifactPath: null };

finishBuild(dep, ["line"], "/out/app.tgz", () => Promise.reject(new CommitFailed()))
  .catch(() => {})
  .finally(() => console.log("after fail:", dep));
```

Expected output (buggy):

```text
after fail: { status: 'BUILDING', logs: ['line'], artifactPath: null }
```

Commit failed but the row already shows `BUILDING` and new logs — half-applied state.

## 3. What breaks

The signature implies a terminal `Deployment`. In practice:

- **Partial mutation:** Fields update before commit succeeds. Failure leaves inconsistent data.
- **No rollback story:** Nothing restores the previous snapshot automatically.
- **Multiple writes:** Each property assignment is a separate observable state. Readers can see
  intermediate garbage.

So the type says "finish build," but failure means "corrupt the row." UIs polling status see
`BUILDING` with logs but no artifact — an invalid combination.

## 4. Thunk solution by hand

Before Effect, build the next record purely, commit first, then write once:

```ts
async function finishBuildOld(
  current: Deployment,
  logs: ReadonlyArray<string>,
  artifactPath: string,
  commit: () => Promise<void>,
): Promise<Deployment> {
  const next: Deployment = {
    ...current,
    status: "READY",
    logs,
    artifactPath,
  };
  await commit(); // if this throws, we never assign `next` anywhere
  return next;
}

// caller replaces stored value in one assignment:
// store.set(id, await finishBuildOld(...))
```

Read it as:

> Compute the full end state in memory. Prove external commit. Only then publish.

For in-memory `Ref`, that publish is a single `Ref.set`.

## 5. How this maps to Effect

Effect sequences the fallible commit before one atomic `Ref.set`:

| Hand-written transaction | Real Effect |
| --- | --- |
| mutate fields in place | several `Ref.update` — **broken** |
| build `next` purely | `{ ...d, status: "READY", logs, artifactPath }` |
| `await commit()` first | `yield* commit` before any write |
| single publish | `Ref.set(ref, next)` |
| `CommitFailed` propagates | `Effect.Effect<void, CommitFailed>` — failure skips set |

Your exercise drills these directly:

```ts
const finishBuild = (
  logs: ReadonlyArray<string>,
  artifactPath: string,
  commit: Effect.Effect<void, CommitFailed>,
): Effect.Effect<void, CommitFailed> =>
  Effect.gen(function* () {
    const current = yield* Ref.get(ref);
    const next: Deployment = {
      ...current,
      status: "READY",
      logs,
      artifactPath,
    };
    yield* commit;
    yield* Ref.set(ref, next);
  });
```

If `commit` fails, `Ref.set` never runs — the ref still holds `current`. One write on success gives
you rollback-for-free without a transaction log.

## 6. Trade-off

Real databases use `BEGIN ... COMMIT` with row-level locking. In-memory refs simulate the pattern
with commit-then-set.

Use this pattern when:

- External side effects must succeed before local state reflects them (or vice versa — pick one
  ordering and document it; this exercise commits *before* local publish).
- Partial field updates are visible to other readers.
- You need failure to leave state deep-equal to the original.

## 7. When plain TypeScript is enough

If the deployment object is local to one function and never observed until the function returns,
building `next` and returning it without intermediate mutation is enough — no `Ref` required.

## 8. Nearest contrast

[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md) — `CommitFailed` is an
expected failure in `E`; callers can handle it. Half-applied state is the silent bug when failure
is not modeled as "nothing changed."

[04-resource-cleanup](../../../course/contrasts/04-resource-cleanup.md) — interruption mid-update
is the async cousin of this problem; a single atomic write after fallible work is the same
all-or-nothing instinct as `Scope` finalizers.

## 9. Now do the exercise

Open `exercise.ts` and rewrite `finishBuild`:

- Read current state; build full `next` record purely.
- Run `yield* commit` **before** writing.
- Publish with one `Ref.set(ref, next)` — no field-by-field updates.
- Verify: success → READY + logs + artifact; commit failure → record unchanged. Tests green.
