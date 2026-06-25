export type Case = { readonly input: string; readonly expected: string };
export type Scorer = (output: string, expected: string) => number;
export type Agent = (input: string) => string;

export const runEval = (
  dataset: ReadonlyArray<Case>,
  agent: Agent,
  scorer: Scorer,
): { results: ReadonlyArray<{ case: Case; score: number }>; avg: number } => {
  const results = dataset.map((c) => ({
    case: c,
    score: scorer(agent(c.input), c.expected),
  }));
  const avg = results.reduce((s, r) => s + r.score, 0) / results.length;
  return { results, avg };
};
