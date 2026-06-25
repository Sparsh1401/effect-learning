import { Data, Effect } from "effect";

export class Transient extends Data.TaggedError("Transient")<{
  readonly attempt: number;
}> {}
export class Fatal extends Data.TaggedError("Fatal")<{
  readonly reason: string;
}> {}

// Provided. n<0 -> Fatal, n is even -> Transient, else success.
export const risky = (n: number): Effect.Effect<number, Transient | Fatal> =>
  n < 0
    ? Effect.fail(new Fatal({ reason: "negative" }))
    : n % 2 === 0
      ? Effect.fail(new Transient({ attempt: 1 }))
      : Effect.succeed(n);

export const handle = (n: number): Effect.Effect<string, Fatal> => {
  return risky(n).pipe(
    Effect.map((value) => `ok:${value}`),
    Effect.catchTag("Transient", () => Effect.succeed("recovered")),
  );
};
