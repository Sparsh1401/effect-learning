# AI·03 · Deferred handoff

🎯 Reproduce Lalph's `chooseTask`: a tool completes a `Deferred`, and the orchestrator awaits it.

🛠️ **Do:** fork the agent and await the deferred chosen task without polling.

💯 **Stretch:** prove the orchestrator only proceeds after the tool is called.

## Hints

1. `Deferred.make<string>()` creates the handoff cell.
2. The tool handler calls `Deferred.succeed(deferred, taskId)`.
3. The orchestrator forks the agent, then `Deferred.await(deferred)`.
4. This is cross-fiber communication without shared mutable flags.

## 🏁 Gate

- [ ] The chosen task id is returned after the agent calls the tool.
