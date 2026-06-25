export type Decision<Out> =
  | { readonly _tag: "Continue"; readonly delay: number; readonly output: Out }
  | { readonly _tag: "Stop" };

export type Schedule<In, Out> = {
  readonly step: (input: In, attempt: number) => Decision<Out>;
};

// TODO: stop once attempt >= n, else Continue with delay 0 and output = attempt.
export const recurs = (n: number): Schedule<unknown, number> => ({
  step: () => ({ _tag: "Stop" }), // <- fix me
});

// TODO: always Continue with delay = ms, output = attempt.
export const spaced = (ms: number): Schedule<unknown, number> => ({
  step: (_input, attempt) => ({ _tag: "Continue", delay: 0, output: attempt }), // <- fix me
});

// TODO: run left; if Stop -> Stop; else feed output into right.
export const compose = <In, Mid, Out>(
  left: Schedule<In, Mid>,
  right: Schedule<Mid, Out>,
): Schedule<In, Out> => ({
  step: (input, attempt) => right.step(input as unknown as Mid, attempt), // <- fix me
});
