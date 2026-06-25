import { Effect } from "effect";

export type Transport = "stdio" | "http";
export type Toolkit = Readonly<
  Record<string, (input: string) => Effect.Effect<string>>
>;

export const makeServer = (toolkit: Toolkit, _transport: Transport) => ({
  call: (toolName: string, input: string): Effect.Effect<string> =>
    toolkit[toolName](input),
});
