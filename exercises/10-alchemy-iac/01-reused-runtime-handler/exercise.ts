import { Context, Effect, Layer, ManagedRuntime, Ref } from "effect";

export type Log = Ref.Ref<ReadonlyArray<string>>;

export class InvocationService extends Context.Tag("iac/InvocationService")<
  InvocationService,
  { readonly handle: (event: string) => Effect.Effect<string> }
>() {}

const AppLive = (log: Log): Layer.Layer<InvocationService> =>
  Layer.scoped(
    InvocationService,
    Effect.acquireRelease(
      Ref.update(log, (lines) => [...lines, "build"]).pipe(
        Effect.as(
          InvocationService.of({
            handle: (event) =>
              Ref.update(log, (lines) => [...lines, event]).pipe(
                Effect.as(`ok:${event}`),
              ),
          }),
        ),
      ),
      () => Ref.update(log, (lines) => [...lines, "close"]),
    ),
  );

export const makeHandler = (log: Log) => ({
  handle: (event: string): Promise<string> => {
    // BUG: this rebuilds the runtime for every invocation.
    const runtime = ManagedRuntime.make(AppLive(log));
    return runtime.runPromise(
      Effect.gen(function* () {
        const service = yield* InvocationService;
        return yield* service.handle(event);
      }),
    );
  },
  dispose: () => Promise.resolve(),
});
