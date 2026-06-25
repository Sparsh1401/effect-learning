import { Context, Effect, Layer } from "effect";

export class DbBinding extends Context.Tag("iac/DbBinding")<
  DbBinding,
  { readonly url: string }
>() {}
export class QueueBinding extends Context.Tag("iac/QueueBinding")<
  QueueBinding,
  { readonly url: string }
>() {}
export class BucketBinding extends Context.Tag("iac/BucketBinding")<
  BucketBinding,
  { readonly url: string }
>() {}

export interface Bindings {
  readonly dbUrl: string;
  readonly queueUrl: string;
  readonly bucketUrl: string;
}

export const makeAppLayer = (
  bindings: Bindings,
): Layer.Layer<DbBinding | QueueBinding | BucketBinding> =>
  Layer.mergeAll(
    Layer.succeed(DbBinding, { url: bindings.dbUrl }),
    Layer.succeed(QueueBinding, { url: bindings.queueUrl }),
    Layer.succeed(BucketBinding, { url: "missing" }), // TODO: wire the real bucket binding.
  );

export const describeBindings: Effect.Effect<
  string,
  never,
  DbBinding | QueueBinding | BucketBinding
> = Effect.gen(function* () {
  const db = yield* DbBinding;
  const queue = yield* QueueBinding;
  const bucket = yield* BucketBinding;
  return `${db.url}|${queue.url}|${bucket.url}`;
});
