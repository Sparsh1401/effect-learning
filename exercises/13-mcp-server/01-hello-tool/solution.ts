import { Data, Effect } from "effect";

export class ProtocolError extends Data.TaggedError("ProtocolError")<{
  readonly message: string;
}> {}

interface AddInput {
  readonly a: number;
  readonly b: number;
}

const isAddInput = (input: unknown): input is AddInput =>
  typeof input === "object" &&
  input !== null &&
  typeof (input as { a?: unknown }).a === "number" &&
  typeof (input as { b?: unknown }).b === "number";

export const addTool = (
  input: unknown,
): Effect.Effect<number, ProtocolError> =>
  isAddInput(input)
    ? Effect.succeed(input.a + input.b)
    : Effect.fail(new ProtocolError({ message: "invalid add input" }));

export { isAddInput };
