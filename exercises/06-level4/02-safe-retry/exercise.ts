import { Data, Effect } from "effect";

export class StorageTransient extends Data.TaggedError(
  "StorageTransient",
)<{}> {}
export class Unauthorized extends Data.TaggedError("Unauthorized")<{}> {}
export class QuotaExceeded extends Data.TaggedError("QuotaExceeded")<{}> {}

export type UploadError = StorageTransient | Unauthorized | QuotaExceeded;

export const retryUpload = <A>(
  upload: Effect.Effect<A, UploadError>,
): Effect.Effect<A, UploadError> =>
  // BUG: this retries every expected failure, including Unauthorized.
  Effect.retry(upload, { times: 4 });
