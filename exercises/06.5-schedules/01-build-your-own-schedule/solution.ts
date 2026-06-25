export type Decision<Out> =
  | { readonly _tag: "Continue"; readonly delay: number; readonly output: Out }
  | { readonly _tag: "Stop" };

export type Schedule<In, Out> = {
  readonly step: (input: In, attempt: number) => Decision<Out>;
};

export const recurs = (n: number): Schedule<unknown, number> => ({
  step: (_input, attempt) =>
    attempt >= n
      ? { _tag: "Stop" }
      : { _tag: "Continue", delay: 0, output: attempt },
});

export const spaced = (ms: number): Schedule<unknown, number> => ({
  step: (_input, attempt) => ({ _tag: "Continue", delay: ms, output: attempt }),
});

export const compose = <In, Mid, Out>(
  left: Schedule<In, Mid>,
  right: Schedule<Mid, Out>,
): Schedule<In, Out> => ({
  step: (input, attempt) => {
    const d = left.step(input, attempt);
    if (d._tag === "Stop") return { _tag: "Stop" };
    return right.step(d.output, attempt);
  },
});
