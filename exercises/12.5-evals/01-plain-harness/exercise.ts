export type Case = { readonly input: string; readonly expected: string };
export type Scorer = (output: string, expected: string) => number;
export type Agent = (input: string) => string;

// TODO: run the agent on each case, score it, average the scores.
export const runEval = (
  dataset: ReadonlyArray<Case>,
  agent: Agent,
  scorer: Scorer,
): { results: ReadonlyArray<{ case: Case; score: number }>; avg: number } => {
  return { results: [], avg: 0 }; // <- fix me
};
