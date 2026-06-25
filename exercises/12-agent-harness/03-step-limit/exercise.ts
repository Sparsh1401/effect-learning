import { Data, Effect } from "effect";

export class StepLimitReached extends Data.TaggedError("StepLimitReached")<{
  readonly maxSteps: number;
}> {}

export type Decision =
  | { readonly type: "continue" }
  | { readonly type: "final"; readonly text: string };
export interface Model {
  readonly decide: Effect.Effect<Decision>;
}

export const runAgent = (
  model: Model,
  _maxSteps: number,
): Effect.Effect<string, StepLimitReached> =>
  // TODO: loop and fail when maxSteps is exhausted.
  model.decide.pipe(
    Effect.map((d) => (d.type === "final" ? d.text : "not-limited")),
  );
