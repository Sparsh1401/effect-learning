import type { ExampleSection } from "./types"

const conceptToSection: Record<string, ExampleSection> = {
  laziness: "constructors",
  "typed error channel": "error handling",
  "requirements channel": "constructors",
  scope: "scope",
  "structured concurrency": "concurrency",
}

export function inferSection(concept: string): ExampleSection {
  const key = concept.toLowerCase()
  const section = conceptToSection[key]
  if (!section) {
    console.warn(
      `[inferSection] unknown concept ${JSON.stringify(concept)}, defaulting to "constructors"`,
    )
  }
  return section ?? "constructors"
}
