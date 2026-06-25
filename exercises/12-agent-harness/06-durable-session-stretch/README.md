# A·06 · Durable session stretch

🎯 Resuming an agent should not repeat tool calls already persisted in the session log.

🛠️ **Do:** load stored events first and pass them to the model; only call tools for new tool decisions.

💯 **Stretch:** save both tool-call and tool-result events when executing a new tool.

## Hints

1. Durable agents are event-sourced: load history, decide next step, append new events.
2. If history already contains a tool result, the model can finalize from that observation.
3. Tool handlers should not run again for persisted results.
4. Save new tool calls before/with their result so crash recovery can resume safely.

## 🏁 Gate

- [ ] Resume from persisted tool result returns final text.
- [ ] Tool call count remains zero.
