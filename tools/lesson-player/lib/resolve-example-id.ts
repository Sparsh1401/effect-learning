const LESSONS_PREFIX = "lessons/"
const EFFECT_PREFIX = "effect-"

/** "lessons/promise-eagerness" → "effect-promise-eagerness" */
export function resolveExampleId(visualize: string): string {
  if (!visualize.startsWith(LESSONS_PREFIX)) {
    throw new Error(`visualize must start with "lessons/": ${JSON.stringify(visualize)}`)
  }
  return `${EFFECT_PREFIX}${visualize.slice(LESSONS_PREFIX.length)}`
}

/** "effect-promise-eagerness" → "lessons/promise-eagerness" */
export function resolveVisualizeSlug(exampleId: string): string {
  return `${LESSONS_PREFIX}${exampleId.slice(EFFECT_PREFIX.length)}`
}

export function examplePlayerUrl(exampleId: string, base = "http://localhost:3000"): string {
  return `${base}/${exampleId}`
}
