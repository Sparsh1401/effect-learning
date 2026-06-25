# A·02 · Tool validation

🎯 Tool calls should fail as typed data when the model provides malformed input.

🛠️ **Do:** validate `unknown` input before calling the tool implementation.

💯 **Stretch:** distinguish unknown tool names from invalid input.

## Hints

1. Keep tool input as `unknown` at the registry boundary.
2. A tool owns its own validator.
3. Failed validation returns `ToolError`, not a thrown exception.
4. Only call `run` after validation succeeds.

## 🏁 Gate

- [ ] Valid input runs.
- [ ] Invalid input fails with `ToolError`.
