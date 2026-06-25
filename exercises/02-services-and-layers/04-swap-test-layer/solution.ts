import { Context, Effect, Layer, Ref } from "effect";

export class Mailer extends Context.Tag("Mailer")<
  Mailer,
  { readonly send: (to: string, body: string) => Effect.Effect<void> }
>() {}
export class SentBox extends Context.Tag("SentBox")<
  SentBox,
  Ref.Ref<ReadonlyArray<{ to: string; body: string }>>
>() {}

export const notifyDeploymentReady = (
  to: string,
  id: string,
): Effect.Effect<void, never, Mailer> =>
  Effect.gen(function* () {
    const mailer = yield* Mailer;
    yield* mailer.send(to, `Deployment ${id} is READY`);
  });

const SentBoxLive = Layer.effect(
  SentBox,
  Ref.make<ReadonlyArray<{ to: string; body: string }>>([]),
);

const MailerFromBox = Layer.effect(
  Mailer,
  Effect.gen(function* () {
    const box = yield* SentBox;
    return Mailer.of({
      send: (to, body) => Ref.update(box, (xs) => [...xs, { to, body }]),
    });
  }),
);

export const TestMailerLive: Layer.Layer<Mailer | SentBox> = MailerFromBox.pipe(
  Layer.provideMerge(SentBoxLive),
);
