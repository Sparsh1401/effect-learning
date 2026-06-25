# IaC·02 · Resource finalize

🎯 Infrastructure state reconciliation destroys resources removed from the declaration.

🛠️ **Do:** compare the currently active resource set with the next declared set and record destroyed resources.

💯 **Stretch:** make repeated reconciliation idempotent.

## Hints

1. Keep `active` and `destroyed` in one `Ref`.
2. Added resources are `next - active`.
3. Removed resources are `active - next`.
4. Finalization is the IaC analogue of `Scope` release.

## 🏁 Gate

- [ ] Removing `old` records it as destroyed.
- [ ] Newly declared resources remain active.
