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

export const runSubagent = (
  model: Model,
  maxSteps: number,
): Effect.Effect<string, StepLimitReached> => {
  const loop = (remaining: number): Effect.Effect<string, StepLimitReached> =>
    remaining <= 0
      ? Effect.fail(new StepLimitReached({ maxSteps }))
      : model.decide.pipe(
          Effect.flatMap((decision) =>
            decision.type === "final"
              ? Effect.succeed(decision.text)
              : loop(remaining - 1),
          ),
        );
  return loop(maxSteps);
};

export const delegateTool = (
  parentRemainingSteps: number,
  subagentMaxSteps: number,
  subagent: Model,
): Effect.Effect<string, StepLimitReached> =>
  parentRemainingSteps <= 0
    ? Effect.fail(new StepLimitReached({ maxSteps: parentRemainingSteps }))
    : runSubagent(subagent, parentRemainingSteps); // BUG: should use subagentMaxSteps.
