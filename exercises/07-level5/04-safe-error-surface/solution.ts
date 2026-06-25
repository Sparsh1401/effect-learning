export interface InternalErrorBody {
  readonly error: "internal";
  readonly traceId: string;
}

export const toPublicError = (
  traceId: string,
  _cause: unknown,
): InternalErrorBody => ({
  error: "internal",
  traceId,
});
