# L2·04 · The error-mapper middleware

**Type:** implementation · **Time:** 20 min

Stop copy-pasting status codes into handlers. Implement `toHttp` once: it maps a domain-error
`Effect` to a `{ status, body }` reply.

- success -> `{ status: 200, body }`.
- `ProjectNotFound`/`DeploymentNotFound` -> 404. `InvalidTransition` -> 409. `QuotaExceeded` -> 429.

## Hints

1. `Effect.map` the success to a 200 reply, then `Effect.catchTags({...})` per tag.
2. Each handler returns `Effect.succeed({ status, body: e })`.
3. After handling all tags, `E` is `never` -> the result is `Effect<Reply>`.

## Completion criteria

- [ ] Each tag maps to its code; success -> 200. Tests green.
