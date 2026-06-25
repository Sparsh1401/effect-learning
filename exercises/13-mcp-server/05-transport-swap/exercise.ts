import { Effect } from "effect";

export type Transport = "stdio" | "http";
export type Toolkit = Readonly<
  Record<string, (input: string) => Effect.Effect<string>>
>;

export const makeServer = (toolkit: Toolkit, transport: Transport) => ({
  call: (toolName: string, input: string): Effect.Effect<string> =>
    toolkit[toolName](input).pipe(
      // BUG: transport should not change handler semantics.
      Effect.map((out) => (transport === "http" ? `http:${out}` : out)),
    ),
});
