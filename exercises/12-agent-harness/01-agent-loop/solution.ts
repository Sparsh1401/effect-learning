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
  tools: ToolRegistry,
  messages: ReadonlyArray<Message>,
): Effect.Effect<string> =>
  Effect.gen(function* () {
    const decision = yield* model.decide(messages);
    if (decision.type === "final") return decision.text;
    const output = yield* tools[decision.name].run(decision.input);
    return yield* runAgent(model, tools, [
      ...messages,
      { role: "tool", content: output },
    ]);
  });
