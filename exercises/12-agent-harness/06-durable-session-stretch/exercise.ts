import { Effect } from "effect";

export type SessionEvent =
  | { readonly type: "toolCall"; readonly name: string; readonly input: string }
  | {
      readonly type: "toolResult";
      readonly name: string;
      readonly output: string;
    }
  | { readonly type: "final"; readonly text: string };

export type Decision =
  | { readonly type: "tool"; readonly name: string; readonly input: string }
  | { readonly type: "final"; readonly text: string };

export interface SessionStore {
  readonly load: (id: string) => Effect.Effect<ReadonlyArray<SessionEvent>>;
  readonly save: (
    id: string,
    events: ReadonlyArray<SessionEvent>,
  ) => Effect.Effect<void>;
}

export interface Model {
  readonly decide: (
    history: ReadonlyArray<SessionEvent>,
  ) => Effect.Effect<Decision>;
}

export type Tools = Readonly<
  Record<string, (input: string) => Effect.Effect<string>>
>;

export const resumeAgent = (
  sessionId: string,
  store: SessionStore,
  model: Model,
  tools: Tools,
): Effect.Effect<string> =>
  Effect.gen(function* () {
    // BUG: starts from empty history, so persisted tool results are ignored.
    const decision = yield* model.decide([]);
    if (decision.type === "final") return decision.text;
    const output = yield* tools[decision.name](decision.input);
    yield* store.save(sessionId, [
      { type: "toolCall", name: decision.name, input: decision.input },
      { type: "toolResult", name: decision.name, output },
    ]);
    return output;
  });
