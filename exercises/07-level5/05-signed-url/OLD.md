# OLD.md — Signed URL before using Effect

Read this before `exercise.ts`. This exercise is about time-limited, tamper-evident artifact URLs:
verify signature **and** expiry before returning the artifact key.

## 1. The problem

Artifacts must not live at a guessable public path. Signed URLs embed an expiry and a signature over
`key:expiresAt:secret`. A verifier must reject tampered URLs and expired ones.

The questions a caller must know are:

- Does verification check the HMAC **and** `nowMs <= expiresAt`?
- What typed failure means "expired" vs "invalid signature"?
- Can tests advance logical time without sleeping?

Default TypeScript often verifies only the signature and ignores time.

## 2. Default TypeScript solution

This is the normal version most teams write first:

```ts
function verifyArtifactUrl(url: string, nowMs: number, secret: string): string {
  const parsed = new URL(url, "https://vlieger.local");
  const key = decodeURIComponent(parsed.pathname.replace(/^\/artifacts\//, ""));
  const expiresAt = Number(parsed.searchParams.get("expires"));
  const expected = signature(key, expiresAt, secret);
  const actual = parsed.searchParams.get("sig");
  void nowMs; // BUG: expiry never checked
  if (actual !== expected) throw new Error("invalid");
  return key;
}

// URL signed for t=1000, verified at t=999999 — still "works"
```

A replayed or expired link still returns the key if the signature bytes match.

## 3. What breaks

The starter returns:

```ts
Effect.Effect<string, SignatureExpired | InvalidSignature>
```

but the body only compares signatures:

- **Missing expiry check:** `nowMs` is ignored — expired URLs succeed.
- **Wrong error channel:** conflating expiry with bad signature makes alerts and client UX muddy.

Production needs two distinct, typed failures: `SignatureExpired` and `InvalidSignature`.

## 4. Thunk solution by hand

Before Effect, verify in order: parse → expiry → signature:

```ts
type Result<A, E> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: E };

class SignatureExpired { readonly _tag = "SignatureExpired"; }
class InvalidSignature { readonly _tag = "InvalidSignature"; }

const verifyOld = (
  url: string,
  nowMs: number,
  secret: string,
): Result<string, SignatureExpired | InvalidSignature> => {
  const parsed = new URL(url, "https://vlieger.local");
  const key = decodeURIComponent(parsed.pathname.replace(/^\/artifacts\//, ""));
  const expiresAt = Number(parsed.searchParams.get("expires"));
  if (nowMs > expiresAt) {
    return { _tag: "Err", error: new SignatureExpired() };
  }
  const expected = signature(key, expiresAt, secret);
  const actual = parsed.searchParams.get("sig");
  if (actual !== expected) {
    return { _tag: "Err", error: new InvalidSignature() };
  }
  return { _tag: "Ok", value: key };
};
```

Check expiry **before** signature so tests can fail fast on time alone.

## 5. How this maps to Effect

Effect expresses the same branches in the `E` channel:

| Hand-written branch | Real Effect |
| --- | --- |
| `nowMs > expiresAt` | `Effect.fail(new SignatureExpired())` |
| sig mismatch | `Effect.fail(new InvalidSignature())` |
| ok | `Effect.succeed(key)` |
| pure sign helper | stays plain `signArtifactUrl` — no Effect needed |

Your exercise stub:

```ts
export const verifyArtifactUrl = (
  url: string,
  nowMs: number,
  secret: string,
): Effect.Effect<string, SignatureExpired | InvalidSignature> => {
  // ...
  // TODO: reject expired URLs too.
  void nowMs;
  return actual === expected
    ? Effect.succeed(key)
    : Effect.fail(new InvalidSignature());
};
```

Add the expiry guard before the signature comparison. Keep `nowMs` explicit for test clocks.

## 6. Trade-off

Signed URLs add crypto and clock skew handling. For a private bucket with IAM-only access, presigned
S3 URLs or mTLS may be simpler.

Effect here buys typed errors composable with middleware — not magic crypto.

## 7. When plain TypeScript is enough

An internal download endpoint that checks session auth on every request does not need signed URLs.
Plain authorization middleware is enough when there is no CDN edge or shareable link.

## 8. Nearest contrast

Typed expected failures at a security boundary — see
[02-untyped-errors](../../../course/contrasts/02-untyped-errors.md). Chapter:
[07 · Level 5 — Vercel-Grade Reliability & Operations](../../../course/07-level5-vercel-grade.md)
§5 (Signed artifact access).

## 9. Now do the exercise

Open `exercise.ts`. In `verifyArtifactUrl`, reject when `nowMs > expiresAt` with
`SignatureExpired`. Keep `InvalidSignature` for tampered sigs. Fresh URLs verify; expired ones
fail with the right tag.
