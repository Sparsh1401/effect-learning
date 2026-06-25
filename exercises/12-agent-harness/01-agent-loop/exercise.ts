import { Effect } from "effect";

export interface Message {
  readonly role: "user" | "tool";
  readonly content: string;
}

export type Decision =
  | { readonly type: "tool"; readonly name: string; readonly input: string }
  | { readonly type: "final"; readonly text: string };

export interface Model {
  readonly decide: (
    messages: ReadonlyArray<Message>,
  ) => Effect.Effect<Decision>;
}

export interface Tool {
  readonly run: (input: string) => Effect.Effect<string>;
}

export type ToolRegistry = Readonly<Record<string, Tool>>;

export const runAgent = (
  model: Model,
  _tools: ToolRegistry,
  messages: ReadonlyArray<Message>,
): Effect.Effect<string> =>
  // TODO: if the model asks for a tool, run it and continue with the observation.
  model
    .decide(messages)
    .pipe(
      Effect.map((decision) =>
        decision.type === "final" ? decision.text : "tool-not-run",
      ),
    );
