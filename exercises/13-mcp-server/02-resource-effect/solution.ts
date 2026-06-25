import { Data, Effect } from "effect";

export class ProtocolError extends Data.TaggedError("ProtocolError")<{
  readonly uri: string;
}> {}

export const docs: Readonly<Record<string, string>> = {
  "effect://readme/core": "Effect core docs",
};

export const readResource = (
  uri: string,
): Effect.Effect<string, ProtocolError> => {
  const content = docs[uri];
  return content === undefined
    ? Effect.fail(new ProtocolError({ uri }))
    : Effect.succeed(content);
};
