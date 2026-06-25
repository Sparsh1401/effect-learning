# A·05 · Subagent

🎯 A parent agent can delegate to a subagent with an independent step budget.

🛠️ **Do:** run the subagent with `subagentMaxSteps`, not the parent's remaining budget.

💯 **Stretch:** prove a parent with one remaining step can delegate to a subagent that needs two steps.

## Hints

1. Reuse the step-limit loop.
2. Parent budget controls whether delegation may start.
3. Subagent budget controls the delegated loop.
4. Budget isolation prevents parent loops from starving child work.

## 🏁 Gate

- [ ] Parent budget `1`, subagent budget `2`, subagent finalizes successfully.
