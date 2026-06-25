# AI·01 · Approval gate

🎯 Dangerous tools must fail with `ApprovalRequired` until an explicit approval token is present.

🛠️ **Do:** require the expected token before running the deploy tool.

💯 **Stretch:** keep approval failure typed so callers must handle it.

## Hints

1. A model asking to deploy is not approval.
2. Missing approval is an expected error in `E`.
3. Check the token before doing the side effect.
4. Return the deployment message only after approval passes.

## 🏁 Gate

- [ ] No token fails.
- [ ] Correct token succeeds.
