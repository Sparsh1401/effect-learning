import { join } from "node:path"

const REPO_ROOT = join(import.meta.dir, "../../../../..")

export interface TestRunResult {
  readonly output: string
  readonly passed: boolean
  readonly exitCode: number
}

function truncate(text: string, max = 4000): string {
  if (text.length <= max) return text
  return `${text.slice(0, max)}\n... (truncated)`
}

export async function runExerciseTests(exerciseId: string): Promise<TestRunResult> {
  const vitest = join(REPO_ROOT, "node_modules/.bin/vitest")
  const rel = `exercises/${exerciseId}`
  const proc = Bun.spawn([vitest, "run", rel], {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, FORCE_COLOR: "0" },
  })

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ])
  const exitCode = await proc.exited
  const output = truncate([stdout, stderr].filter(Boolean).join("\n").trim() || "(no output)")

  return {
    output,
    passed: exitCode === 0,
    exitCode,
  }
}

export async function runExerciseScript(exerciseId: string): Promise<TestRunResult> {
  const script = join(REPO_ROOT, "exercises", exerciseId, "exercise.ts")
  const proc = Bun.spawn(["bun", "run", script], {
    cwd: REPO_ROOT,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, FORCE_COLOR: "0" },
  })

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ])
  const exitCode = await proc.exited
  const output = truncate([stdout, stderr].filter(Boolean).join("\n").trim() || "(no output)")

  return {
    output,
    passed: exitCode === 0,
    exitCode,
  }
}
