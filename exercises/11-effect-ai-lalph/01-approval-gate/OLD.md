# OLD.md — Approval gate

Read this before `exercise.ts`. Dangerous AI tools must fail with a typed `ApprovalRequired` error until an explicit approval token is present.

## 1. The problem

A model can ask to deploy, but asking is not approval. `deployTool` currently succeeds even when `approvalToken` is null, hiding a safety gate in the success path.

The questions a caller must know:

- What happens when approval is missing?
- Is failure typed so callers must handle it?
- When is the side effect allowed to run?

## 2. Default TypeScript solution

```ts
class ApprovalRequired extends Error {
  constructor(readonly action: string) { super("approval required"); }
}

function deployTool(deploymentId: string, approvalToken: string | null): string {
  // no gate — always "deploys"
  return `deployed:${deploymentId}:${approvalToken ?? "none"}`;
}

console.log(deployTool("d1", null));
```

Expected output:

```text
deployed:d1:none
```

## 3. What breaks

The signature `(deploymentId, token) => string` hides that deployment without approval is an expected failure, not a success with `"none"`. Callers cannot distinguish approved deploys from unauthorized ones from the type alone.

## 4. Thunk solution by hand

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

class ApprovalRequired { readonly _tag = "ApprovalRequired"; constructor(readonly action: string) {} }

const deployOld = (id: string, token: string | null): Result<string, ApprovalRequired> =>
  token === "approved"
    ? { _tag: "Ok", value: `deployed:${id}:${token}` }
    : { _tag: "Err", error: new ApprovalRequired("deploy") };
```

## 5. How this maps to Effect

| Hand-written thunk | Real Effect |
| --- | --- |
| `Result<string, ApprovalRequired>` | `Effect.Effect<string, ApprovalRequired>` |
| `{ _tag: "Err", error }` | `Effect.fail(new ApprovalRequired(...))` |
| check before side effect | `Effect.gen` with early `fail` |

See [11 — Effect × AI](../../../course/11-effect-ai-and-lalph.md) for human-in-the-loop gates in autonomous workflows.

## 6. Trade-off

A simple `if (!token) throw` works in a script. Use typed `ApprovalRequired` when orchestrators must handle approval as data, not catch generic errors.

## 7. When plain TypeScript is enough

Internal admin tools behind auth where every call is pre-approved can skip a token gate.

## 8. Course chapters

- [11 — Effect × AI and Lalph](../../../course/11-effect-ai-and-lalph.md) — approval gates and safe tool execution.
- [12 — Agent harness](../../../course/12-capstone-agent-harness.md) — tool validation and registry boundaries.

## 9. Now do the exercise

Open `exercise.ts`. Require token `"approved"` before returning the deployment message; otherwise fail with `ApprovalRequired`.
