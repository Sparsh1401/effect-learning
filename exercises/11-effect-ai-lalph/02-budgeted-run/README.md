# AI·02 · Budgeted run

🎯 Agent loops need token and step budgets, not only a happy-path final answer.

🛠️ **Do:** fail with `BudgetExceeded` when either budget is exhausted.

💯 **Stretch:** charge tokens for both `continue` and `final` decisions.

## Hints

1. Track remaining steps and remaining tokens together.
2. Ask the model only when both budgets are positive.
3. Subtract each decision's `tokenCost`.
4. A runaway model should fail as data, not loop forever.

## 🏁 Gate

- [ ] A model that spends too many tokens fails with `BudgetExceeded`.
