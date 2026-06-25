export interface InternalErrorBody {
  readonly error: "internal";
  readonly traceId: string;
}

export const toPublicError = (
  traceId: string,
  cause: unknown,
): InternalErrorBody & { readonly detail?: string } => ({
  error: "internal",
  traceId,
  // BUG: public bodies must not leak internal messages.
  detail: String(cause),
});
