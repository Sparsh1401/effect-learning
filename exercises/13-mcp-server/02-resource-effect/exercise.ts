import { Data, Effect } from "effect";

export class ProtocolError extends Data.TaggedError("ProtocolError")<{
  readonly uri: string;
}> {}

export const docs: Readonly<Record<string, string>> = {
  "effect://readme/core": "Effect core docs",
};

export const readResource = (
  uri: string,
): Effect.Effect<string, ProtocolError> =>
  // TODO: fail ProtocolError for missing resources instead of returning undefined.
  Effect.succeed(docs[uri]);
