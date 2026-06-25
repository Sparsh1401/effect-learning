import * as crypto from "node:crypto";
import { Data, Effect } from "effect";

export class SignatureExpired extends Data.TaggedError(
  "SignatureExpired",
)<{}> {}
export class InvalidSignature extends Data.TaggedError(
  "InvalidSignature",
)<{}> {}

const signature = (key: string, expiresAt: number, secret: string): string =>
  crypto
    .createHash("sha256")
    .update(`${key}:${expiresAt}:${secret}`)
    .digest("hex");

export const signArtifactUrl = (
  key: string,
  ttlMs: number,
  nowMs: number,
  secret: string,
): string => {
  const expiresAt = nowMs + ttlMs;
  const sig = signature(key, expiresAt, secret);
  return `/artifacts/${encodeURIComponent(key)}?expires=${expiresAt}&sig=${sig}`;
};

export const verifyArtifactUrl = (
  url: string,
  nowMs: number,
  secret: string,
): Effect.Effect<string, SignatureExpired | InvalidSignature> => {
  const parsed = new URL(url, "https://vlieger.local");
  const key = decodeURIComponent(parsed.pathname.replace(/^\/artifacts\//, ""));
  const expiresAt = Number(parsed.searchParams.get("expires"));
  if (!Number.isFinite(expiresAt) || nowMs > expiresAt) {
    return Effect.fail(new SignatureExpired());
  }
  const expected = signature(key, expiresAt, secret);
  const actual = parsed.searchParams.get("sig");
  return actual === expected
    ? Effect.succeed(key)
    : Effect.fail(new InvalidSignature());
};
