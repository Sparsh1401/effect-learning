import { Data, Effect } from "effect";

export class BudgetExceeded extends Data.TaggedError("BudgetExceeded")<{
  readonly reason: "steps" | "tokens";
}> {}

export type Decision =
  | { readonly type: "continue"; readonly tokenCost: number }
  | {
      readonly type: "final";
      readonly text: string;
      readonly tokenCost: number;
    };

export interface Model {
  readonly decide: Effect.Effect<Decision>;
}

export const runBudgeted = (
  model: Model,
  maxSteps: number,
  maxTokens: number,
): Effect.Effect<string, BudgetExceeded> => {
  const loop = (
    stepsLeft: number,
    tokensLeft: number,
  ): Effect.Effect<string, BudgetExceeded> => {
    if (stepsLeft <= 0)
      return Effect.fail(new BudgetExceeded({ reason: "steps" }));
    if (tokensLeft <= 0)
      return Effect.fail(new BudgetExceeded({ reason: "tokens" }));
    return model.decide.pipe(
      Effect.flatMap((decision) => {
        const nextTokens = tokensLeft - decision.tokenCost;
        if (nextTokens < 0)
          return Effect.fail(new BudgetExceeded({ reason: "tokens" }));
        return decision.type === "final"
          ? Effect.succeed(decision.text)
          : loop(stepsLeft - 1, nextTokens);
      }),
    );
  };
  return loop(maxSteps, maxTokens);
};
