/** Parsed YAML from course/contrasts/*.md */
export interface ContrastMeta {
  concept: string
  problem: string
  defaultTsSolution: string
  plainTsPitfall: string
  effectWin: string
  tradeoffs: string
  whenNotToUseEffect: string
  visualize: string
  chapter?: string
  exercise?: string
  status?: "draft" | "reviewed" | "published"
}

/** Extracted markdown artifacts for scaffolding */
export interface ContrastExtract {
  meta: ContrastMeta
  problemCode?: string
  effectCode?: string
  filePath: string
}

export type ExampleSection =
  | "constructors"
  | "concurrency"
  | "error handling"
  | "schedule"
  | "ref"
  | "scope"

/** Manifest row before hand-tuning section/name */
export interface ExampleMetaDraft {
  id: string
  name: string
  description: string
  section: ExampleSection
  variant?: string
}

/** Output of scaffold-from-contrast.ts */
export interface LessonScaffold {
  exampleId: string
  componentName: string
  componentPath: string
  manifestEntry: ExampleMetaDraft
  registration: {
    importLine: string
    mapEntry: string
  }
  componentSource: string
}
