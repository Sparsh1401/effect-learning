import { Data, Effect } from "effect";

export class ToolError extends Data.TaggedError("ToolError")<{
  readonly message: string;
}> {}

export interface Tool<I> {
  readonly validate: (input: unknown) => input is I;
  readonly run: (input: I) => Effect.Effect<string, ToolError>;
}

export const makeToolRegistry = (
  tools: Readonly<Record<string, Tool<any>>>,
) => ({
  call: (name: string, input: unknown): Effect.Effect<string, ToolError> => {
    const tool = tools[name];
    if (!tool)
      return Effect.fail(new ToolError({ message: `unknown tool: ${name}` }));
    // TODO: validate before running.
    return tool.run(input);
  },
});
