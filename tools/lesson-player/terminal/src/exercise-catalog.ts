import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { exerciseDisplayTitle } from "./lib/load-exercise.ts"
import type { ExerciseEntry, ExerciseModule } from "./types.ts"

const REPO_ROOT = join(import.meta.dir, "../../../..")
const EXERCISES_ROOT = join(REPO_ROOT, "exercises")

function isDir(path: string): boolean {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

function scanModule(moduleId: string): ExerciseModule | undefined {
  const modulePath = join(EXERCISES_ROOT, moduleId)
  if (!isDir(modulePath)) return undefined

  const exercises: ExerciseEntry[] = []
  for (const slug of readdirSync(modulePath).sort()) {
    const dirPath = join(modulePath, slug)
    if (!isDir(dirPath)) continue
    if (!existsSync(join(dirPath, "OLD.md"))) continue

    const id = `${moduleId}/${slug}`
    const readmePath = join(dirPath, "README.md")
    const readme = existsSync(readmePath) ? readFileSync(readmePath, "utf8") : ""
    const entry: ExerciseEntry = {
      id,
      moduleId,
      slug,
      title: exerciseDisplayTitle(
        { id, moduleId, slug, title: slug, dirPath, hasTests: existsSync(join(dirPath, "exercise.test.ts")) },
        readme,
      ),
      dirPath,
      hasTests: existsSync(join(dirPath, "exercise.test.ts")),
    }
    exercises.push(entry)
  }

  if (exercises.length === 0) return undefined
  const label = moduleId.replace(/-/g, " ").replace(/^\d+(?:\.\d+)?\s*/, (m) => `${m.trim()} - `)
  return { id: moduleId, label, exercises }
}

export const exerciseModules: ReadonlyArray<ExerciseModule> = readdirSync(EXERCISES_ROOT)
  .filter((name) => name !== "README.md" && !name.startsWith("."))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map(scanModule)
  .filter((m): m is ExerciseModule => m !== undefined)

export const exerciseCount = exerciseModules.reduce((n, m) => n + m.exercises.length, 0)

export function getExerciseModule(moduleId: string): ExerciseModule | undefined {
  return exerciseModules.find((m) => m.id === moduleId)
}

export function getExerciseEntry(id: string): ExerciseEntry | undefined {
  for (const mod of exerciseModules) {
    const found = mod.exercises.find((e) => e.id === id)
    if (found) return found
  }
  return undefined
}

export function findExerciseModuleId(exerciseId: string): string | undefined {
  return exerciseId.split("/")[0]
}
