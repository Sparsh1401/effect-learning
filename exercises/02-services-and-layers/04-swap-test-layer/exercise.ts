import { Context, Effect, Layer, Ref } from "effect";

export class Mailer extends Context.Tag("Mailer")<
  Mailer,
  { readonly send: (to: string, body: string) => Effect.Effect<void> }
>() {}

// A test-only tag exposing the recorded outbox.
export class SentBox extends Context.Tag("SentBox")<
  SentBox,
  Ref.Ref<ReadonlyArray<{ to: string; body: string }>>
>() {}

// TODO: send "Deployment <id> is READY" to `to`.
export const notifyDeploymentReady = (
  to: string,
  id: string,
): Effect.Effect<void, never, Mailer> => Effect.void; // <- fix me (sends nothing)

// TODO: make this Mailer actually record into the SentBox Ref.
// (This stub compiles and provides both tags, but the Mailer ignores its input,
//  so the test stays RED until you wire send -> Ref.update.)
export const TestMailerLive: Layer.Layer<Mailer | SentBox> = Layer.merge(
  Layer.succeed(Mailer, { send: () => Effect.void }),
  Layer.effect(
    SentBox,
    Ref.make<ReadonlyArray<{ to: string; body: string }>>([]),
  ),
); // <- fix me
