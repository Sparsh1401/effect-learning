# OLD.md — Exhausted retries belong in a DLQ

Read this before `exercise.ts`. When retry policy gives up, the failure must be **recorded** for
operators — not silently dropped.

See [06 · Level 4 — Scalable Production Architecture](../../../course/06-level4-scalable.md) §5.

## 1. The problem

Background jobs retry transient failures. After the policy exhausts, someone needs to inspect the
job — alert, replay, or mark it dead.

The starter retries transients but **returns the error without recording it**. Ops has no audit trail.

The questions a maintainer must answer are:

- What was the final error tag after all retries?
- Which job id failed?

Default TypeScript often `console.error`s and moves on.

## 2. Default TypeScript solution

```ts
type JobError = { _tag: "Transient" } | { _tag: "Fatal" };

interface DeadLetterEntry {
  jobId: string;
  finalTag: JobError["_tag"];
}

const dlq: DeadLetterEntry[] = [];

async function processJob(jobId: string, work: () => Promise<void>): Promise<void> {
  let last: JobError | undefined;
  for (let i = 0; i <= 2; i++) {
    try {
      await work();
      return;
    } catch (e) {
      last = e as JobError;
      if (last._tag !== "Transient") throw last;
    }
  }
  throw last; // DLQ never updated
}

processJob("job-1", async () => {
  throw { _tag: "Transient" };
}).catch((e) => console.log("DLQ length:", dlq.length, "error:", e));
```

Output:

```text
DLQ length: 0 error: { _tag: 'Transient' }
```

## 3. What breaks

The job failed after retries, but **`dlq` is empty**. Monitoring cannot see it; replay tools have
nothing to read.

Two production facts are hidden:

- **Failure disappears** after the caller's `catch`.
- **No separation** between "return error to caller" and "record for ops" — easy to forget the second step.

## 4. Thunk solution by hand

After retry exhaustion, append then re-throw:

```ts
async function processJobWithDlq(
  jobId: string,
  work: () => Promise<void>,
  dlq: DeadLetterEntry[],
): Promise<void> {
  try {
    await retryTransient(work, 2);
  } catch (error) {
    const err = error as JobError;
    dlq.push({ jobId, finalTag: err._tag });
    throw err;
  }
}
```

Read it as:

> Record the terminal failure, then propagate it so upstream metrics still see the error.

## 5. How this maps to Effect

| Hand-written DLQ | Real Effect |
| --- | --- |
| `try/catch` after loop | `Effect.catchAll` after `Effect.retry` |
| `dlq.push(...)` | `Ref.update(dlq, (es) => [...es, entry])` |
| re-throw | `Effect.zipRight(Effect.fail(error))` |

Your exercise:

```ts
Effect.retry(work, { times: 2, while: (e) => e._tag === "Transient" }).pipe(
  Effect.catchAll((error) =>
    Ref.update(dlq, (entries) => [...entries, { jobId, finalTag: error._tag }]).pipe(
      Effect.zipRight(Effect.fail(error)),
    ),
  ),
);
```

Retry handles transients; `catchAll` sees the **final** failure after exhaustion; DLQ append
happens once; caller still gets the typed error.

## 6. Trade-off

For a cron job that logs one line on failure, a DLQ is overkill.

Use a DLQ when:

- Jobs are queued and processed asynchronously.
- Operators need inspect/replay without reading raw logs.
- Retry policy and recording must stay in sync.

## 7. When plain TypeScript is enough

A synchronous admin script that throws on failure. A job worker processing thousands of builds
needs dead-letter persistence.

## 8. Nearest contrast

[02 · Untyped errors](../../../course/contrasts/02-untyped-errors.md) — losing failure information;
here the failure is typed but was not **persisted** until you wire the DLQ.

## 9. Now do the exercise

Open `exercise.ts`. Keep the transient retry policy, then use `Effect.catchAll` to append
`{ jobId, finalTag }` to the DLQ before failing with the original error.
