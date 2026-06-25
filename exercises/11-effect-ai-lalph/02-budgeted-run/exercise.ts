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
): Effect.Effect<string, BudgetExceeded> =>
  // TODO: enforce both budgets while looping.
  model.decide.pipe(
    Effect.map((d) => (d.type === "final" ? d.text : "not-budgeted")),
  );
