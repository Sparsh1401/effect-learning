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

export const addTool = (input: unknown): Effect.Effect<number, ProtocolError> =>
  // TODO: validate before reading input.
  Effect.succeed((input as AddInput).a + (input as AddInput).b);

export { isAddInput };
