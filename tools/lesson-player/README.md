# Lesson player integration

Course content → interactive player bridge for [`PLAN.md`](../../PLAN.md) Workstream B.

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — system design and batch dependencies
- [`NOTES.md`](./NOTES.md) — V0 visual-effect study notes

## Terminal edition (V5)

```bash
cd tools/lesson-player/terminal
bun install
bun run viz                                              # home menu
bun run viz effect-promise-eagerness                     # jump to contrast
bun run viz exercise:01-foundations/01-name-the-channels # jump to exercise
```

**Home:** Contrasts (5) · Exercises (74 across 15 modules)

| Area | Keys |
| --- | --- |
| Everywhere | `[q]` quit (graceful) · `[l]` back / home |
| Contrast lesson | `[p]` play · `[r]` reset · `[e]` linked exercise · `[←→]` navigate |
| Exercise | `[1]` OLD.md · `[2]` code · `[3]` output · `[t]` vitest · `[r]` run script · `[h]` hints |

★ = interactive contrasts with live Effect execution.

## Run the web player

```bash
cd tools/visual-effect
bun install
bun run dev          # http://localhost:3000
bun run typecheck
```

## Scaffold a lesson from a contrast

```bash
bun tools/lesson-player/scaffold-from-contrast.ts course/contrasts/01-promise-eagerness.md
bun tools/lesson-player/scaffold-from-contrast.ts course/contrasts/03-hidden-dependencies.md --write --register
```
