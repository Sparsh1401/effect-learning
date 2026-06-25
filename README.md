# effect-learning

A ground-up, production-grade **Effect TypeScript** course built around constructing
"Vlieger", a mini-Vercel deployment platform, across five increasingly real levels.

- **Start here:** [`course/README.md`](./course/README.md)
- **Execution plan (agents):** [`PLAN.md`](./PLAN.md) — status dashboard + 11 small-model batches.
- **How it's structured:** [`course/COURSE-DESIGN.md`](./course/COURSE-DESIGN.md) — the pedagogical blueprint.
- **Concepts:** `course/00-mental-model.md` → `course/13-mcp-server.md`
- **Exercises:** [`exercises/README.md`](./exercises/README.md) — 63 small, runnable, tested
  exercises in their own folders (RED stub → GREEN solution).
- **Working platform (Level 1):** [`src/platform/level-1/`](./src/platform/level-1) — runnable.
- **Real-world Effect:** [`course/REAL-WORLD-EFFECT.md`](./course/REAL-WORLD-EFFECT.md) —
  annotated patterns from the local `opencode` codebase.

## Quick start

```bash
npm install
npm test                                 # run the passing platform test suite
npm run test:exercises                   # run exercises (stubs are RED by design)
npm run typecheck:course                 # typecheck the course + platform
npx tsx src/platform/level-1/main.ts     # boot the Level 1 deployment platform on :3000

# Terminal lesson player (OpenTUI) — contrasts + exercises
cd tools/lesson-player/terminal && bun install && bun run viz
# Home → Contrasts (5) or Exercises (74) · [t] vitest in exercise view · [q] quit
```

Then, in another shell:

```bash
PRJ=$(curl -s -XPOST localhost:3000/projects -d '{"name":"web"}'); echo "$PRJ"
# take the project id from the response:
curl -s -XPOST localhost:3000/projects/<projectId>/deployments
curl -s localhost:3000/deployments/<deploymentId>     # watch it reach READY / FAILED
```

## Sources

- Effect docs: <https://effect.website/docs/> · Effect Institute: <https://www.effect.institute/>
- Lucas Barake — "Electron + Effect.ts" (RPC + `ManagedRuntime`):
  <https://www.youtube.com/watch?v=civWwuZ0wmo> ·
  <https://github.com/lucas-barake/effect-electron-example>
- Kit Langton — "Effectifying OpenCode" (Cause & Effect 8):
  <https://www.youtube.com/watch?v=-mL7VVvkLGM>
- Local reference codebase: `~/grindOnly/opencode` (Effect-based; drizzle/sqlite layers, LLM service).

Your existing scratch files (`src/index.ts`, `src/effectLearning.ts`) are left untouched.
