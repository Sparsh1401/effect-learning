# OLD.md — Safe error surface before using Effect

Read this before `exercise.ts`. This exercise is about the **public** JSON body when something
goes wrong internally — users get a trace id; operators get the full cause in logs.

## 1. The problem

A request hits a defect: database timeout, null pointer, misconfigured secret. The HTTP layer must
respond with a safe body. Users need `{ error: "internal", traceId }` to open a support ticket.
They must **not** see SQL, stack traces, or file paths.

The questions a maintainer must answer are:

- Does the public mapper ever serialize the internal `cause`?
- Is the trace id the join key to logs/traces?
- Can tests prove a scary internal message never appears in the response?

Default TypeScript often stringifies whatever was caught.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
interface InternalErrorBody {
  readonly error: "internal";
  readonly traceId: string;
}

function toPublicError(
  traceId: string,
  cause: unknown,
): InternalErrorBody & { readonly detail?: string } {
  return {
    error: "internal",
    traceId,
    // BUG: leaks internal messages to clients.
    detail: String(cause),
  };
}

const scary = new Error("SELECT * FROM users WHERE password = 'leaked'");
console.log(toPublicError("trace-abc", scary));
```

Expected output:

```text
{
  error: 'internal',
  traceId: 'trace-abc',
  detail: "Error: SELECT * FROM users WHERE password = 'leaked'"
}
```

The client sees the SQL fragment. That is a production incident.

## 3. What breaks

The signature promises a safe body, but the implementation adds `detail: String(cause)`.

Two production facts are violated:

- **Information disclosure:** `Error.message`, stacks, and nested causes become public.
- **False contract:** operators assume `traceId` is enough for users; the body still exposes internals.

Support gets the trace id; attackers get the defect text in the same payload.

## 4. Thunk solution by hand

Before Effect (or beside it), split **public mapping** from **internal logging**:

```ts
interface PublicErrorBody {
  readonly error: "internal";
  readonly traceId: string;
}

const toPublicErrorOld = (traceId: string, _cause: unknown): PublicErrorBody => ({
  error: "internal",
  traceId,
  // cause is intentionally ignored here — log it elsewhere with the same traceId
});

const logInternal = (traceId: string, cause: unknown): void => {
  console.error("[internal]", traceId, cause);
};

const scary = new Error("SELECT * FROM users WHERE password = 'leaked'");
const body = toPublicErrorOld("trace-abc", scary);
logInternal("trace-abc", scary);
console.log(body);
console.log("detail" in body ? body : "no detail field");
```

Expected output:

```text
{ error: 'internal', traceId: 'trace-abc' }
no detail field
[internal] trace-abc Error: SELECT * FROM users WHERE password = 'leaked'
```

Public and internal paths diverge. Same trace id joins them.

## 5. How this maps to Effect

This exercise is plain TypeScript at the HTTP boundary, but it sits in the same architecture Effect
apps use:

| Boundary concern | Effect ecosystem |
| --- | --- |
| ignore `cause` in public mapper | `toPublicError(traceId, cause)` drops `detail` |
| full `Cause` for operators | `Effect.logError` / tracing with same `traceId` |
| defect vs expected failure | expected → domain error body; defect → `"internal"` |
| test scary strings | assert public JSON has no `detail` substring |

Your exercise exposes the bug directly:

```ts
export const toPublicError = (
  traceId: string,
  cause: unknown,
): InternalErrorBody & { readonly detail?: string } => ({
  error: "internal",
  traceId,
  // BUG: public bodies must not leak internal messages.
  detail: String(cause),
});
```

Remove `detail` from the public return. Keep `cause` available only to internal logging outside
this function.

## 6. Trade-off

Stripping all detail from 4xx/5xx responses makes client debugging harder — that is intentional
for 500/defect paths. Domain errors (`Forbidden`, `NotFound`) still get safe, typed public bodies.

Logging the full cause server-side adds ops burden but is non-negotiable for incidents.

## 7. When plain TypeScript is enough

An internal admin API behind VPN where every consumer is an engineer *might* return stack traces in
dev. Production user-facing routes should never stringify `cause` — Effect or not.

## 8. Nearest contrast

Defects vs expected failures — see
[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md). The public/internal split is
part of Level 5 operability; chapter:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§4 (safe public response and detailed internal diagnostic).

## 9. Now do the exercise

Open `exercise.ts`. Change `toPublicError` to return only `{ error: "internal", traceId }`. Do
not include `detail` or `String(cause)`. Tests use a scary internal string — it must not appear
in the public JSON.
