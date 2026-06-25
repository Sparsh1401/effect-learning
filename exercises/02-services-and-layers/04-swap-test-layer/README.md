# 04 · Swap a fake layer for tests

**Type:** implementation · **Time:** 25 min

The payoff of ports/adapters: test business logic with **zero real IO** by providing a fake
layer. You're given a `Mailer` port and business logic `notifyDeploymentReady`. Implement a
`TestMailerLive` layer that records sent mail into a `Ref`, plus an accessor to read it, so the
test can assert what _would_ have been sent.

Read [`OLD.md`](./OLD.md) first. It shows module monkey-patching, the hand-written environment fake,
and how that maps to a typed fake `Layer` recording into `SentBox`.

- `Mailer` shape `{ send: (to: string, body: string) => Effect<void> }`.
- `notifyDeploymentReady(to, id)` — sends `"Deployment <id> is READY"`.
- `TestMailerLive` — records sends; expose the recorded list (use a second tag `SentBox`).

## Staged hints

1. **Directional:** the fake is just another `Layer` writing to a `Ref` instead of SMTP.
2. **API:** allocate the `Ref` in a `Layer.effect`/`Layer.scoped`; provide both `Mailer` and a
   `SentBox` tag exposing the `Ref` (use `Layer.merge` or build both from one effect).
3. **Partial:** `Layer.effect(SentBox, Ref.make<...>([]))` then a `Mailer` layer that reads `SentBox`.
4. Simpler: make `SentBox` hold the `Ref`, and `Mailer` depend on it.

## Completion criteria

- [ ] `notifyDeploymentReady` has `R = Mailer` only.
- [ ] Test asserts the recorded message without any real IO. Green.
